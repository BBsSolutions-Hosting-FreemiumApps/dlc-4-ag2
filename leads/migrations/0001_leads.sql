-- Aanvragen van het contactformulier, met optioneel de keuzehulp en stackkeuze.
CREATE TABLE leads (
  id              TEXT PRIMARY KEY,
  created_at      TEXT NOT NULL,                 -- ISO 8601, UTC
  status          TEXT NOT NULL DEFAULT 'nieuw', -- 'klant' wordt niet automatisch gewist
  lang            TEXT NOT NULL CHECK (lang IN ('nl', 'en', 'de', 'fr', 'es')),
  name            TEXT NOT NULL,
  email           TEXT NOT NULL,
  chosen_tier     TEXT NOT NULL,                 -- tarief-slug, 'intake' of 'onbekend'
  advised_tier    TEXT,                          -- door de server berekend uit quiz_answers
  build           TEXT NOT NULL,
  stuck           TEXT,
  quiz_answers    TEXT CHECK (quiz_answers IS NULL OR json_valid(quiz_answers)),
  stack_choice    TEXT CHECK (stack_choice IS NULL OR json_valid(stack_choice)),
  consent_at      TEXT NOT NULL,
  privacy_version TEXT NOT NULL
);
CREATE INDEX leads_status_created ON leads (status, created_at);

-- Pogingen per uur. key is een HMAC van het IP-adres, nooit het adres zelf.
CREATE TABLE lead_rate (
  key   TEXT PRIMARY KEY,
  hour  INTEGER NOT NULL,
  count INTEGER NOT NULL
);
CREATE INDEX lead_rate_hour ON lead_rate (hour);
