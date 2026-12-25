BEGIN IMMEDIATE;
-- Les anciennes nomenclatures de plusieurs cartes exprimaient un total de lot.
ALTER TABLE bom ADD COLUMN per_card INTEGER CHECK(per_card>0);
UPDATE bom SET per_card=qty WHERE project_id IN (
 SELECT id FROM project WHERE json_extract(costs,'$.boards')=1
);
PRAGMA user_version=9;
COMMIT;
