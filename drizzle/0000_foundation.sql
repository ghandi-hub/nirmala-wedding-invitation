CREATE TABLE "gift_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"provider" text NOT NULL,
	"account_name" text NOT NULL,
	"account_number" text NOT NULL,
	"visible" boolean DEFAULT false NOT NULL,
	CONSTRAINT "gift_accounts_invitation_id_position_unique" UNIQUE("invitation_id","position"),
	CONSTRAINT "gifts_position" CHECK ("gift_accounts"."position" >= 0),
	CONSTRAINT "gifts_provider_not_blank" CHECK (btrim("gift_accounts"."provider") <> ''),
	CONSTRAINT "gifts_account_name_not_blank" CHECK (btrim("gift_accounts"."account_name") <> ''),
	CONSTRAINT "gifts_account_number_not_blank" CHECK (btrim("gift_accounts"."account_number") <> '')
);
--> statement-breakpoint
CREATE TABLE "guests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"display_name" text NOT NULL,
	"token_hash" text NOT NULL,
	"revoked_at" timestamp with time zone,
	"max_attendees" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "guests_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "guests_invitation_id_id_unique" UNIQUE("invitation_id","id"),
	CONSTRAINT "guests_limit" CHECK ("guests"."max_attendees" > 0),
	CONSTRAINT "guests_display_name_not_blank" CHECK (btrim("guests"."display_name") <> ''),
	CONSTRAINT "guests_token_hash_not_blank" CHECK (btrim("guests"."token_hash") <> '')
);
--> statement-breakpoint
CREATE TABLE "invitation_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"time_zone" text DEFAULT 'Asia/Jakarta' NOT NULL,
	"venue" text NOT NULL,
	"address" text NOT NULL,
	"map_url" text,
	CONSTRAINT "events_duration" CHECK ("invitation_events"."ends_at" > "invitation_events"."starts_at"),
	CONSTRAINT "events_kind" CHECK ("invitation_events"."kind" IN ('akad','resepsi','other')),
	CONSTRAINT "events_map_https" CHECK ("invitation_events"."map_url" LIKE 'https://%'),
	CONSTRAINT "events_title_not_blank" CHECK (btrim("invitation_events"."title") <> ''),
	CONSTRAINT "events_time_zone_not_blank" CHECK (btrim("invitation_events"."time_zone") <> ''),
	CONSTRAINT "events_venue_not_blank" CHECK (btrim("invitation_events"."venue") <> ''),
	CONSTRAINT "events_address_not_blank" CHECK (btrim("invitation_events"."address") <> '')
);
--> statement-breakpoint
CREATE TABLE "invitation_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"asset_id" uuid NOT NULL,
	"role" text NOT NULL,
	"alt_text" text,
	"partner_id" uuid,
	"story_id" uuid,
	CONSTRAINT "invitation_media_invitation_id_role_position_unique" UNIQUE("invitation_id","role","position"),
	CONSTRAINT "media_role" CHECK ("invitation_media"."role" IN ('cover','profile','gallery','story','audio','social')),
	CONSTRAINT "media_position" CHECK ("invitation_media"."position" >= 0),
	CONSTRAINT "media_profile_target" CHECK (("invitation_media"."role" = 'profile') = ("invitation_media"."partner_id" IS NOT NULL)),
	CONSTRAINT "media_story_target" CHECK (("invitation_media"."role" = 'story') = ("invitation_media"."story_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "invitation_partners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"display_name" text NOT NULL,
	"full_name" text,
	"profile" text,
	"family_text" text,
	CONSTRAINT "invitation_partners_invitation_id_id_unique" UNIQUE("invitation_id","id"),
	CONSTRAINT "invitation_partners_invitation_id_position_unique" UNIQUE("invitation_id","position"),
	CONSTRAINT "partners_position" CHECK ("invitation_partners"."position" IN (1,2)),
	CONSTRAINT "partners_display_name_not_blank" CHECK (btrim("invitation_partners"."display_name") <> '')
);
--> statement-breakpoint
CREATE TABLE "invitation_stories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"occurred_on" date,
	CONSTRAINT "invitation_stories_invitation_id_id_unique" UNIQUE("invitation_id","id"),
	CONSTRAINT "invitation_stories_invitation_id_position_unique" UNIQUE("invitation_id","position"),
	CONSTRAINT "stories_position" CHECK ("invitation_stories"."position" >= 0),
	CONSTRAINT "stories_title_not_blank" CHECK (btrim("invitation_stories"."title") <> ''),
	CONSTRAINT "stories_body_not_blank" CHECK (btrim("invitation_stories"."body") <> '')
);
--> statement-breakpoint
CREATE TABLE "invitation_theme_settings" (
	"invitation_id" uuid NOT NULL,
	"theme_version_id" uuid NOT NULL,
	"settings" jsonb NOT NULL,
	CONSTRAINT "theme_settings_pk" PRIMARY KEY("invitation_id","theme_version_id"),
	CONSTRAINT "theme_settings_object" CHECK (jsonb_typeof("invitation_theme_settings"."settings") = 'object')
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"theme_version_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"closing_text" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"rsvp_enabled" boolean DEFAULT false NOT NULL,
	"wishes_enabled" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_slug_unique" UNIQUE("slug"),
	CONSTRAINT "invitations_workspace_id_id_unique" UNIQUE("workspace_id","id"),
	CONSTRAINT "invitations_slug" CHECK (length("invitations"."slug") <= 80 AND "invitations"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "invitations_title_not_blank" CHECK (btrim("invitations"."title") <> ''),
	CONSTRAINT "invitations_revision" CHECK ("invitations"."revision" > 0),
	CONSTRAINT "invitations_publication" CHECK (
   ("invitations"."status" = 'draft' AND "invitations"."published_at" IS NULL) OR
   ("invitations"."status" = 'published' AND "invitations"."published_at" IS NOT NULL AND "invitations"."deleted_at" IS NULL)
 )
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"object_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_assets_object_key_unique" UNIQUE("object_key"),
	CONSTRAINT "media_assets_invitation_id_id_unique" UNIQUE("invitation_id","id"),
	CONSTRAINT "assets_object_key_not_blank" CHECK (btrim("media_assets"."object_key") <> ''),
	CONSTRAINT "assets_mime_type_not_blank" CHECK (btrim("media_assets"."mime_type") <> ''),
	CONSTRAINT "assets_status" CHECK ("media_assets"."status" IN ('pending','ready','rejected')),
	CONSTRAINT "assets_size" CHECK ("media_assets"."size_bytes" > 0 AND "media_assets"."width" > 0 AND "media_assets"."height" > 0)
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"workspace_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_workspace_id_user_id_pk" PRIMARY KEY("workspace_id","user_id"),
	CONSTRAINT "memberships_role" CHECK ("memberships"."role" IN ('owner','admin'))
);
--> statement-breakpoint
CREATE TABLE "preview_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"invitation_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "preview_grants_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "preview_grants_token_hash_not_blank" CHECK (btrim("preview_grants"."token_hash") <> ''),
	CONSTRAINT "preview_grants_expiry" CHECK ("preview_grants"."expires_at" > "preview_grants"."created_at")
);
--> statement-breakpoint
CREATE TABLE "rsvp_requests" (
	"invitation_id" uuid NOT NULL,
	"guest_id" uuid NOT NULL,
	"attending" boolean NOT NULL,
	"attendee_count" integer NOT NULL,
	"request_id" uuid NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rsvp_requests_invitation_id_guest_id_request_id_pk" PRIMARY KEY("invitation_id","guest_id","request_id"),
	CONSTRAINT "rsvp_requests_count" CHECK (("rsvp_requests"."attending" AND "rsvp_requests"."attendee_count" > 0) OR (NOT "rsvp_requests"."attending" AND "rsvp_requests"."attendee_count" = 0))
);
--> statement-breakpoint
CREATE TABLE "rsvps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"guest_id" uuid NOT NULL,
	"attending" boolean NOT NULL,
	"attendee_count" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rsvps_invitation_id_guest_id_unique" UNIQUE("invitation_id","guest_id"),
	CONSTRAINT "rsvps_count" CHECK (("rsvps"."attending" AND "rsvps"."attendee_count" > 0) OR (NOT "rsvps"."attending" AND "rsvps"."attendee_count" = 0))
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "sessions_token_hash_not_blank" CHECK (btrim("sessions"."token_hash") <> ''),
	CONSTRAINT "sessions_expiry" CHECK ("sessions"."expires_at" > "sessions"."created_at")
);
--> statement-breakpoint
CREATE TABLE "theme_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"theme_id" uuid NOT NULL,
	"version" text NOT NULL,
	"selectable" boolean DEFAULT false NOT NULL,
	CONSTRAINT "theme_versions_theme_id_version_unique" UNIQUE("theme_id","version"),
	CONSTRAINT "theme_versions_version_not_blank" CHECK (btrim("theme_versions"."version") <> '')
);
--> statement-breakpoint
CREATE TABLE "themes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	CONSTRAINT "themes_slug_unique" UNIQUE("slug"),
	CONSTRAINT "themes_slug" CHECK (length("themes"."slug") <= 80 AND "themes"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email_normalized" text NOT NULL,
	"password_hash" text NOT NULL,
	"disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_normalized_unique" UNIQUE("email_normalized"),
	CONSTRAINT "users_email_normalized_not_blank" CHECK (btrim("users"."email_normalized") <> ''),
	CONSTRAINT "users_password_hash_not_blank" CHECK (btrim("users"."password_hash") <> ''),
	CONSTRAINT "users_normalized_email" CHECK ("users"."email_normalized" = lower(btrim("users"."email_normalized")))
);
--> statement-breakpoint
CREATE TABLE "wishes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"guest_id" uuid,
	"display_name" text NOT NULL,
	"body" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"moderated_by" uuid,
	"moderated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishes_display_name_not_blank" CHECK (btrim("wishes"."display_name") <> ''),
	CONSTRAINT "wishes_body_not_blank" CHECK (btrim("wishes"."body") <> ''),
	CONSTRAINT "wishes_status" CHECK ("wishes"."status" IN ('pending','approved','rejected'))
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workspaces_name_not_blank" CHECK (btrim("workspaces"."name") <> '')
);
--> statement-breakpoint
ALTER TABLE "gift_accounts" ADD CONSTRAINT "gift_accounts_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_events" ADD CONSTRAINT "invitation_events_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_media" ADD CONSTRAINT "invitation_media_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_media" ADD CONSTRAINT "media_asset_fk" FOREIGN KEY ("invitation_id","asset_id") REFERENCES "public"."media_assets"("invitation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_media" ADD CONSTRAINT "media_partner_fk" FOREIGN KEY ("invitation_id","partner_id") REFERENCES "public"."invitation_partners"("invitation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_media" ADD CONSTRAINT "media_story_fk" FOREIGN KEY ("invitation_id","story_id") REFERENCES "public"."invitation_stories"("invitation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_partners" ADD CONSTRAINT "invitation_partners_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_stories" ADD CONSTRAINT "invitation_stories_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_theme_settings" ADD CONSTRAINT "invitation_theme_settings_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_theme_settings" ADD CONSTRAINT "invitation_theme_settings_theme_version_id_theme_versions_id_fk" FOREIGN KEY ("theme_version_id") REFERENCES "public"."theme_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_theme_version_id_theme_versions_id_fk" FOREIGN KEY ("theme_version_id") REFERENCES "public"."theme_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preview_grants" ADD CONSTRAINT "preview_grants_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preview_grants" ADD CONSTRAINT "preview_invitation_fk" FOREIGN KEY ("workspace_id","invitation_id") REFERENCES "public"."invitations"("workspace_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvp_requests" ADD CONSTRAINT "rsvp_requests_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvp_requests" ADD CONSTRAINT "rsvp_requests_guest_fk" FOREIGN KEY ("invitation_id","guest_id") REFERENCES "public"."guests"("invitation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_guest_fk" FOREIGN KEY ("invitation_id","guest_id") REFERENCES "public"."guests"("invitation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "theme_versions" ADD CONSTRAINT "theme_versions_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_moderated_by_users_id_fk" FOREIGN KEY ("moderated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_guest_fk" FOREIGN KEY ("invitation_id","guest_id") REFERENCES "public"."guests"("invitation_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "events_invitation_start_idx" ON "invitation_events" USING btree ("invitation_id","starts_at");--> statement-breakpoint
CREATE INDEX "media_asset_idx" ON "invitation_media" USING btree ("invitation_id","asset_id");--> statement-breakpoint
CREATE INDEX "media_story_idx" ON "invitation_media" USING btree ("invitation_id","story_id");--> statement-breakpoint
CREATE UNIQUE INDEX "media_single_role_idx" ON "invitation_media" USING btree ("invitation_id","role") WHERE "invitation_media"."role" IN ('cover','audio','social');--> statement-breakpoint
CREATE UNIQUE INDEX "media_profile_idx" ON "invitation_media" USING btree ("invitation_id","partner_id") WHERE "invitation_media"."role" = 'profile';--> statement-breakpoint
CREATE INDEX "theme_settings_version_idx" ON "invitation_theme_settings" USING btree ("theme_version_id");--> statement-breakpoint
CREATE INDEX "invitations_workspace_status_idx" ON "invitations" USING btree ("workspace_id","status");--> statement-breakpoint
CREATE INDEX "invitations_theme_idx" ON "invitations" USING btree ("theme_version_id");--> statement-breakpoint
CREATE INDEX "memberships_user_idx" ON "memberships" USING btree ("user_id","workspace_id");--> statement-breakpoint
CREATE INDEX "preview_grants_session_idx" ON "preview_grants" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "preview_grants_invitation_idx" ON "preview_grants" USING btree ("workspace_id","invitation_id");--> statement-breakpoint
CREATE INDEX "preview_grants_expires_idx" ON "preview_grants" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_idx" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "wishes_status_idx" ON "wishes" USING btree ("invitation_id","status","created_at");--> statement-breakpoint
CREATE INDEX "wishes_guest_idx" ON "wishes" USING btree ("invitation_id","guest_id");--> statement-breakpoint
CREATE INDEX "wishes_moderator_idx" ON "wishes" USING btree ("moderated_by");