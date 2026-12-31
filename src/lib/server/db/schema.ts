import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	date,
	foreignKey,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
	type AnyPgColumn
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().defaultRandom();
const instant = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => instant('created_at').notNull().defaultNow();
const restrict = { onDelete: 'restrict' } as const;
const nonEmpty = (table: string, ...columns: AnyPgColumn[]) =>
	columns.map((column) => check(`${table}_${column.name}_not_blank`, sql`btrim(${column}) <> ''`));
const validSlug = (name: string, column: AnyPgColumn) =>
	check(name, sql`length(${column}) <= 80 AND ${column} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`);

export const users = pgTable(
	'users',
	{
		id: id(),
		emailNormalized: text('email_normalized').notNull().unique(),
		passwordHash: text('password_hash'),
		googleSubject: text('google_subject').unique(),
		disabledAt: instant('disabled_at'),
		createdAt: createdAt()
	},
	(t) => [
		...nonEmpty('users', t.emailNormalized, t.passwordHash, t.googleSubject),
		check('users_login_method', sql`${t.passwordHash} IS NOT NULL OR ${t.googleSubject} IS NOT NULL`),
		check('users_normalized_email', sql`${t.emailNormalized} = lower(btrim(${t.emailNormalized}))`)
	]
);

export const workspaces = pgTable(
	'workspaces',
	{
		id: id(),
		name: text('name').notNull(),
		createdAt: createdAt()
	},
	(t) => nonEmpty('workspaces', t.name)
);

const workspaceId = () =>
	uuid('workspace_id')
		.notNull()
		.references(() => workspaces.id, restrict);
const userId = () =>
	uuid('user_id')
		.notNull()
		.references(() => users.id, restrict);

export const memberships = pgTable(
	'memberships',
	{
		workspaceId: workspaceId(),
		userId: userId(),
		role: text('role', { enum: ['owner', 'admin'] }).notNull(),
		createdAt: createdAt()
	},
	(t) => [
		primaryKey({ columns: [t.workspaceId, t.userId] }),
		index('memberships_user_idx').on(t.userId, t.workspaceId),
		check('memberships_role', sql`${t.role} IN ('owner','admin')`)
	]
);

const accessFields = () => ({
	tokenHash: text('token_hash').notNull().unique(),
	createdAt: createdAt(),
	expiresAt: instant('expires_at').notNull(),
	revokedAt: instant('revoked_at')
});

export const sessions = pgTable(
	'sessions',
	{
		id: id(),
		userId: userId(),
		...accessFields()
	},
	(t) => [
		...nonEmpty('sessions', t.tokenHash),
		check('sessions_expiry', sql`${t.expiresAt} > ${t.createdAt}`),
		index('sessions_user_idx').on(t.userId),
		index('sessions_expires_idx').on(t.expiresAt)
	]
);

export const themes = pgTable(
	'themes',
	{
		id: id(),
		slug: text('slug').notNull().unique(),
		enabled: boolean('enabled').notNull().default(false)
	},
	(t) => [validSlug('themes_slug', t.slug)]
);

export const themeVersions = pgTable(
	'theme_versions',
	{
		id: id(),
		themeId: uuid('theme_id')
			.notNull()
			.references(() => themes.id, restrict),
		version: text('version').notNull(),
		selectable: boolean('selectable').notNull().default(false)
	},
	(t) => [unique().on(t.themeId, t.version), ...nonEmpty('theme_versions', t.version)]
);

const themeVersionId = () =>
	uuid('theme_version_id')
		.notNull()
		.references(() => themeVersions.id, restrict);

