-- Run once in a private Postgres database. No profile or message data is stored here.
CREATE TABLE IF NOT EXISTS ava_demo_limits (
 id text PRIMARY KEY, day date NOT NULL DEFAULT current_date,
 used_today integer NOT NULL DEFAULT 0, total integer NOT NULL DEFAULT 0,
 busy_until timestamptz NOT NULL DEFAULT now(), lease_id text,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days',
 reserved_microusd bigint NOT NULL DEFAULT 0
);
INSERT INTO ava_demo_limits(id) VALUES ('delta-demo') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS ava_ai_reservations(id text PRIMARY KEY,reserved bigint NOT NULL,charged bigint,created_at timestamptz NOT NULL DEFAULT now());
