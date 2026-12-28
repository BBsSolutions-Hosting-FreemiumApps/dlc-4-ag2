-- E-mailopvolging: toestemming en afmelding per lead, plus wachtrij en logboek in één tabel.
ALTER TABLE leads ADD COLUMN followup_consent_at TEXT; -- alleen gevuld als de bezoeker het losse vakje aanvinkte
ALTER TABLE leads ADD COLUMN unsubscribed_at TEXT;     -- ISO 8601, UTC

-- Tijden zijn milliseconden sinds 1970.
CREATE TABLE email_queue (
  key              TEXT PRIMARY KEY, -- '<kind>/<lead-id>', ook de Idempotency-Key bij Resend
  lead_id          TEXT NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  kind             TEXT NOT NULL CHECK (kind IN ('bevestiging', 'melding', 'opvolg3', 'opvolg7')),
  status           TEXT NOT NULL DEFAULT 'wacht' CHECK (status IN ('wacht', 'bezig', 'verzonden', 'mislukt', 'vervallen')),
  created_at       INTEGER NOT NULL,
  due_at           INTEGER NOT NULL, -- gepland moment, verandert niet
  next_at          INTEGER NOT NULL, -- eerstvolgende poging, of einde van de reservering bij 'bezig'
  attempts         INTEGER NOT NULL DEFAULT 0,
  first_attempt_at INTEGER,
  sent_at          INTEGER,
  provider_id      TEXT,             -- id van Resend
  last_error       TEXT              -- alleen een code, geen persoonsgegevens
);
CREATE INDEX email_queue_next ON email_queue (status, next_at);
CREATE INDEX email_queue_lead ON email_queue (lead_id);
