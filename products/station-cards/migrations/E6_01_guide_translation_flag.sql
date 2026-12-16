-- E6 (station guide): tell a hand-written or hand-corrected translation from a machine one.
-- D-E6-01: the server has no translator (NFR-02). A language with no row, and the rows the demo
-- seed carries (the prototype's simulated machine translations), are machine translations and
-- print as "(<Language>, machine translation)". A row is "corrected" only when a person wrote or
-- corrected text in it (corrected = 1) and then prints as "(<Language>, corrected translation)".
-- The default 0 keeps every existing and seeded row a machine translation.
ALTER TABLE guide_question_text
    ADD COLUMN corrected INTEGER NOT NULL DEFAULT 0 CHECK (corrected IN (0, 1));
