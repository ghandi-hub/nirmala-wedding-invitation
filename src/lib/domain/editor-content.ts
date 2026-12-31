// Section payloads follow the reference's InvitationContent field names.
// Media uses local asset IDs and MinIO instead of the reference's storage provider.
export function makeEditorContent(action: string, form: FormData, section: string): unknown | null {
  const s = (key: string) => String(form.get(key) ?? '');
  if (action === 'upload' && s('role') === 'gallery') {
    return { gallery: [{ sortOrder: Number(s('position')), caption: s('altText') || null }] };
  }
  if (action === 'add_partner') {
    const partner = { name: s('displayName'), fullName: s('fullName'), childOf: s('familyText'), profile: s('profile') };
    return { couple: { [s('position') === '2' ? 'partner2' : 'partner1']: partner } };
  }
  if (action === 'add_event') {
    const type = ({ akad: 'ceremony', resepsi: 'reception', 'unduh-mantu': 'unduh-mantu', other: 'other' } as Record<string, string>)[s('kind')] ?? 'other';
    return { events: [{ type, title: s('title'), date: s('date'), startTime: s('startTime'),
      endTime: s('endTime'), venue: s('venue'), address: s('address'), mapsUrl: s('mapUrl'), timeZone: s('timeZone') }] };
  }
  if (action === 'add_story') return { story: { title: s('title'), body: s('body'), occurredOn: s('occurredOn') } };
  if (action === 'add_gift') return { gift: { items: [{ type: s('type'), label: s('provider'),
    accountNumber: s('accountNumber'), accountName: s('accountName') }] }, visible: form.has('visible') };
  if (action !== 'details') return null;
  let details;
  try { details = JSON.parse(s('details')); } catch { return null; }
  if (section === 'sec-hero') return { hero: { headline: details.headline, subheadline: details.subheadline, dateBadge: details.dateBadge } };
  if (section === 'sec-opening') return { opening: { greeting: details.greeting, quote: details.quote, quoteSource: details.quoteSource } };
  if (section === 'sec-countdown') return { countdown: { targetDate: s('countdownLocal'), timeZone: s('countdownZone') } };
  if (section === 'sec-rsvp') return { rsvp: { enabled: form.has('enabled'), deadline: details.rsvpDeadline, allowGuestCount: details.allowGuestCount } };
  if (section === 'sec-guestbook') return { guestbook: { enabled: form.has('enabled') } };
  if (section === 'sec-hadiah') return { gift: { enabled: details.giftEnabled } };
  return null;
}

// Decode the section payload into the existing validated server actions.
// IDs, revision and upload metadata remain separate from editable content.
export function applyEditorContent(form: FormData, action: string): boolean {
  if (!form.has('content')) return true;
  let content;
  try { content = JSON.parse(String(form.get('content'))); } catch { return false; }
  if (!content || typeof content !== 'object') return false;
  const allowed: Record<string, string[]> = {
    add_partner: ['couple'], add_event: ['events'], add_story: ['story'], add_gift: ['gift'],
    details: ['hero', 'opening', 'countdown', 'rsvp', 'guestbook', 'gift'], upload: ['gallery']
  };
  if (!allowed[action]?.some(key => Object.hasOwn(content, key))) return false;
  const set = (key: string, value: unknown) => {
    if (typeof value !== 'string' || value.length > 20000) throw Error();
    form.set(key, value);
  };
  try {
    if (action === 'upload' && content.gallery) {
      const photo = content.gallery[0];
      if (!Number.isInteger(photo.sortOrder) || photo.sortOrder < 0 || photo.sortOrder > 999) return false;
      form.set('position', String(photo.sortOrder));
      set('altText', photo.caption ?? '');
    } else if (content.couple) {
      const position = form.get('position') === '2' ? '2' : '1';
      const p = content.couple[position === '2' ? 'partner2' : 'partner1'];
      set('displayName', p.name); set('fullName', p.fullName); set('familyText', p.childOf); set('profile', p.profile);
    } else if (content.events) {
      const e = content.events[0];
      const kind = ({ ceremony: 'akad', reception: 'resepsi', 'unduh-mantu': 'unduh-mantu', other: 'other' } as Record<string, string>)[e.type];
      if (!kind) return false;
      form.set('kind', kind);
      for (const k of ['title', 'date', 'startTime', 'endTime', 'venue', 'address', 'timeZone']) set(k, e[k]);
      set('mapUrl', e.mapsUrl);
    } else if (content.story) {
      for (const k of ['title', 'body', 'occurredOn']) set(k, content.story[k]);
    } else if (content.hero || content.opening || content.countdown || content.rsvp || content.guestbook || content.gift?.enabled !== undefined) {
      const details = JSON.parse(String(form.get('details') ?? '{}'));
      if (content.hero) for (const k of ['headline', 'subheadline', 'dateBadge']) details[k] = content.hero[k];
      if (content.opening) for (const k of ['greeting', 'quote', 'quoteSource']) details[k] = content.opening[k];
      if (content.countdown) { set('countdownLocal', content.countdown.targetDate); set('countdownZone', content.countdown.timeZone); }
      if (content.rsvp) { details.rsvpDeadline = content.rsvp.deadline; details.allowGuestCount = content.rsvp.allowGuestCount; }
      if (content.rsvp || content.guestbook) {
        form.set('setting', content.rsvp ? 'rsvp' : 'guestbook');
        if ((content.rsvp ?? content.guestbook).enabled === true) form.set('enabled', 'on'); else form.delete('enabled');
      }
      if (content.gift) details.giftEnabled = content.gift.enabled;
      form.set('details', JSON.stringify(details));
    } else if (content.gift?.items) {
      const g = content.gift.items[0];
      set('type', g.type); set('provider', g.label); set('accountNumber', g.accountNumber); set('accountName', g.accountName);
      if (content.visible === true) form.set('visible', 'on'); else form.delete('visible');
    } else return false;
    return true;
  } catch { return false; }
}
