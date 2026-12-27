BEGIN IMMEDIATE;
ALTER TABLE part ADD COLUMN inherit_threshold INTEGER NOT NULL DEFAULT 0 CHECK(inherit_threshold IN (0,1));
ALTER TABLE part ADD COLUMN muted_until TEXT;
ALTER TABLE project ADD COLUMN built INTEGER NOT NULL DEFAULT 0 CHECK(built>=0);

CREATE TABLE purchase(
 id INTEGER PRIMARY KEY, part_id INTEGER NOT NULL REFERENCES part,
 name TEXT NOT NULL, category TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty>0),
 estimate INTEGER, price INTEGER, currency TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('À commander','Commandé','Reçu','Annulé')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, ordered_at TEXT, received_at TEXT,
 movement_id INTEGER UNIQUE REFERENCES movement
) STRICT;
CREATE INDEX purchase_part ON purchase(part_id,status);

CREATE TABLE lot(
 id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES project,
 boards INTEGER NOT NULL CHECK(boards>0), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 cancelled_at TEXT
) STRICT;
CREATE INDEX lot_project ON lot(project_id);
CREATE TABLE lot_item(
 lot_id INTEGER NOT NULL REFERENCES lot, movement_id INTEGER PRIMARY KEY REFERENCES movement,
 price INTEGER, currency TEXT NOT NULL
) STRICT;
CREATE TABLE guide(
 project_id INTEGER PRIMARY KEY REFERENCES project, card INTEGER NOT NULL,
 cursor INTEGER NOT NULL, placed TEXT NOT NULL CHECK(json_valid(placed))
) STRICT;
CREATE TABLE guide_log(
 id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES project, card INTEGER NOT NULL,
 step TEXT NOT NULL, action TEXT NOT NULL, note TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE closing(
 id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES project,
 summary TEXT NOT NULL CHECK(json_valid(summary)), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 reopened_at TEXT
) STRICT;

CREATE TABLE kit(
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
 margin INTEGER NOT NULL CHECK(margin BETWEEN 0 AND 100),
 state TEXT NOT NULL DEFAULT 'Disponible' CHECK(state IN ('Disponible','Préparé','Consommé')),
 revision INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE kit_item(
 kit_id INTEGER NOT NULL REFERENCES kit, part_id INTEGER NOT NULL REFERENCES part,
 qty INTEGER NOT NULL CHECK(qty>0), needed INTEGER NOT NULL CHECK(needed>=qty),
 PRIMARY KEY(kit_id,part_id)
) STRICT;
CREATE TABLE kit_project(
 kit_id INTEGER NOT NULL REFERENCES kit, project_id INTEGER NOT NULL REFERENCES project,
 PRIMARY KEY(kit_id,project_id)
) STRICT;
CREATE TABLE kit_use(
 kit_id INTEGER NOT NULL REFERENCES kit, movement_id INTEGER PRIMARY KEY REFERENCES movement
) STRICT;
CREATE TABLE measurement(
 id INTEGER PRIMARY KEY, part_id INTEGER REFERENCES part, project_id INTEGER REFERENCES project,
 card INTEGER, kind TEXT NOT NULL, unit TEXT NOT NULL, taken TEXT NOT NULL, instrument TEXT NOT NULL,
 note TEXT NOT NULL, expected REAL, measured REAL NOT NULL, conforms INTEGER NOT NULL CHECK(conforms IN (0,1)),
 photo TEXT, CHECK((part_id IS NULL)<>(project_id IS NULL)), CHECK(card IS NULL OR project_id IS NOT NULL)
) STRICT;
CREATE TABLE technical(
 id INTEGER PRIMARY KEY, part_id INTEGER NOT NULL REFERENCES part, kind TEXT NOT NULL, name TEXT NOT NULL,
 note TEXT NOT NULL, data BLOB, sha256 TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TABLE review(
 first_id INTEGER NOT NULL REFERENCES part, second_id INTEGER NOT NULL REFERENCES part,
 first_version INTEGER NOT NULL, second_version INTEGER NOT NULL, decision TEXT NOT NULL,
 PRIMARY KEY(first_id,second_id), CHECK(first_id<second_id)
) STRICT;

-- Les protections du journal utilisent le total réservé aux projets et aux kits.
DROP VIEW available;
CREATE VIEW available AS SELECT s.*,
 COALESCE((SELECT SUM(reserved) FROM bom WHERE part_id=s.id),0) +
 COALESCE((SELECT SUM(i.needed) FROM kit_item i JOIN kit k ON i.kit_id=k.id
   WHERE i.part_id=s.id AND k.state='Préparé'),0) held FROM stock s;
CREATE INDEX kit_part ON kit_item(part_id);
CREATE VIEW bin_stock AS SELECT part_id,location_id,SUM(delta) qty FROM movement
 GROUP BY part_id,location_id HAVING SUM(delta)>0;
PRAGMA user_version=10;
COMMIT;
