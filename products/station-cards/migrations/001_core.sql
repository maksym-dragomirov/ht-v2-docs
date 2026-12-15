-- Station Cards: core schema (SQLite). Platform-owned and locked.
-- Derived from the prototype's domain-schema.sql, plus the additive tables and columns that
-- let the eight epics work in parallel without touching this file (see ARCHITECTURE.md).
--
-- Privacy by structure (INV-01): no name column on any table, no author/shift/time on notes
-- or guide rows, counts leave only by hall and month.
--
-- Time: every timestamp is ISO-8601 UTC 'YYYY-MM-DDTHH:MM:SSZ'; months are 'YYYY-MM'.
-- Handlers pass explicit timestamps from ctx.iso(); the SQL defaults below are a fallback.
-- Triggers use the frozen test clock (config key '_test_clock') when it is set.

CREATE TABLE config (
    key   TEXT PRIMARY KEY,
    value TEXT                                -- NULL = unset
);
INSERT INTO config (key, value) VALUES ('min_group_size', NULL), ('season_start_month', '9');

CREATE TABLE hall (
    id      INTEGER PRIMARY KEY,
    name    TEXT NOT NULL UNIQUE,             -- Electronics, Woodcraft, Textiles, ...
    icon    TEXT,                             -- /static/icons/<icon>.svg
    retired INTEGER NOT NULL DEFAULT 0 CHECK (retired IN (0, 1))
);

CREATE TABLE responsible (
    id   INTEGER PRIMARY KEY,
    role TEXT NOT NULL UNIQUE                 -- setup technician, shift lead; no person's name (EIR-14)
);

CREATE TABLE station (
    id               INTEGER PRIMARY KEY,
    hall_id          INTEGER NOT NULL REFERENCES hall(id),
    name             TEXT NOT NULL,           -- Soldering, Flashing, Testing, ...
    responsible_id   INTEGER REFERENCES responsible(id),   -- NULL = nobody named (P-06)
    sheet_printed_at TEXT,                    -- when the station's guide sheet was last printed (E6)
    retired          INTEGER NOT NULL DEFAULT 0 CHECK (retired IN (0, 1)),
    UNIQUE (hall_id, name)
);

CREATE TABLE language (
    code TEXT PRIMARY KEY,                    -- en, pl, uk, fr
    name TEXT NOT NULL UNIQUE                 -- English, Polski, Українська, Français
);

-- Optional and anonymous: one row per workplace, an ID, years and a language; never a name.
-- Station languages are NOT derived from it (D-P05); E1 may use it for a headcount only.
CREATE TABLE worker (
    id               INTEGER PRIMARY KEY,
    code             TEXT NOT NULL UNIQUE,    -- ELF-1001
    station_id       INTEGER NOT NULL REFERENCES station(id),
    years_experience INTEGER NOT NULL CHECK (years_experience >= 0),
    language         TEXT NOT NULL REFERENCES language(code),
    retired          INTEGER NOT NULL DEFAULT 0 CHECK (retired IN (0, 1))
);

-- D-P05: a station's languages are set directly on the station (English is implicit).
CREATE TABLE station_language_setting (
    station_id INTEGER NOT NULL REFERENCES station(id),
    language   TEXT NOT NULL REFERENCES language(code),
    PRIMARY KEY (station_id, language)
);

CREATE TABLE board (
    id      INTEGER PRIMARY KEY,
    code    TEXT NOT NULL UNIQUE,             -- EL-01
    name    TEXT NOT NULL,                    -- Controller
    retired INTEGER NOT NULL DEFAULT 0 CHECK (retired IN (0, 1))
);

CREATE TABLE card (
    id           INTEGER PRIMARY KEY,
    code         TEXT NOT NULL UNIQUE,        -- K-014
    station_id   INTEGER NOT NULL REFERENCES station(id),
    board_id     INTEGER NOT NULL REFERENCES board(id),
    title        TEXT NOT NULL,               -- in English: Solder the connector
    revision     INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
    status       TEXT NOT NULL DEFAULT 'current'
                 CHECK (status IN ('current', 'needs_update', 'needs_replacement')),
    sample_image TEXT,                        -- path to the "Sample" picture; NULL = placeholder
    retired      INTEGER NOT NULL DEFAULT 0 CHECK (retired IN (0, 1))
);
CREATE INDEX card_station_board ON card (station_id, board_id);

-- Latest text per language; English is the source. `steps` holds one step per line (no numbers).
-- A station language with no row shows the machine translation of the English (a copy, for now).
CREATE TABLE card_text (
    card_id  INTEGER NOT NULL REFERENCES card(id) ON DELETE CASCADE,
    language TEXT NOT NULL REFERENCES language(code),
    title    TEXT NOT NULL,
    steps    TEXT NOT NULL,
    PRIMARY KEY (card_id, language)
);

