CREATE TABLE IF NOT EXISTS services(id int PRIMARY KEY, name text NOT NULL);
CREATE SEQUENCE IF NOT EXISTS rotation_seq;
CREATE TABLE IF NOT EXISTS providers(id int PRIMARY KEY, name text NOT NULL, active boolean NOT NULL DEFAULT true,
 quota int NOT NULL DEFAULT 10, used int NOT NULL DEFAULT 0, period text NOT NULL DEFAULT '', last_assigned bigint NOT NULL DEFAULT 0,
 subscription text NOT NULL DEFAULT 'inactive', CHECK (used BETWEEN 0 AND quota));
CREATE TABLE IF NOT EXISTS service_rules(service_id int REFERENCES services, provider_id int REFERENCES providers, mandatory boolean NOT NULL, PRIMARY KEY(service_id,provider_id));
CREATE TABLE IF NOT EXISTS leads(id serial PRIMARY KEY, name text NOT NULL, phone text NOT NULL, city text NOT NULL, service_id int NOT NULL REFERENCES services,
 description text NOT NULL, status text NOT NULL DEFAULT 'pending', reason text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(phone,service_id));
CREATE TABLE IF NOT EXISTS assignments(lead_id int REFERENCES leads ON DELETE CASCADE, provider_id int REFERENCES providers, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(lead_id,provider_id));
CREATE TABLE IF NOT EXISTS notifications(id serial PRIMARY KEY, lead_id int NOT NULL, provider_id int NOT NULL, status text NOT NULL DEFAULT 'pending', attempts int NOT NULL DEFAULT 0, error text,
 simulate_fail boolean NOT NULL DEFAULT false, UNIQUE(lead_id,provider_id), FOREIGN KEY(lead_id,provider_id) REFERENCES assignments ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS payments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), provider_id int NOT NULL REFERENCES providers, status text NOT NULL DEFAULT 'pending', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS payment_events(event_id text PRIMARY KEY, payment_id uuid NOT NULL REFERENCES payments, type text NOT NULL, outcome text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());

INSERT INTO services SELECT g,'Service '||g FROM generate_series(1,3) g ON CONFLICT DO NOTHING;
INSERT INTO providers(id,name) SELECT g,'Provider '||g FROM generate_series(1,8) g ON CONFLICT DO NOTHING;
INSERT INTO service_rules VALUES
 (1,1,true),(1,2,false),(1,3,false),(1,4,false),
 (2,5,true),(2,6,false),(2,7,false),(2,8,false),
 (3,1,true),(3,4,true),(3,2,false),(3,3,false),(3,5,false),(3,6,false),(3,7,false),(3,8,false)
ON CONFLICT DO NOTHING;
