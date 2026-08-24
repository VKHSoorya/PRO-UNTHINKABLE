-- Zone codes are stable identifiers used by dispatch and configuration screens.
ALTER TABLE "Zone" ADD COLUMN "code" TEXT;

WITH numbered AS (
  SELECT "id", 'ZONE-' || LPAD((ROW_NUMBER() OVER (ORDER BY "createdAt"))::TEXT, 3, '0') AS "code"
  FROM "Zone"
)
UPDATE "Zone" AS z
SET "code" = numbered."code"
FROM numbered
WHERE z."id" = numbered."id";

ALTER TABLE "Zone" ALTER COLUMN "code" SET NOT NULL;
CREATE UNIQUE INDEX "Zone_code_key" ON "Zone"("code");
