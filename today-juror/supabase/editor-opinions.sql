-- 1분 토론 — 에디터 의견(안건별 상반된 의견 2개) 추가
-- Supabase SQL Editor에서 한 번 실행. 여러 번 실행해도 안전합니다.
-- 에디터 의견은 앱에서 '에디터' 배지로 표시되고 투표 수에는 포함되지 않습니다.

alter table public.topics add column if not exists editor_opinions jsonb not null default '[]'::jsonb;

update public.topics set editor_opinions = '[{"option": 0, "body": "2차는 업무가 아니라 관계의 연장이다. 한 번 가면 다음 주 회의가 부드러워진다."}, {"option": 1, "body": "금요일 밤 10시 이후는 내 시간이다. 안 간다고 평가가 바뀌는 회사라면 그게 문제다."}]'::jsonb where slug = 'hoesik-2cha';
update public.topics set editor_opinions = '[{"option": 0, "body": "초대를 안 했다는 건 거기까지의 관계라는 뜻이다. 축하 메시지면 충분하다."}, {"option": 1, "body": "초대 여부보다 앞으로의 관계가 중요하다. 5만원은 그 관계를 지키는 비용이다."}]'::jsonb where slug = 'chuck-bang';
update public.topics set editor_opinions = '[{"option": 0, "body": "음료값에는 자리값이 포함돼 있다. 1잔이면 손님으로서 할 몫은 했다."}, {"option": 1, "body": "2시간 자리를 쓰면 가게도 매출이 필요하다. 한 잔 더가 서로에게 예의다."}]'::jsonb where slug = 'cafe-2hours';
update public.topics set editor_opinions = '[{"option": 0, "body": "소득이 두 배면 부담도 비율대로 나누는 게 맞다. 반반은 겉보기만 공평하다."}, {"option": 1, "body": "누가 얼마 버는지 따지기 시작하면 연애가 계산이 된다. 반반이 제일 깔끔하다."}]'::jsonb where slug = 'date-cost';
update public.topics set editor_opinions = '[{"option": 1, "body": "고정비부터 정리해야 그 달이 안 무너진다. 지르는 건 그다음이다."}, {"option": 2, "body": "한 달 버틴 보상이 없으면 다음 달을 못 버틴다. 월급날 하루는 나를 위해 쓴다."}]'::jsonb where slug = 'payday-first';
update public.topics set editor_opinions = '[{"option": 0, "body": "금액이 다르면 결국 비교가 나온다. 맞춰 두면 서로 눈치 볼 일이 없다."}, {"option": 1, "body": "형편이 다른데 금액을 맞추라는 건 부담을 강요하는 것이다. 마음이 먼저다."}]'::jsonb where slug = 'holiday-allowance';
update public.topics set editor_opinions = '[{"option": 0, "body": "다들 다음 날 출근한다. 밤 10시면 충분히 조용해야 할 시간이다."}, {"option": 2, "body": "공동주택의 생활 소음은 어느 정도 서로 감수해야 한다. 자정 전 항의는 이르다."}]'::jsonb where slug = 'floor-noise';
update public.topics set editor_opinions = '[{"option": 0, "body": "읽었으면 짧게라도 답할 수 있다. 1시간 넘게 읽씹이면 서운한 게 당연하다."}, {"option": 2, "body": "단톡방은 실시간 대화가 아니다. 각자 편할 때 답하는 게 요즘 매너다."}]'::jsonb where slug = 'read-no-reply';
update public.topics set editor_opinions = '[{"option": 0, "body": "직급이 높을수록 월급도 높다. 커피 한 잔은 윗사람이 사는 게 자연스럽다."}, {"option": 2, "body": "누가 사든 결국 부담이 쌓인다. 각자 계산이 가장 공평하다."}]'::jsonb where slug = 'dutch-pay-coffee';
update public.topics set editor_opinions = '[{"option": 0, "body": "오래된 친구가 어렵게 꺼낸 부탁이다. 30만원으로 관계를 지킬 수 있다면 빌려준다."}, {"option": 2, "body": "돈 거래가 시작되면 관계가 바뀐다. 친구라서 오히려 거절한다."}]'::jsonb where slug = 'friend-money';
update public.topics set editor_opinions = '[{"option": 0, "body": "주말에 늦잠 자면 월요일이 힘들어진다. 기상 시간은 매일 같아야 한다."}, {"option": 2, "body": "주말까지 알람에 깨면 쉬는 게 아니다. 몸이 깰 때 일어나는 게 진짜 휴식이다."}]'::jsonb where slug = 'weekend-alarm';
update public.topics set editor_opinions = '[{"option": 0, "body": "선물은 금액보다 센스다. 10만원 안쪽으로도 충분히 마음을 전할 수 있다."}, {"option": 2, "body": "사귄 지 1년 된 생일이면 특별해야 한다. 1년에 한 번인데 아끼지 않는다."}]'::jsonb where slug = 'gift-budget';
update public.topics set editor_opinions = '[{"option": 0, "body": "인수인계와 충원 시간을 생각하면 한 달 전이 기본 예의다."}, {"option": 2, "body": "회사도 사람을 내보낼 때 오래 기다려 주지 않는다. 인수인계만 확실하면 일주일로 충분하다."}]'::jsonb where slug = 'quit-timing';
update public.topics set editor_opinions = '[{"option": 1, "body": "매일은 부담이고 용건만은 서운하다. 일주일에 한두 번이 서로 편하다."}, {"option": 2, "body": "전화 횟수가 효도는 아니다. 필요할 때 제대로 챙기는 게 낫다."}]'::jsonb where slug = 'parents-call';
update public.topics set editor_opinions = '[{"option": 0, "body": "직원이 중재하는 게 가장 덜 불편하다. 직접 말하면 감정싸움이 되기 쉽다."}, {"option": 2, "body": "반려견 동반 매장을 고른 이상 어느 정도 소리는 감수해야 한다."}]'::jsonb where slug = 'pet-cafe';
update public.topics set editor_opinions = '[{"option": 0, "body": "목표가 많을수록 다 놓친다. 딱 하나를 끝까지 하는 쪽이 이긴다."}, {"option": 2, "body": "세우고 못 지키면 자책만 남는다. 목표 없이 매일 조금씩 하는 게 낫다."}]'::jsonb where slug = 'new-year-resolution';
update public.topics set editor_opinions = '[{"option": 0, "body": "초등학생에게 큰돈은 교육상 좋지 않다. 1만원이면 기분 내기 충분하다."}, {"option": 2, "body": "1년에 한 번이다. 요즘 물가에 5만원은 해야 조카도 기억한다."}]'::jsonb where slug = 'sebae-money';
update public.topics set editor_opinions = '[{"option": 0, "body": "40% 싸다면 끊어야 한다. 돈을 냈으니 아까워서라도 가게 된다."}, {"option": 1, "body": "1월 결심은 3월까지 가기 어렵다. 한 달씩 결제하는 게 결국 제일 싸다."}]'::jsonb where slug = 'gym-january';
update public.topics set editor_opinions = '[{"option": 0, "body": "10초면 끝나는 답장이다. 바로 답하는 게 내일 아침을 편하게 만든다."}, {"option": 2, "body": "퇴근 후 연락에 답하기 시작하면 그게 기준이 된다. 업무는 업무 시간에."}]'::jsonb where slug = 'reply-speed-boss';
update public.topics set editor_opinions = '[{"option": 0, "body": "같이 어울린 시간에 대한 비용이다. 하나하나 따지면 모임이 피곤해진다."}, {"option": 1, "body": "마시지도 않은 술값을 내는 건 불공평하다. 운전한 사람은 빼 주는 게 맞다."}]'::jsonb where slug = 'split-bill-drink';
update public.topics set editor_opinions = '[{"option": 1, "body": "두 명이 식사하면 두 명 몫을 내는 게 상식이다. 식대를 생각해야 한다."}, {"option": 0, "body": "축의금은 관계에 대한 축하지 식비 정산이 아니다. 금액은 같아도 된다."}]'::jsonb where slug = 'wedding-plus-one';
update public.topics set editor_opinions = '[{"option": 0, "body": "새로 만나는 사람에 대한 예의다. 미련이 없다면 지우지 못할 이유도 없다."}, {"option": 1, "body": "그 시절도 내 인생의 일부다. 지우기보다 안 보는 곳에 두면 된다."}]'::jsonb where slug = 'ex-photos';
update public.topics set editor_opinions = '[{"option": 0, "body": "인사 한 번이 이웃 간 분쟁을 줄인다. 먼저 해서 손해 볼 일은 없다."}, {"option": 2, "body": "모르는 사람과 좁은 공간이다. 서로 신경 쓰지 않는 게 요즘 배려다."}]'::jsonb where slug = 'elevator-greet';
update public.topics set editor_opinions = '[{"option": 0, "body": "점심시간은 휴게시간이다. 쉬는 방식은 각자 고를 수 있어야 한다."}, {"option": 2, "body": "같이 밥 먹으며 쌓이는 정보와 관계가 있다. 팀 점심은 생각보다 중요하다."}]'::jsonb where slug = 'lunch-alone';
update public.topics set editor_opinions = '[{"option": 0, "body": "5천원으로 30분과 체력을 산다. 피곤한 날에는 그 값을 한다."}, {"option": 1, "body": "음식값의 40%가 배달비다. 10분 걸어서 포장하면 그대로 아낀다."}]'::jsonb where slug = 'delivery-tip';
update public.topics set editor_opinions = '[{"option": 0, "body": "가족이면 같이 눕는 게 당연하다. 털은 청소하면 된다."}, {"option": 2, "body": "위생과 교육을 생각하면 처음부터 선을 긋는 게 서로 편하다."}]'::jsonb where slug = 'dog-sofa';
update public.topics set editor_opinions = '[{"option": 0, "body": "작은 돈으로 팀 분위기가 좋아진다. 1년에 몇 번 축하하는 게 그렇게 부담일까."}, {"option": 2, "body": "매달 오는 모금 공지는 사실상 강제다. 축하는 각자 마음 가는 대로 하면 된다."}]'::jsonb where slug = 'birthday-company';
update public.topics set editor_opinions = '[{"option": 0, "body": "알람을 여러 개 맞추면 몸이 더 자도 된다고 배운다. 한 번에 일어나야 한다."}, {"option": 1, "body": "한 번에 못 일어나는 건 현실이다. 여러 개 맞춰서라도 지각 안 하는 게 이긴다."}]'::jsonb where slug = 'alarm-snooze';
update public.topics set editor_opinions = '[{"option": 0, "body": "필요한 건 본인이 제일 잘 안다. 현금이 가장 실용적이다."}, {"option": 2, "body": "현금은 성의 없어 보인다. 고민해서 고른 물건이 오래 기억에 남는다."}]'::jsonb where slug = 'gift-cash';

-- 확인용: select slug, editor_opinions from public.topics order by court_date;
