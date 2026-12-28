-- Google Agenda bij een intake: het agenda-item en de Meet-link per lead,
-- plus twee nieuwe soorten in de wachtrij:
--   'agenda'      maakt het agenda-item aan (geen e-mail)
--   'agendafout'  melding aan Ben als dat niet lukt
ALTER TABLE leads ADD COLUMN google_event_id TEXT; -- vast id, afgeleid van het lead-id
ALTER TABLE leads ADD COLUMN meet_url TEXT;        -- https://meet.google.com/...

-- SQLite kan een CHECK niet aanpassen: tabel opnieuw opbouwen met dezelfde inhoud.
CREATE TABLE email_queue_nieuw (
  key              TEXT PRIMARY KEY, -- '<kind>/<lead-id>', ook de Idempotency-Key bij Resend
  lead_id          TEXT NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  kind             TEXT NOT NULL CHECK (kind IN ('bevestiging', 'melding', 'opvolg3', 'opvolg7', 'agenda', 'agendafout')),
  status           TEXT NOT NULL DEFAULT 'wacht' CHECK (status IN ('wacht', 'bezig', 'verzonden', 'mislukt', 'vervallen')),
  created_at       INTEGER NOT NULL,
  due_at           INTEGER NOT NULL, -- gepland moment, verandert niet
  next_at          INTEGER NOT NULL, -- eerstvolgende poging, of einde van de reservering bij 'bezig'
  attempts         INTEGER NOT NULL DEFAULT 0,
  first_attempt_at INTEGER,
  sent_at          INTEGER,
  provider_id      TEXT,             -- id van Resend, bij 'agenda' het id van het agenda-item
  last_error       TEXT              -- alleen een code, geen persoonsgegevens
);
INSERT INTO email_queue_nieuw (key, lead_id, kind, status, created_at, due_at, next_at, attempts, first_attempt_at, sent_at, provider_id, last_error)
  SELECT key, lead_id, kind, status, created_at, due_at, next_at, attempts, first_attempt_at, sent_at, provider_id, last_error FROM email_queue;
DROP TABLE email_queue;
ALTER TABLE email_queue_nieuw RENAME TO email_queue;
CREATE INDEX email_queue_next ON email_queue (status, next_at);
CREATE INDEX email_queue_lead ON email_queue (lead_id);
