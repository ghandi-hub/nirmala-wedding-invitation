INSERT INTO "themes" ("id", "slug", "enabled")
VALUES ('a87e3b18-8752-4c7f-9a40-702621300001', 'anselma', true)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
INSERT INTO "theme_versions" ("id", "theme_id", "version", "selectable")
SELECT 'a87e3b18-8752-4c7f-9a40-702621300002', "id", '1.0.0', true
FROM "themes" WHERE "slug" = 'anselma'
ON CONFLICT ("theme_id", "version") DO NOTHING;
