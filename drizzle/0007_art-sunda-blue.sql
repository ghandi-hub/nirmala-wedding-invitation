-- Custom SQL migration file, put your code below! --
INSERT INTO "themes" ("id", "slug", "enabled")
VALUES ('8d12b019-88ab-4e27-a5cf-7061f2000001', 'art-sunda-blue', true)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
INSERT INTO "theme_versions" ("id", "theme_id", "version", "selectable")
SELECT '8d12b019-88ab-4e27-a5cf-7061f2000002', "id", '1.0.0', true
FROM "themes" WHERE "slug" = 'art-sunda-blue'
ON CONFLICT ("theme_id", "version") DO NOTHING;
