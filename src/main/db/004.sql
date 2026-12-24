BEGIN IMMEDIATE;
CREATE TABLE movement_label (
 movement_id INTEGER PRIMARY KEY REFERENCES movement(id),
 name TEXT NOT NULL
) STRICT;
INSERT INTO movement_label SELECT m.id,p.name FROM movement m JOIN part p ON p.id=m.part_id;
CREATE TRIGGER capture_label AFTER INSERT ON movement BEGIN
 INSERT INTO movement_label SELECT NEW.id,name FROM part WHERE id=NEW.part_id;
END;
CREATE TRIGGER immutable_label_update BEFORE UPDATE ON movement_label BEGIN
 SELECT RAISE(ABORT,'Libellé historique immuable');
END;
CREATE TRIGGER immutable_label_delete BEFORE DELETE ON movement_label BEGIN
 SELECT RAISE(ABORT,'Libellé historique immuable');
END;
PRAGMA user_version=4;
COMMIT;
