import { invitationSchema, type InvitationViewModel } from './invitations';
import { editorDetailsSchema } from './editor-details';
import { localToIso } from './local-time';

// Preview messages are local to the editor and never persist content.
export function applyEditorPreview(base: InvitationViewModel, action: string, fields: Record<string, string>): InvitationViewModel {
  const next = structuredClone(base);
  const f = (key: string) => fields[key] ?? '';
  if (action === 'details') {
    let input: unknown;
    try { input = JSON.parse(f('details')); } catch { return base; }
    const details = editorDetailsSchema.safeParse(input);
    if (!details.success) return base;
    next.editorDetails = details.data;
    if (!details.data.giftEnabled) next.gifts = [];
    if ('countdownLocal' in fields) {
      const [date, time] = f('countdownLocal').split('T');
      next.editorDetails.countdownTarget = localToIso(date ?? '', time ?? '', f('countdownZone')) ?? '';
    }
    if (f('setting') === 'rsvp') next.rsvp.enabled = f('enabled') === 'on';
    if (f('setting') === 'guestbook') next.wishes.enabled = f('enabled') === 'on';
  } else if (action === 'add_partner') {
    const index = Number(f('position')) - 1;
    if (index !== 0 && index !== 1) return base;
    const person = next.couple[index];
    person.displayName = f('displayName');
    person.fullName = f('fullName') || undefined;
    person.profile = f('profile') || undefined;
    person.familyText = f('familyText') || undefined;
  } else if (action === 'edit') {
    next.title = f('title');
    next.closingText = f('closingText') || undefined;
  } else if (action === 'add_event') {
    const zone = f('timeZone');
    const start = localToIso(f('date'), f('startTime'), zone);
    const end = f('endTime') ? localToIso(f('date'), f('endTime'), zone) : undefined;
    if (!start || end === null) return base;
    const index = Number(f('previewIndex'));
    const event = {
      kind: f('kind') as 'akad' | 'resepsi' | 'unduh-mantu' | 'other', title: f('title'), startsAt: start,
      endsAt: end, timeZone: zone, venue: f('venue'), address: f('address'), mapUrl: f('mapUrl') || undefined
    };
    if (index >= 0 && index < next.events.length) next.events[index] = event;
    else if (next.events.length === 1 && next.events[0]?.title === 'Contoh acara' &&
      next.events[0]?.startsAt === '2030-01-01T02:00:00.000Z') next.events = [event];
    else next.events.push(event);
  } else if (action === 'add_story') {
    const index = Number(f('previewIndex'));
    const story = { title: f('title'), body: f('body'), occurredOn: f('occurredOn') || undefined };
    if (index >= 0 && index < next.stories.length) next.stories[index] = { ...next.stories[index], ...story };
    else next.stories.push(story);
  } else if (action === 'add_gift') {
    const gift = {
      type: f('type') as 'bank' | 'ewallet' | 'address', provider: f('provider'),
      accountNumber: f('accountNumber'), accountName: f('accountName')
    };
    const index = Number(f('previewIndex'));
    if (index >= 0 && index < next.gifts.length) {
      if (f('visible') === 'on') next.gifts[index] = gift; else next.gifts.splice(index, 1);
    } else if (f('visible') === 'on') next.gifts.push(gift);
  } else {
    return base;
  }
  const parsed = invitationSchema.safeParse(next);
  return parsed.success ? parsed.data : base;
}
