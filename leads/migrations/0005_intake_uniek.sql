-- Eén lead per intakemoment. Gewone contactleads hebben intake_slot NULL en tellen niet mee.
-- Faalt alleen als er al dubbele slots in D1 staan; controleer vooraf met:
-- SELECT intake_slot, count(*) FROM leads WHERE intake_slot IS NOT NULL GROUP BY 1 HAVING count(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS leads_intake_slot_uniek ON leads (intake_slot) WHERE intake_slot IS NOT NULL;
