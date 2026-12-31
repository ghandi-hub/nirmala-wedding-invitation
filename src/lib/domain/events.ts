import { z } from 'zod';

// Requiring an explicit offset keeps server and browser in sync across time zones.
const instant = z.iso.datetime({ offset: true }).refine((value) => Number.isFinite(Date.parse(value)));
const timeZone = z.string().max(80).refine((zone) => {
	if (!/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(zone)) return false;
	try {
		new Intl.DateTimeFormat('id-ID', { timeZone: zone });
		return true;
	} catch {
		return false;
	}
});

const externalLink = z.url({ protocol: /^https$/ }).max(2048);

export const eventSchema = z
	.strictObject({
		kind: z.enum(['akad', 'resepsi', 'unduh-mantu', 'other']),
		title: z.string().trim().min(1).max(160),
		startsAt: instant,
		endsAt: instant.optional(),
		timeZone: timeZone.default('Asia/Jakarta'),
		venue: z.string().trim().min(1).max(240),
		address: z.string().trim().min(1).max(1000),
		mapUrl: externalLink.optional(),
		calendarUrl: z.union([externalLink, z.string().regex(/^\/calendar\/[a-z0-9-]+\.ics$/)]).optional()
	})
	.refine((event) => !event.endsAt || Date.parse(event.startsAt) < Date.parse(event.endsAt), {
		path: ['endsAt'],
		message: 'Waktu selesai harus setelah waktu mulai.'
	});

export function countdown(startsAt: string, nowMs: number) {
	const target = Date.parse(instant.parse(startsAt));
	const total = Math.max(0, Math.ceil((target - z.number().parse(nowMs)) / 1000));
	return {
		days: Math.floor(total / 86400),
		hours: Math.floor(total / 3600) % 24,
		minutes: Math.floor(total / 60) % 60,
		seconds: total % 60
	};
}
