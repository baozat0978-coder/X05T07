-- PostgreSQL 16 Production Schema — Thanh tra số (Phòng 1)
-- Bao gồm các ràng buộc bảo mật, audit log bất biến (append-only) và chỉ mục tiếng Việt.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Danh mục đơn vị (chủ trì & đối tượng thanh tra)
CREATE TABLE IF NOT EXISTS units (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL UNIQUE,
  domain          TEXT NOT NULL DEFAULT 'Nghiệp vụ',
  unit_group      TEXT NOT NULL DEFAULT 'Đơn vị trực thuộc',
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tài khoản người dùng (băm mật khẩu argon2id tại tầng ứng dụng)
CREATE TABLE IF NOT EXISTS users (
  id                TEXT PRIMARY KEY,
  username          TEXT NOT NULL UNIQUE,
  password_hash     TEXT NOT NULL,
  full_name         TEXT NOT NULL,
  title             TEXT NOT NULL,
  unit_id           TEXT REFERENCES units(id),
  unit_label        TEXT NOT NULL,
  role              TEXT NOT NULL CHECK (role IN ('inspector', 'leader', 'admin')),
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  failed_attempts   INTEGER NOT NULL DEFAULT 0,
  locked_until      TIMESTAMPTZ,
  last_login_at     TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Phiên đăng nhập server-side (token băm SHA-256, cookie HttpOnly; Secure; SameSite=Lax)
CREATE TABLE IF NOT EXISTS sessions (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash      TEXT NOT NULL UNIQUE,
  ip_address      INET,
  user_agent      TEXT,
  expires_at      TIMESTAMPTZ NOT NULL,
  revoked_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_active ON sessions (user_id, expires_at) WHERE revoked_at IS NULL;

-- 4. Kế hoạch & Đoàn thanh tra
CREATE TABLE IF NOT EXISTS inspection_plans (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  lead_unit       TEXT NOT NULL,
  target_unit_id  TEXT REFERENCES units(id),
  target_unit     TEXT NOT NULL,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  status          TEXT NOT NULL,
  overlap_with    TEXT,
  current_stage   SMALLINT NOT NULL DEFAULT 1 CHECK (current_stage BETWEEN 1 AND 7),
  handed_off_id   TEXT,
  team_members    JSONB NOT NULL DEFAULT '[]'::jsonb,
  case_logs       JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by      TEXT REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_plan_dates CHECK (start_date <= end_date)
);
CREATE INDEX IF NOT EXISTS idx_plans_overlap ON inspection_plans (target_unit, start_date, end_date);

-- 5. 7 mốc vòng đời hồ sơ đoàn thanh tra
CREATE TABLE IF NOT EXISTS inspection_milestones (
  id              BIGSERIAL PRIMARY KEY,
  plan_id         TEXT NOT NULL REFERENCES inspection_plans(id) ON DELETE CASCADE,
  stage_number    SMALLINT NOT NULL CHECK (stage_number BETWEEN 1 AND 7),
  stage_name      TEXT NOT NULL,
  completed       BOOLEAN NOT NULL DEFAULT FALSE,
  completed_by    TEXT REFERENCES users(id),
  completed_at    TIMESTAMPTZ,
  notes           TEXT,
  UNIQUE (plan_id, stage_number)
);

-- 6. Đơn thư KNTC (tìm kiếm tiếng Việt không dấu + phát hiện trùng lặp)
CREATE TABLE IF NOT EXISTS petitions (
  id              TEXT PRIMARY KEY,
  code            TEXT NOT NULL UNIQUE,
  received_at     DATE NOT NULL,
  sender          TEXT NOT NULL,
  is_anonymous    BOOLEAN NOT NULL DEFAULT FALSE,
  type            TEXT NOT NULL,
  target_unit     TEXT NOT NULL,
  domain          TEXT NOT NULL,
  summary         TEXT NOT NULL,
  status          TEXT NOT NULL,
  deadline        DATE NOT NULL,
  assignee        TEXT NOT NULL,
  duplicate_of_id TEXT REFERENCES petitions(id),
  attachments     JSONB NOT NULL DEFAULT '[]'::jsonb,
  history         JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_petitions_search
  ON petitions USING gin (unaccent(lower(summary || ' ' || sender)) gin_trgm_ops);

-- 7. Kết luận thanh tra & Kiến nghị hậu kiểm
CREATE TABLE IF NOT EXISTS conclusions (
  id               TEXT PRIMARY KEY,
  doc_no           TEXT NOT NULL,
  target_unit      TEXT NOT NULL,
  title            TEXT NOT NULL,
  deadline         DATE NOT NULL,
  progress         SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  status           TEXT NOT NULL,
  recommendations  INTEGER NOT NULL DEFAULT 1,
  done_recs        INTEGER NOT NULL DEFAULT 0,
  assignee         TEXT NOT NULL,
  last_reminded    TEXT,
  extension_reason TEXT,
  evidences        JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes            JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Lịch sử đôn đốc / gia hạn / thẩm định (append-only)
CREATE TABLE IF NOT EXISTS conclusion_events (
  id              BIGSERIAL PRIMARY KEY,
  conclusion_id   TEXT NOT NULL REFERENCES conclusions(id) ON DELETE CASCADE,
  event_type      TEXT NOT NULL,
  actor_name      TEXT NOT NULL,
  detail          TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Đầu việc Bảng tin Phòng 1 & Bình luận
CREATE TABLE IF NOT EXISTS bulletin_tasks (
  id              TEXT PRIMARY KEY,
  priority        TEXT NOT NULL CHECK (priority IN ('Khẩn', 'Quan trọng', 'Định kỳ')),
  title           TEXT NOT NULL,
  assignee        TEXT NOT NULL,
  assignee_role   TEXT NOT NULL,
  unit            TEXT NOT NULL,
  leader          TEXT NOT NULL,
  deadline        DATE NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('Chưa xử lý', 'Đang thực hiện', 'Hoàn thành')),
  document_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
  comments_json   JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tasks_board ON bulletin_tasks (priority, status, deadline);

-- 10. Kho tài liệu & minh chứng (object key trên MinIO/S3 nội bộ)
CREATE TABLE IF NOT EXISTS documents (
  id              TEXT PRIMARY KEY,
  code            TEXT NOT NULL,
  category        TEXT NOT NULL,
  title           TEXT NOT NULL,
  issuer          TEXT NOT NULL,
  issued_date     TEXT NOT NULL,
  issued_year     TEXT NOT NULL,
  file_name       TEXT NOT NULL,
  file_type       TEXT NOT NULL,
  mime_type       TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  object_key      TEXT NOT NULL UNIQUE,
  sha256_digest   TEXT NOT NULL,
  ocr_status      TEXT NOT NULL DEFAULT 'none',
  ocr_metadata    JSONB,
  tags            JSONB NOT NULL DEFAULT '[]'::jsonb,
  uploaded_by     TEXT REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Lịch trực ban tuần 24/24
CREATE TABLE IF NOT EXISTS duty_roster (
  id              TEXT PRIMARY KEY,
  duty_date       DATE NOT NULL UNIQUE,
  day_label       TEXT NOT NULL,
  command_officer TEXT NOT NULL,
  duty_officer    TEXT NOT NULL,
  hotline         TEXT NOT NULL,
  handover_note   TEXT NOT NULL DEFAULT '',
  updated_by      TEXT REFERENCES users(id),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Nhật ký kiểm toán bất biến (Append-only Audit Log)
CREATE TABLE IF NOT EXISTS audit_logs (
  id              BIGSERIAL PRIMARY KEY,
  occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id         TEXT REFERENCES users(id),
  actor_label     TEXT NOT NULL,
  action          TEXT NOT NULL,
  resource_type   TEXT,
  resource_id     TEXT,
  ip_address      INET,
  user_agent      TEXT,
  before_json     JSONB,
  after_json      JSONB
);

CREATE OR REPLACE FUNCTION prevent_immutable_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Bang % chi ho tro ghi noi tiep (append-only), khong cho phep sua/xoa.', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_immutable_mutation();

-- Ghi nhận nhắc việc tự động hàng ngày (tránh gửi lặp trong ngày)
CREATE TABLE IF NOT EXISTS notification_dispatches (
  id              BIGSERIAL PRIMARY KEY,
  dispatch_date   DATE NOT NULL,
  entity_type     TEXT NOT NULL,
  entity_id       TEXT NOT NULL,
  channel         TEXT NOT NULL DEFAULT 'in-app',
  detail          TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (dispatch_date, entity_type, entity_id, channel)
);
