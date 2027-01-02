// Nothing is locked today. This is the agreed rule for later: nutrition details come free after logging food on 14 days.
// Days never have to be in a row, and a missed day takes nothing away. Only days from joining onwards count, and only if they were logged that day or the day after (the server marks those "live"), so filling in two weeks at once doesn't.
export const DETAIL_DAYS = 14;
export function loggedDays(joined, food, today) { if (!/^\d{4}-\d\d-\d\d$/.test(joined || '')) return 0; return Object.entries(food || {}).filter(([d, f]) => d >= joined && d <= today && f?.live && (f.entries?.length || f.base?.src === 'Typed in')).length; }
export const detailsEarned = (joined, food, today) => loggedDays(joined, food, today) >= DETAIL_DAYS;
