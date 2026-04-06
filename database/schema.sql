-- ============================================================
-- ProxyBase — Supabase Database Schema
-- Run this in the Supabase SQL Editor
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(10) DEFAULT 'user' CHECK (role IN ('admin','user')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE proxies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id VARCHAR(100) UNIQUE,
  ip VARCHAR(45) NOT NULL,
  port INTEGER NOT NULL,
  protocol VARCHAR(10) DEFAULT 'HTTP',
  location VARCHAR(100),
  country_code VARCHAR(5),
  proxy_username VARCHAR(100),
  proxy_password_enc TEXT,
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  purchased_on DATE,
  due_date DATE,
  price DECIMAL(10,2),
  renewal_pending BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE vps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip VARCHAR(45) NOT NULL,
  os VARCHAR(100),
  cpu VARCHAR(50),
  ram VARCHAR(50),
  storage VARCHAR(50),
  location VARCHAR(100),
  root_username VARCHAR(100) DEFAULT 'root',
  root_password_enc TEXT,
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  purchased_on DATE,
  due_date DATE,
  price DECIMAL(10,2),
  renewal_pending BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE renewal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  resource_type VARCHAR(10) NOT NULL CHECK (resource_type IN ('proxy','vps')),
  resource_id UUID NOT NULL,
  ip VARCHAR(45),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','done')),
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  renewed_at TIMESTAMPTZ,
  extended_months INTEGER
);

CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX idx_proxies_assigned_to ON proxies(assigned_to);
CREATE INDEX idx_proxies_due_date ON proxies(due_date);
CREATE INDEX idx_vps_assigned_to ON vps(assigned_to);
CREATE INDEX idx_vps_due_date ON vps(due_date);
CREATE INDEX idx_renewal_requests_user_id ON renewal_requests(user_id);
CREATE INDEX idx_renewal_requests_status ON renewal_requests(status);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);

-- ─── Row Level Security ───────────────────────────────────────────────────────
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE proxies ENABLE ROW LEVEL SECURITY;
ALTER TABLE vps ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;

-- Only the service_role (backend) can access anything.
-- The anon key cannot read or write any data.
CREATE POLICY "service_role_only" ON users
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "service_role_only" ON proxies
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "service_role_only" ON vps
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "service_role_only" ON renewal_requests
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "service_role_only" ON refresh_tokens
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- ─── Done ─────────────────────────────────────────────────────────────────────
-- After running this SQL:
-- 1. Go to backend/ directory
-- 2. Copy .env.example to .env and fill in your values
-- 3. Run: node scripts/createAdmin.js
-- 4. Sign in with your admin credentials
