BEGIN IMMEDIATE;
CREATE TABLE trash (
  part_id INTEGER PRIMARY KEY REFERENCES part,
  removed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TRIGGER no_archived_movement BEFORE INSERT ON movement
WHEN EXISTS (SELECT 1 FROM trash WHERE part_id=NEW.part_id)
BEGIN SELECT RAISE(ABORT,'Référence dans la corbeille'); END;
DROP VIEW stock;
CREATE VIEW stock AS
 SELECT p.id,COALESCE(SUM(m.delta),0) AS qty,p.threshold
 FROM part p LEFT JOIN movement m ON m.part_id=p.id
 WHERE NOT EXISTS (SELECT 1 FROM trash WHERE part_id=p.id)
 GROUP BY p.id;
PRAGMA user_version=2;
COMMIT;
