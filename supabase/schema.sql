-- =====================================================
-- 인스타/유튜브 인플루언서 찾기 - Supabase 스키마
-- Supabase 대시보드 > SQL Editor 에서 이 전체를 실행하세요.
-- =====================================================

-- 1) 검색 기록 (인스타/유튜브 공용)
CREATE TABLE IF NOT EXISTS search_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  biz_code    TEXT NOT NULL,
  username    TEXT NOT NULL,
  results     JSONB,
  searched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_history_bizcode ON search_history (biz_code, searched_at DESC);

-- 2) 인스타그램 프로필 캐시 (24시간)
CREATE TABLE IF NOT EXISTS instagram_cache (
  username     TEXT PRIMARY KEY,
  profile_data JSONB,
  posts_data   JSONB,
  cached_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3) 유튜브 채널 성장 추적
CREATE TABLE IF NOT EXISTS yt_tracking (
  biz_code    TEXT NOT NULL,
  channel_id  TEXT NOT NULL,
  title       TEXT,
  thumbnail   TEXT,
  custom_url  TEXT,
  snapshots   JSONB NOT NULL DEFAULT '[]'::jsonb,
  added_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (biz_code, channel_id)
);
CREATE INDEX IF NOT EXISTS idx_tracking_bizcode ON yt_tracking (biz_code, added_at DESC);

-- =====================================================
-- 서버(Service Role Key)로만 접근하므로 RLS는 비활성 상태로 둡니다.
-- (anon 키는 클라이언트에서 사용하지 않습니다.)
-- =====================================================
