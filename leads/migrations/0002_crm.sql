-- Mini-CRM: notities per lead en beheersessies.
CREATE TABLE lead_notes (
  id         TEXT PRIMARY KEY,
  lead_id    TEXT NOT NULL REFERENCES leads (id) ON DELETE CASCADE, -- notities gaan mee met de lead
  created_at TEXT NOT NULL,                                         -- ISO 8601, UTC
  body       TEXT NOT NULL
);
CREATE INDEX lead_notes_lead ON lead_notes (lead_id, created_at);

-- key is een HMAC van het sessietoken, nooit het token zelf.
CREATE TABLE crm_sessions (
  key        TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL -- milliseconden sinds 1970
);
