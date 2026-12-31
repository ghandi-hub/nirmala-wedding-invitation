// Convert a wall-clock value in an IANA time zone without using the server's local zone.
function parts(date: Date, zone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date);
}
export function localParts(iso: string, zone: string) {
  const values = parts(new Date(iso), zone);
  const p = (key: Intl.DateTimeFormatPartTypes) => values.find(v => v.type === key)!.value;
  return { date: `${p('year')}-${p('month')}-${p('day')}`, time: `${p('hour')}:${p('minute')}` };
}
export function localToIso(date: string, time: string, zone: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const target = Date.parse(date + 'T' + time + ':00Z');
  if (!Number.isFinite(target)) return null;
  try {
    let guess = target;
    for (let i = 0; i < 3; i++) {
      const local = localParts(new Date(guess).toISOString(), zone);
      const represented = Date.parse(local.date + 'T' + local.time + ':00Z');
      guess += target - represented;
    }
    const iso = new Date(guess).toISOString();
    const actual = localParts(iso, zone);
    return actual.date === date && actual.time === time ? iso : null;
  } catch { return null; }
}
