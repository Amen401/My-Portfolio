-- Initial PostgreSQL schema for My-Portfolio
-- Run idempotently via: npm run migrate

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared trigger helper to keep updated_at current
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Single-owner profile & private admin credentials
CREATE TABLE IF NOT EXISTS profiles (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name           VARCHAR(150) NOT NULL,
  profession          VARCHAR(150) NOT NULL,
  description         TEXT NOT NULL,
  bio                 TEXT NOT NULL,
  profile_pic         TEXT,
  cv_url              TEXT,
  contact_email       VARCHAR(254),
  linkedin            TEXT,
  telegram            TEXT,
  github              TEXT,
  website             TEXT,
  address             VARCHAR(255),
  phone               VARCHAR(50),
  years_of_experience VARCHAR(20),
  username            VARCHAR(150) NOT NULL UNIQUE,
  password_hash       TEXT NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Portfolio projects & case studies
CREATE TABLE IF NOT EXISTS projects (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        VARCHAR(200) NOT NULL,
  description  TEXT NOT NULL,
  tech_stack   TEXT[] NOT NULL DEFAULT '{}',
  status       VARCHAR(20) NOT NULL DEFAULT 'In Progress'
               CHECK (status IN ('Completed', 'In Progress', 'Planned')),
  github_link  TEXT,
  live_link    TEXT,
  image_url    TEXT,
  problem      TEXT,
  solution     TEXT,
  features     TEXT[] NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tech stack showcase logos
CREATE TABLE IF NOT EXISTS tech_logos (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(100) NOT NULL UNIQUE,
  logo_url   TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Visitor contact inquiries & admin replies
CREATE TABLE IF NOT EXISTS messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(120) NOT NULL,
  email      VARCHAR(254) NOT NULL,
  message    TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  is_ignored BOOLEAN NOT NULL DEFAULT FALSE,
  replied_at TIMESTAMPTZ,
  reply_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for filtering & inbox sorting
CREATE INDEX IF NOT EXISTS idx_projects_status_created ON projects (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_inbox_created ON messages (is_ignored, is_read, created_at DESC);

-- Idempotent updated_at triggers
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_tech_logos_updated_at ON tech_logos;
CREATE TRIGGER trg_tech_logos_updated_at
  BEFORE UPDATE ON tech_logos FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_messages_updated_at ON messages;
CREATE TRIGGER trg_messages_updated_at
  BEFORE UPDATE ON messages FOR EACH ROW EXECUTE FUNCTION set_updated_at();
