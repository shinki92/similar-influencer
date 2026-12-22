-- 오늘의배심원 — 실서비스용 스키마 (검토 반영본)
-- 원본 대비 변경: KST 날짜, 지난 판결 가짜 요약 제거, 투표 원본 비공개, 마감 재판 투표 차단,
--                 변론 device_id 비공개 뷰, 미래 주제 비노출, 함수 search_path 고정
create extension if not exists "pgcrypto";

create table if not exists public.topics (
  id           bigserial primary key,
  slug         text not null unique,
  court_date   date not null unique,               -- 이 재판이 '오늘의 재판'인 날 (KST)
  category     text not null,
  question     text not null,
  context      text,
  options      jsonb not null,                     -- ["선택지1","선택지2","선택지3"]
  status       text not null default 'open' check (status in ('open','closed')),
  verdict_note text,
                                                   -- 실제 집계를 본 뒤 운영자가 작성
  editor_opinions jsonb not null default '[]'::jsonb, -- [{option, body}] 에디터 의견(투표 수 미포함)
  created_at   timestamptz not null default now()
);

create table if not exists public.votes (
  id           bigserial primary key,
  topic_id     bigint not null references public.topics(id) on delete cascade,
  device_id    text not null,
  option_index int  not null check (option_index between 0 and 2),
  age_group    text not null check (age_group in ('20','30','40+')),
  gender       text not null check (gender in ('m','f')),
  created_at   timestamptz not null default now(),
  unique (topic_id, device_id)
);

create table if not exists public.comments (
  id           bigserial primary key,
  topic_id     bigint not null references public.topics(id) on delete cascade,
  device_id    text not null,
  option_index int check (option_index between 0 and 2),
  body         text not null check (char_length(body) between 1 and 200),
  age_group    text check (age_group in ('20','30','40+')),
  gender       text check (gender in ('m','f')),
  likes        int  not null default 0,
  created_at   timestamptz not null default now(),
  unique (topic_id, device_id)
);

create index if not exists votes_topic_idx    on public.votes (topic_id);
create index if not exists comments_topic_idx on public.comments (topic_id, likes desc);
create index if not exists topics_date_idx    on public.topics (court_date desc);

alter table public.topics   enable row level security;
alter table public.votes    enable row level security;
alter table public.comments enable row level security;

-- 주제: 오늘(KST)까지만 공개 → 2주치를 미리 넣어 둬도 노출되지 않는다
create policy "topics_read" on public.topics for select to anon
  using (court_date <= (now() at time zone 'Asia/Seoul')::date);

-- 투표: insert 만 허용(원본 조회 불가). 마감된 재판에는 투표 불가
create policy "votes_insert" on public.votes for insert to anon
  with check (exists (select 1 from public.topics t where t.id = topic_id and t.status = 'open'
                      and t.court_date = (now() at time zone 'Asia/Seoul')::date));

-- 변론: insert 만 직접 허용, 조회는 device_id 를 뺀 뷰로
create policy "comments_insert" on public.comments for insert to anon with check (true);

create or replace view public.comments_public as
  select id, topic_id, option_index, body, age_group, gender, likes, created_at from public.comments;
grant select on public.comments_public to anon;

-- 집계: 선택지 × 연령대 × 성별 인원수
create or replace function public.topic_tally(p_topic_id bigint)
returns table (option_index int, age_group text, gender text, cnt bigint)
stable security definer set search_path = public language sql as $$
  select v.option_index, v.age_group, v.gender, count(*)::bigint
  from votes v where v.topic_id = p_topic_id
  group by v.option_index, v.age_group, v.gender;
$$;

-- 내 기기 투표 여부
create or replace function public.has_voted(p_topic_id bigint, p_device_id text)
returns boolean stable security definer set search_path = public language sql as $$
  select exists (select 1 from votes where topic_id = p_topic_id and device_id = p_device_id);
$$;

-- 공감 +1 (기기당 1회는 앱에서 제한. 남용이 보이면 likes 테이블로 전환)
create or replace function public.bump_like(p_comment_id bigint)
returns void security definer set search_path = public language sql as $$
  update comments set likes = likes + 1 where id = p_comment_id;
$$;

-- 첫 주제 1건만(오늘, KST). 지난 판결은 실제 투표가 쌓인 뒤 자연스럽게 생긴다.
insert into public.topics (slug, court_date, category, question, context, options, status)
values ('hoesik-2cha', (now() at time zone 'Asia/Seoul')::date, '직장',
  '회식 끝나고 상사가 ''2차 가자''고 한다. 너라면?',
  '금요일 밤 10시, 1차는 끝났고 내일은 토요일. 눈치와 내 시간 사이.',
  '["웃으면서 2차 따라간다","핑계 대고 집에 간다","한 잔만 하고 먼저 빠진다"]', 'open')
on conflict (court_date) do nothing;
