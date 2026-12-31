import { z } from 'zod';
import { editorDetailsSchema } from './editor-details';
import { eventSchema } from './events';
import { guestNameSchema } from './guests';

export const slugSchema = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const text = (limit: number) => z.string().trim().min(1).max(limit);
const mediaPath = z.string().regex(/^\/media\/[a-z0-9-]{1,80}$/);
const photo = z.strictObject({
	src: z.union([mediaPath, z.string().regex(/^\/themes\/[a-z0-9-]+\/photo-[1-9][0-9]?\.jpg$/)]),
	alt: text(240),
	width: z.int().positive(),
	height: z.int().positive()
});
const partner = z.strictObject({
	displayName: text(80),
	fullName: text(160).optional(),
	profile: text(2000).optional(),
	familyText: text(500).optional(),
	photo: photo.optional()
});

// Construct this projection server-side from published content or an authorized preview.
// Strict objects reject accidental inclusion of internal IDs, raw guest tokens and credentials.
export const invitationSchema = z.strictObject({
	editorDetails: editorDetailsSchema.optional(),
	slug: slugSchema,
	title: text(160),
	couple: z.tuple([partner, partner]),
	cover: photo.optional(),
	events: z.array(eventSchema).min(1),
	gallery: z.array(photo),
	stories: z.array(
		z.strictObject({
			title: text(240),
			body: text(10000),
			occurredOn: z.iso.date().optional(),
			photo: photo.optional()
		})
	),
	gifts: z.array(
		z.strictObject({ type: z.enum(['bank', 'ewallet', 'address']).optional(), provider: text(120), accountName: text(160), accountNumber: text(500) })
	),
	guestDisplayName: guestNameSchema,
	rsvp: z.strictObject({
		enabled: z.boolean(),
		maxAttendees: z.int().positive().optional(),
		formBinding: z.string().length(43).optional()
	}),
	wishes: z.strictObject({
		enabled: z.boolean(),
		approved: z.array(z.strictObject({ displayName: guestNameSchema, body: text(2000) }))
	}),
	closingText: text(2000).optional(),
	audio: mediaPath.optional()
});

export type InvitationViewModel = z.output<typeof invitationSchema>;