-- Every saved revision's text, the latest included (E2 inserts a row on each save; US-212).
CREATE TABLE card_revision_text (
    card_id  INTEGER NOT NULL REFERENCES card(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL CHECK (revision >= 1),
    language TEXT NOT NULL REFERENCES language(code),
    title    TEXT NOT NULL,
    steps    TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    PRIMARY KEY (card_id, revision, language)
);

-- Step 1: a request to change a board at one station. A request is open while any card it
-- flagged is not current; there is no closed flag (state is derived). The STOP card tick is
-- mandatory: a request cannot be stored without it.
CREATE TABLE change_request (
    id               INTEGER PRIMARY KEY,
    station_id       INTEGER NOT NULL REFERENCES station(id),
    board_id         INTEGER NOT NULL REFERENCES board(id),
    reason           TEXT NOT NULL,
    stop_card_ticked INTEGER NOT NULL DEFAULT 1 CHECK (stop_card_ticked = 1),
    created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- "Change history": every status change of a card, written by the triggers below. Append-only.
CREATE TABLE card_history (
    id                INTEGER PRIMARY KEY,
    card_id           INTEGER NOT NULL REFERENCES card(id) ON DELETE CASCADE,
    revision          INTEGER NOT NULL,
    status            TEXT NOT NULL,          -- a card status
    change_request_id INTEGER REFERENCES change_request(id),
    at                TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX card_history_card ON card_history (card_id, id);

-- Near misses at a station. No author, no shift, no timestamp: month only (EIR-14).
CREATE TABLE near_miss_note (
    id      INTEGER PRIMARY KEY,
    card_id INTEGER NOT NULL REFERENCES card(id) ON DELETE CASCADE,
    month   TEXT NOT NULL DEFAULT (strftime('%Y-%m', 'now'))
            CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
    text    TEXT NOT NULL CHECK (length(text) >= 10),
    handled INTEGER NOT NULL DEFAULT 0 CHECK (handled IN (0, 1))   -- the station's role has dealt with it
);

-- Station guide: one binder of questions and answers per station. open (no answer), closed
-- (answered, not printed) or printed (in the binder). Who asked, when and on which shift is
-- not stored; the veteran who checked an answer is a role, not a name.
CREATE TABLE guide_question (
    id              INTEGER PRIMARY KEY,
    station_id      INTEGER NOT NULL REFERENCES station(id),
    topic           TEXT NOT NULL CHECK (topic IN
                    ('Places and materials', 'How the work goes', 'When something is wrong')),  -- English only
    question        TEXT NOT NULL,            -- English
    answer          TEXT,                     -- English; NULL while open
    state           TEXT NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'closed', 'printed')),
    checked_by_role TEXT,                     -- setup technician, shift lead; no name
    checked_at      TEXT,                     -- date the answer was checked or confirmed
    printed_at      TEXT,                     -- date it went into the binder
    CHECK ((state = 'open') = (answer IS NULL))
);
CREATE INDEX guide_question_station ON guide_question (station_id, state);

-- A question or answer corrected in a station language. Without a row, the sheet prints the
-- machine translation of the English.
CREATE TABLE guide_question_text (
    question_id INTEGER NOT NULL REFERENCES guide_question(id) ON DELETE CASCADE,
    language    TEXT NOT NULL REFERENCES language(code) CHECK (language <> 'en'),
    question    TEXT,
    answer      TEXT,
    PRIMARY KEY (question_id, language)
);

-- Newcomer searches in the binder: found in print = 'repeat', otherwise 'new'.
-- Hall and month only: no station, asker, shift or time.
CREATE TABLE guide_ask_count (
    hall_id INTEGER NOT NULL REFERENCES hall(id),
    month   TEXT NOT NULL CHECK (month GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
    new     INTEGER NOT NULL DEFAULT 0,
    repeat  INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (hall_id, month)
);

-- The January review at a station. One talk per station and season; the veteran is not named.
CREATE TABLE guide_review_talk (
    station_id INTEGER NOT NULL REFERENCES station(id),
    season     TEXT NOT NULL,                 -- 2026 = the season starting in September 2026
    changed    TEXT,
    missing    TEXT,
    wrong      TEXT,
    PRIMARY KEY (station_id, season)
);

-- 1. A change request puts that board's cards at that station into 'needs_update'.
CREATE TRIGGER request_outdates_cards
AFTER INSERT ON change_request
BEGIN
    UPDATE card SET status = 'needs_update'
     WHERE board_id = NEW.board_id AND station_id = NEW.station_id;
    INSERT INTO card_history (card_id, revision, status, change_request_id, at)
    SELECT id, revision, 'needs_update', NEW.id, NEW.created_at FROM card
     WHERE board_id = NEW.board_id AND station_id = NEW.station_id;
END;

-- 2. The responsible saves a new revision: the paper card must now be replaced. The history row
--    links the latest request for that board and station when the card was waiting for an update.
CREATE TRIGGER new_revision_needs_replacement
AFTER UPDATE OF revision ON card
WHEN NEW.revision > OLD.revision
BEGIN
    UPDATE card SET status = 'needs_replacement' WHERE id = NEW.id;
    INSERT INTO card_history (card_id, revision, status, change_request_id, at)
    VALUES (NEW.id, NEW.revision, 'needs_replacement',
            CASE WHEN OLD.status = 'needs_update' THEN
                (SELECT id FROM change_request
                  WHERE station_id = NEW.station_id AND board_id = NEW.board_id
                  ORDER BY created_at DESC, id DESC LIMIT 1) END,
            COALESCE((SELECT value FROM config WHERE key = '_test_clock'),
                     strftime('%Y-%m-%dT%H:%M:%SZ', 'now')));
END;

-- 3. Manual confirmation: only a replaced card may go back to 'current'.
CREATE TRIGGER confirm_only_after_update
BEFORE UPDATE OF status ON card
WHEN NEW.status = 'current' AND OLD.status = 'needs_update'
BEGIN
    SELECT RAISE(ABORT, 'update the digital card before confirming the paper replacement');
END;

CREATE TRIGGER log_replacement
AFTER UPDATE OF status ON card
WHEN NEW.status = 'current' AND OLD.status = 'needs_replacement'
BEGIN
    INSERT INTO card_history (card_id, revision, status, change_request_id, at)
    VALUES (NEW.id, NEW.revision, 'current',
            (SELECT change_request_id FROM card_history WHERE card_id = NEW.id ORDER BY id DESC LIMIT 1),
            COALESCE((SELECT value FROM config WHERE key = '_test_clock'),
                     strftime('%Y-%m-%dT%H:%M:%SZ', 'now')));
END;

-- History is append-only (US-210 AC2).
CREATE TRIGGER card_history_no_update BEFORE UPDATE ON card_history
BEGIN SELECT RAISE(ABORT, 'card history is append-only'); END;
CREATE TRIGGER card_history_no_delete BEFORE DELETE ON card_history
BEGIN SELECT RAISE(ABORT, 'card history is append-only'); END;

-- The languages a station's cards and guide come in: English, and every language set on the station.
CREATE VIEW station_language AS
SELECT s.id AS station_id, 'en' AS language FROM station s
UNION
SELECT station_id, language FROM station_language_setting;

-- Bells and tile counts (retired rows do not count). Red bell: cards not 'current'.
-- Yellow bell: open guide questions.
CREATE VIEW station_tile AS
SELECT s.id AS station_id, s.hall_id, s.name AS station, r.role AS responsible,
       (SELECT COUNT(*) FROM worker w WHERE w.station_id = s.id AND w.retired = 0) AS workers,
       (SELECT COUNT(*) FROM card c WHERE c.station_id = s.id AND c.retired = 0) AS cards,
       (SELECT COUNT(*) FROM card c WHERE c.station_id = s.id AND c.retired = 0 AND c.status <> 'current') AS bell,
       (SELECT COUNT(*) FROM guide_question q WHERE q.station_id = s.id AND q.state = 'open') AS yellow_bell,
       (SELECT COUNT(*) FROM near_miss_note n JOIN card c ON c.id = n.card_id
         WHERE c.station_id = s.id AND n.handled = 0) AS open_notes
FROM station s LEFT JOIN responsible r ON r.id = s.responsible_id;

-- A request is open while any card it flagged is not current.
CREATE VIEW hall_tile AS
SELECT h.id AS hall_id, h.name AS hall,
       (SELECT COUNT(DISTINCT cr.id) FROM change_request cr
          JOIN card c ON c.board_id = cr.board_id AND c.station_id = cr.station_id
          JOIN station s ON s.id = c.station_id
         WHERE s.hall_id = h.id AND c.retired = 0 AND c.status <> 'current') AS bell,
       (SELECT COUNT(*) FROM guide_question q JOIN station s ON s.id = q.station_id
         WHERE s.hall_id = h.id AND q.state = 'open') AS yellow_bell
FROM hall h;

-- The only report that leaves the tool: hall and month (EIR-21). No bench, shift or elf.
CREATE VIEW hall_month_notes AS
SELECT h.id AS hall_id, h.name AS hall, n.month, COUNT(*) AS notes
FROM near_miss_note n
JOIN card c ON c.id = n.card_id
JOIN station s ON s.id = c.station_id
JOIN hall h ON h.id = s.hall_id
GROUP BY h.id, n.month;
