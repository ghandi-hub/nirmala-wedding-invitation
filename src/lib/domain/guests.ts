import { z } from 'zod';

// Query text is cosmetic only. Never derive identity or access rights from this value.
export const guestNameSchema = z
	.string()
	.trim()
	.min(1)
	.max(80)
	.regex(/^[^\p{Cc}\u202a-\u202e\u2066-\u2069<>\ufffd]+$/u);

export function guestDisplayName(query: URLSearchParams): string {
	const result = guestNameSchema.safeParse(query.get('to'));
	return result.success ? result.data : 'Bapak/Ibu/Saudara/i';
}
