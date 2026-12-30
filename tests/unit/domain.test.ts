import { describe, expect, it } from 'vitest';
import { countdown, eventSchema } from '../../src/lib/domain/events';
import { guestDisplayName } from '../../src/lib/domain/guests';
import { invitationSchema } from '../../src/lib/domain/invitations';

describe('guest personalization', () => {
	it('decodes the display name once and preserves punctuation', () => {
		expect(guestDisplayName(new URLSearchParams('?to=Fira+%26+Tama'))).toBe('Fira & Tama');
	});

	it.each(['', 'to=+', 'to=%E0%A4%A', 'to=%00', 'to=<script>alert(1)</script>', 'to=' + 'a'.repeat(81)])(
		'falls back for empty, malformed, or unsafe input %s',
		(query) => {
			expect(guestDisplayName(new URLSearchParams(query))).toBe('Bapak/Ibu/Saudara/i');
		}
	);
});

const event = {
	kind: 'akad',
	title: 'Akad',
	startsAt: '2030-05-01T09:00:00+07:00',
	venue: 'Gedung Contoh',
	address: 'Jalan Contoh'
};

describe('invitation domain', () => {
	it('requires explicit offsets and valid zones, HTTPS links and event order', () => {
		expect(eventSchema.parse(event).timeZone).toBe('Asia/Jakarta');
		for (const change of [
			{ timeZone: 'Asia/Unknown' },
			{ startsAt: '2030-05-01T09:00:00' },
			{ endsAt: '2030-05-01T01:00:00Z' },
			{ mapUrl: 'javascript:alert(1)' }
		]) {
			expect(eventSchema.safeParse({ ...event, ...change }).success).toBe(false);
		}
	});

	it('computes countdown from absolute instants and clamps elapsed events', () => {
		expect(countdown(event.startsAt, Date.parse('2030-04-29T23:58:59Z'))).toEqual({
			days: 1, hours: 2, minutes: 1, seconds: 1
		});
		expect(countdown(event.startsAt, Date.parse('2030-05-01T02:00:01Z'))).toEqual({
			days: 0, hours: 0, minutes: 0, seconds: 0
		});
	});

	it('allows missing optional sections and rejects private fields, bad slugs and incomplete data', () => {
		const data = {
			slug: 'fira-tama',
			title: 'Fira & Tama',
			couple: [{ displayName: 'Fira' }, { displayName: 'Tama' }],
			guestDisplayName: 'Tamu',
			events: [event],
			gallery: [],
			gifts: [],
			stories: [],
			rsvp: { enabled: false },
			wishes: { enabled: false, approved: [] }
		};
		expect(invitationSchema.safeParse(data).success).toBe(true);
		for (const change of [
			{ slug: 'bad--slug' }, { couple: [] }, { events: [] },
			{ guestToken: 'private' }, { rsvp: { enabled: true, token: 'private' } }
		]) {
			expect(invitationSchema.safeParse({ ...data, ...change }).success).toBe(false);
		}
	});
});
