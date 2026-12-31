import { z } from 'zod';

export const editorDetailsSchema = z.object({
  headline: z.string().trim().max(160).default(''),
  subheadline: z.string().trim().max(500).default(''),
  dateBadge: z.string().trim().max(80).default(''),
  greeting: z.string().trim().max(160).default(''),
  quote: z.string().trim().max(2000).default(''),
  quoteSource: z.string().trim().max(160).default(''),
  countdownTarget: z.string().datetime({ offset: true }).or(z.literal('')).default(''),
  rsvpDeadline: z.string().date().or(z.literal('')).default(''),
  allowGuestCount: z.boolean().default(true),
  giftEnabled: z.boolean().default(true)
});
export type EditorDetails = z.infer<typeof editorDetailsSchema>;

// The editor's deadline is an inclusive calendar date in Jakarta.
export function isRsvpClosed(deadline: string, now = new Date()): boolean {
  if (!deadline) return false;
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => today.find(p => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}` > deadline;
}
