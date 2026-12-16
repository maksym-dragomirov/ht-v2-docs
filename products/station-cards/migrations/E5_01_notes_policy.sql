-- E5 (anonymous near-miss notes): small-station threshold and structural guards on near_miss_note.
-- near_miss_note keeps its shape (id, card_id, month, text, handled): nothing about who wrote a
-- note, and no time of day, is or can be stored (INV-02, BR-14).

-- ROQ-12 / US-505 (D-E5-03): a station with fewer anonymous workers than this does not offer the
-- note form. Default 3. There is no API that writes it: only the platform owner changes it
-- (a migration or a direct database edit). A missing, empty or non-numeric value means 3.
INSERT OR IGNORE INTO config (key, value) VALUES ('notes_min_workers', '3');

-- WF-04 (D-E5-06): dealt with is one way. A handled note can never be set back to open.
CREATE TRIGGER near_miss_note_no_reopen
BEFORE UPDATE OF handled ON near_miss_note
WHEN OLD.handled = 1 AND NEW.handled = 0
BEGIN
    SELECT RAISE(ABORT, 'A note that is dealt with cannot be opened again');
END;

-- A saved note is never edited: only its handled flag may change.
CREATE TRIGGER near_miss_note_fixed
BEFORE UPDATE OF card_id, month, text ON near_miss_note
BEGIN
    SELECT RAISE(ABORT, 'A saved note cannot be edited');
END;
