-- Gewenst intakemoment uit /intake/: lokale tijd Europe/Amsterdam, 'YYYY-MM-DDTHH:MM'. Leeg voor gewone aanvragen.
ALTER TABLE leads ADD COLUMN intake_slot TEXT;
