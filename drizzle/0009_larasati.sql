INSERT INTO "themes" ("id", "slug", "enabled")
VALUES ('378d4fd4-1505-4fe4-a612-a13ab3a2514f', 'larasati', true)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
INSERT INTO "theme_versions" ("id", "theme_id", "version", "selectable")
SELECT 'a60e6777-f6f1-4143-86f8-23f126c121b9', "id", '1.0.0', true
FROM "themes" WHERE "slug" = 'larasati'
ON CONFLICT ("theme_id", "version") DO NOTHING;
