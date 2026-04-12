CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE campaign_status AS ENUM ('draft', 'scheduled', 'sent');
CREATE TYPE campaign_recipient_status AS ENUM ('pending', 'sent', 'failed');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status campaign_status NOT NULL DEFAULT 'draft',
  scheduled_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE campaign_recipients (
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  status campaign_recipient_status NOT NULL DEFAULT 'pending',
  PRIMARY KEY (campaign_id, recipient_id)
);

CREATE INDEX idx_campaigns_created_by_created_at
  ON campaigns (created_by, created_at DESC);

CREATE INDEX idx_campaigns_status_scheduled_at
  ON campaigns (status, scheduled_at)
  WHERE status = 'scheduled';

CREATE INDEX idx_campaign_recipients_campaign_status
  ON campaign_recipients (campaign_id, status);

CREATE INDEX idx_campaign_recipients_campaign_opened
  ON campaign_recipients (campaign_id, opened_at)
  WHERE opened_at IS NOT NULL;
