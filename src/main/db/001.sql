PRAGMA foreign_keys = ON;
BEGIN;
CREATE TABLE part (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL CHECK(trim(name)<>''),
 category TEXT NOT NULL, value TEXT, specs TEXT, maker TEXT, mpn TEXT, lcsc TEXT,
 footprint TEXT, photo TEXT, datasheet TEXT, purchase_url TEXT,
 unit_micros INTEGER CHECK(unit_micros>=0), currency TEXT NOT NULL DEFAULT 'EUR',
 threshold INTEGER NOT NULL DEFAULT 0 CHECK(threshold>=0)
) STRICT;
CREATE INDEX part_mpn ON part(mpn);
CREATE INDEX part_lcsc ON part(lcsc);
CREATE TABLE location (
 id INTEGER PRIMARY KEY, box TEXT NOT NULL, drawer TEXT NOT NULL, slot TEXT NOT NULL,
 UNIQUE(box,drawer,slot)
) STRICT;
CREATE TABLE project (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL,
 description TEXT, status TEXT NOT NULL
) STRICT;
CREATE TABLE attachment (
 id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES project,
 relative_path TEXT NOT NULL, kind TEXT NOT NULL
) STRICT;
CREATE TABLE bom (
 id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES project,
 part_id INTEGER REFERENCES part, label TEXT NOT NULL, designators TEXT,
 qty INTEGER NOT NULL CHECK(qty>0)
) STRICT;
CREATE TABLE movement (
 id INTEGER PRIMARY KEY, part_id INTEGER NOT NULL REFERENCES part,
 location_id INTEGER NOT NULL REFERENCES location, delta INTEGER NOT NULL CHECK(delta<>0),
 reason TEXT NOT NULL, project_id INTEGER REFERENCES project,
 reverses INTEGER UNIQUE REFERENCES movement, operation_key TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX movement_bin ON movement(part_id,location_id);
CREATE TRIGGER check_movement BEFORE INSERT ON movement BEGIN
 SELECT RAISE(ABORT,'Stock insuffisant') WHERE NEW.delta + COALESCE(
  (SELECT SUM(delta) FROM movement WHERE part_id=NEW.part_id AND location_id=NEW.location_id),0)<0;
 SELECT RAISE(ABORT,'Annulation invalide') WHERE NEW.reverses IS NOT NULL AND NOT EXISTS
  (SELECT 1 FROM movement WHERE id=NEW.reverses AND part_id=NEW.part_id
   AND location_id=NEW.location_id AND delta=-NEW.delta AND project_id IS NEW.project_id);
END;
CREATE TRIGGER immutable_update BEFORE UPDATE ON movement BEGIN SELECT RAISE(ABORT,'Journal immuable'); END;
CREATE TRIGGER immutable_delete BEFORE DELETE ON movement BEGIN SELECT RAISE(ABORT,'Journal immuable'); END;
CREATE VIEW stock AS
 SELECT p.id,COALESCE(SUM(m.delta),0) AS qty,p.threshold
 FROM part p LEFT JOIN movement m ON m.part_id=p.id GROUP BY p.id;
CREATE VIEW needs AS
 SELECT b.project_id,b.part_id,SUM(b.qty) AS required,
 MAX(0,SUM(b.qty)-COALESCE(s.qty,0)) AS missing
 FROM bom b LEFT JOIN stock s ON s.id=b.part_id
 GROUP BY b.project_id,b.part_id,CASE WHEN b.part_id IS NULL THEN b.id END;
PRAGMA user_version=1;
COMMIT;