export const invitations = pgTable(
	'invitations',
	{
		id: id(),
		workspaceId: workspaceId(),
		themeVersionId: themeVersionId(),
		slug: text('slug').notNull().unique(),
		title: text('title').notNull(),
		closingText: text('closing_text'),
		editorDetails: jsonb('editor_details').$type<Record<string, unknown>>().notNull().default({}),
		studioDraft: jsonb('studio_draft').$type<Record<string, unknown>>(),
		status: text('status', { enum: ['draft', 'published'] })
			.notNull()
			.default('draft'),
		publishedAt: instant('published_at'),
		deletedAt: instant('deleted_at'),
		rsvpEnabled: boolean('rsvp_enabled').notNull().default(false),
		wishesEnabled: boolean('wishes_enabled').notNull().default(false),
		revision: integer('revision').notNull().default(1),
		createdAt: createdAt(),
		updatedAt: instant('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date())
	},
	(t) => [
		unique().on(t.workspaceId, t.id),
		index('invitations_workspace_status_idx').on(t.workspaceId, t.status),
		index('invitations_theme_idx').on(t.themeVersionId),
		validSlug('invitations_slug', t.slug),
		...nonEmpty('invitations', t.title),
		check('invitations_revision', sql`${t.revision} > 0`),
		check(
			'invitations_publication',
			sql`
   (${t.status} = 'draft' AND ${t.publishedAt} IS NULL) OR
   (${t.status} = 'published' AND ${t.publishedAt} IS NOT NULL AND ${t.deletedAt} IS NULL)
 `
		)
	]
);

const invitationId = () =>
	uuid('invitation_id')
		.notNull()
		.references(() => invitations.id, restrict);

export const previewGrants = pgTable(
	'preview_grants',
	{
		id: id(),
		workspaceId: uuid('workspace_id').notNull(),
		invitationId: uuid('invitation_id').notNull(),
		sessionId: uuid('session_id')
			.notNull()
			.references(() => sessions.id, restrict),
		...accessFields()
	},
	(t) => [
		foreignKey({
			name: 'preview_invitation_fk',
			columns: [t.workspaceId, t.invitationId],
			foreignColumns: [invitations.workspaceId, invitations.id]
		}).onDelete('restrict'),
		...nonEmpty('preview_grants', t.tokenHash),
		check('preview_grants_expiry', sql`${t.expiresAt} > ${t.createdAt}`),
		index('preview_grants_session_idx').on(t.sessionId),
		index('preview_grants_invitation_idx').on(t.workspaceId, t.invitationId),
		index('preview_grants_expires_idx').on(t.expiresAt)
	]
);

export const invitationThemeSettings = pgTable(
	'invitation_theme_settings',
	{
		invitationId: invitationId(),
		themeVersionId: themeVersionId(),
		settings: jsonb('settings').$type<Record<string, unknown>>().notNull()
	},
	(t) => [
		primaryKey({ name: 'theme_settings_pk', columns: [t.invitationId, t.themeVersionId] }),
		index('theme_settings_version_idx').on(t.themeVersionId),
		check('theme_settings_object', sql`jsonb_typeof(${t.settings}) = 'object'`)
	]
);

const orderedContent = () => ({
	id: id(),
	invitationId: invitationId(),
	position: integer('position').notNull()
});

export const invitationPartners = pgTable(
	'invitation_partners',
	{
		...orderedContent(),
		displayName: text('display_name').notNull(),
		fullName: text('full_name'),
		profile: text('profile'),
		familyText: text('family_text')
	},
	(t) => [
		unique().on(t.invitationId, t.id),
		unique().on(t.invitationId, t.position),
		check('partners_position', sql`${t.position} IN (1,2)`),
		...nonEmpty('partners', t.displayName)
	]
);

export const invitationEvents = pgTable(
	'invitation_events',
	{
		id: id(),
		invitationId: invitationId(),
		kind: text('kind', { enum: ['akad', 'resepsi', 'unduh-mantu', 'other'] }).notNull(),
		title: text('title').notNull(),
		startsAt: instant('starts_at').notNull(),
		endsAt: instant('ends_at'),
		timeZone: text('time_zone').notNull().default('Asia/Jakarta'),
		venue: text('venue').notNull(),
		address: text('address').notNull(),
		mapUrl: text('map_url')
	},
	(t) => [
		index('events_invitation_start_idx').on(t.invitationId, t.startsAt),
		check('events_duration', sql`${t.endsAt} > ${t.startsAt}`),
		check('events_kind', sql`${t.kind} IN ('akad','resepsi','unduh-mantu','other')`),
		check('events_map_https', sql`${t.mapUrl} LIKE 'https://%'`),
		...nonEmpty('events', t.title, t.timeZone, t.venue, t.address)
	]
);

export const invitationStories = pgTable(
	'invitation_stories',
	{
		...orderedContent(),
		title: text('title').notNull(),
		body: text('body').notNull(),
		occurredOn: date('occurred_on')
	},
	(t) => [
		unique().on(t.invitationId, t.id),
		unique().on(t.invitationId, t.position),
		check('stories_position', sql`${t.position} >= 0`),
		...nonEmpty('stories', t.title, t.body)
	]
);

export const giftAccounts = pgTable(
	'gift_accounts',
	{
		...orderedContent(),
		type: text('type', { enum: ['bank', 'ewallet', 'address'] }).notNull().default('bank'),
		provider: text('provider').notNull(),
		accountName: text('account_name').notNull(),
		accountNumber: text('account_number').notNull(),
		visible: boolean('visible').notNull().default(false)
	},
	(t) => [
		unique().on(t.invitationId, t.position),
		check('gifts_position', sql`${t.position} >= 0`),
		...nonEmpty('gifts', t.provider, t.accountName, t.accountNumber)
	]
);

export const mediaAssets = pgTable(
	'media_assets',
	{
		originalName: text('original_name'),
		id: id(),
		invitationId: invitationId(),
		objectKey: text('object_key').notNull().unique(),
		mimeType: text('mime_type').notNull(),
		sizeBytes: integer('size_bytes').notNull(),
		width: integer('width'),
		height: integer('height'),
		status: text('status', { enum: ['pending', 'ready', 'rejected'] })
			.notNull()
			.default('pending'),
		createdAt: createdAt()
	},
	(t) => [
		unique().on(t.invitationId, t.id),
		...nonEmpty('assets', t.objectKey, t.mimeType),
		check('assets_status', sql`${t.status} IN ('pending','ready','rejected')`),
		check('assets_size', sql`${t.sizeBytes} > 0 AND ${t.width} > 0 AND ${t.height} > 0`)
	]
);

// Compound keys keep every referenced resource within the same invitation.
export const invitationMedia = pgTable(
	'invitation_media',
	{
		...orderedContent(),
		assetId: uuid('asset_id').notNull(),
		role: text('role', { enum: ['cover', 'profile', 'gallery', 'story', 'audio', 'social'] }).notNull(),
		altText: text('alt_text'),
		partnerId: uuid('partner_id'),
		storyId: uuid('story_id')
	},
	(t) => [
		foreignKey({
			name: 'media_asset_fk',
			columns: [t.invitationId, t.assetId],
			foreignColumns: [mediaAssets.invitationId, mediaAssets.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'media_partner_fk',
			columns: [t.invitationId, t.partnerId],
			foreignColumns: [invitationPartners.invitationId, invitationPartners.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'media_story_fk',
			columns: [t.invitationId, t.storyId],
			foreignColumns: [invitationStories.invitationId, invitationStories.id]
		}).onDelete('restrict'),
		index('media_asset_idx').on(t.invitationId, t.assetId),
		index('media_story_idx').on(t.invitationId, t.storyId),
		unique().on(t.invitationId, t.role, t.position),
		uniqueIndex('media_single_role_idx')
			.on(t.invitationId, t.role)
			.where(sql`${t.role} IN ('cover','audio','social')`),
		uniqueIndex('media_profile_idx')
			.on(t.invitationId, t.partnerId)
			.where(sql`${t.role} = 'profile'`),
		check('media_role', sql`${t.role} IN ('cover','profile','gallery','story','audio','social')`),
		check('media_position', sql`${t.position} >= 0`),
		check('media_profile_target', sql`(${t.role} = 'profile') = (${t.partnerId} IS NOT NULL)`),
		check('media_story_target', sql`(${t.role} = 'story') = (${t.storyId} IS NOT NULL)`)
	]
);

export const guests = pgTable(
	'guests',
	{
		id: id(),
		invitationId: invitationId(),
		displayName: text('display_name').notNull(),
		phone: text('phone'),
		tokenHash: text('token_hash').notNull().unique(),
		revokedAt: instant('revoked_at'),
		deletedAt: instant('deleted_at'),
		maxAttendees: integer('max_attendees').notNull().default(1)
	},
	(t) => [
		unique().on(t.invitationId, t.id),
		check('guests_limit', sql`${t.maxAttendees} > 0`),
		...nonEmpty('guests', t.displayName, t.tokenHash)
	]
);

const attendance = () => ({
	invitationId: invitationId(),
	guestId: uuid('guest_id').notNull(),
	attending: boolean('attending').notNull(),
	attendeeCount: integer('attendee_count').notNull()
});

function attendanceCheck(name: string, attending: AnyPgColumn, count: AnyPgColumn) {
	return check(name, sql`(${attending} AND ${count} > 0) OR (NOT ${attending} AND ${count} = 0)`);
}

export const rsvps = pgTable(
	'rsvps',
	{
		id: id(),
		...attendance(),
		updatedAt: instant('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date())
	},
	(t) => [
		unique().on(t.invitationId, t.guestId),
		foreignKey({
			name: 'rsvps_guest_fk',
			columns: [t.invitationId, t.guestId],
			foreignColumns: [guests.invitationId, guests.id]
		}).onDelete('restrict'),
		attendanceCheck('rsvps_count', t.attending, t.attendeeCount)
	]
);

export const rsvpRequests = pgTable(
	'rsvp_requests',
	{
		...attendance(),
		requestId: uuid('request_id').notNull(),
		acceptedAt: instant('accepted_at').notNull().defaultNow()
	},
	(t) => [
		primaryKey({ columns: [t.invitationId, t.guestId, t.requestId] }),
		foreignKey({
			name: 'rsvp_requests_guest_fk',
			columns: [t.invitationId, t.guestId],
			foreignColumns: [guests.invitationId, guests.id]
		}).onDelete('restrict'),
		attendanceCheck('rsvp_requests_count', t.attending, t.attendeeCount)
	]
);

export const wishes = pgTable(
	'wishes',
	{
		id: id(),
		invitationId: invitationId(),
		guestId: uuid('guest_id'),
		displayName: text('display_name').notNull(),
		body: text('body').notNull(),
		status: text('status', { enum: ['pending', 'approved', 'rejected'] })
			.notNull()
			.default('pending'),
		moderatedBy: uuid('moderated_by').references(() => users.id, restrict),
		moderatedAt: instant('moderated_at'),
		createdAt: createdAt()
	},
	(t) => [
		foreignKey({
			name: 'wishes_guest_fk',
			columns: [t.invitationId, t.guestId],
			foreignColumns: [guests.invitationId, guests.id]
		}).onDelete('restrict'),
		index('wishes_status_idx').on(t.invitationId, t.status, t.createdAt),
		index('wishes_guest_idx').on(t.invitationId, t.guestId),
		index('wishes_moderator_idx').on(t.moderatedBy),
		...nonEmpty('wishes', t.displayName, t.body),
		check('wishes_status', sql`${t.status} IN ('pending','approved','rejected')`)
	]
);
