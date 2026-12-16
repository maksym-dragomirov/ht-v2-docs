-- E3 (change requests): read-only views over change_request, card and card_history.
-- A request does not store its cards or its state (BR-03). Its cards are the ones the
-- request_outdates_cards trigger flagged on insert: the 'needs_update' history rows that cite it.
-- E3's API and E7's report both read these views. Times come from stored rows, never from SQL now.

-- One row per request and flagged card (retired cards left out, as in hall_tile).
--   flag_history_id : the history row the trigger wrote when the request was saved
--   replaced_at     : the first time the card was 'current' again after that row (NULL = not yet)
CREATE VIEW request_card AS
SELECT f.request_id,
       f.card_id,
       c.code,
       c.title,
       c.status,
       c.revision,
       f.flag_history_id,
       (SELECT h2.at FROM card_history h2
         WHERE h2.card_id = f.card_id AND h2.status = 'current' AND h2.id > f.flag_history_id
         ORDER BY h2.id LIMIT 1) AS replaced_at
FROM (SELECT h.change_request_id AS request_id, h.card_id, MIN(h.id) AS flag_history_id
        FROM card_history h
       WHERE h.status = 'needs_update' AND h.change_request_id IS NOT NULL
       GROUP BY h.change_request_id, h.card_id) f
JOIN card c ON c.id = f.card_id AND c.retired = 0;

-- One row per request.
--   is_open          : 1 while any flagged card is not 'current' (BR-03; same rule as hall_tile's bell)
--   updated/replaced : BR-12 counts (cards not 'needs_update' / cards 'current')
--   first_closed_at  : when the last flagged card first went 'current' after the flag; permanent,
--                      even if a later request flags the same cards again (then is_open is 1 again)
--   days_to_replace  : (first_closed_at - created_at) in days, unrounded (BR-13); NULL until then
CREATE VIEW request_closure AS
SELECT cr.id AS request_id,
       cr.station_id,
       s.hall_id,
       cr.board_id,
       cr.created_at,
       COUNT(rc.card_id) AS cards,
       COALESCE(SUM(rc.status <> 'needs_update'), 0) AS updated,
       COALESCE(SUM(rc.status = 'current'), 0) AS replaced,
       CASE WHEN COALESCE(SUM(rc.status <> 'current'), 0) > 0 THEN 1 ELSE 0 END AS is_open,
       CASE WHEN COUNT(rc.card_id) > 0 AND COUNT(rc.replaced_at) = COUNT(rc.card_id)
            THEN MAX(rc.replaced_at) END AS first_closed_at,
       CASE WHEN COUNT(rc.card_id) > 0 AND COUNT(rc.replaced_at) = COUNT(rc.card_id)
            THEN julianday(MAX(rc.replaced_at)) - julianday(cr.created_at) END AS days_to_replace
FROM change_request cr
JOIN station s ON s.id = cr.station_id
LEFT JOIN request_card rc ON rc.request_id = cr.id
GROUP BY cr.id;
