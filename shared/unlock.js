// Nothing is locked today. This is the agreed rule for later: nutrition details come free after logging food on 14 days.
// Days never have to be in a row, and a missed day takes nothing away. Only days from joining onwards count, so old days filled in (or a diary brought over) don't.
export const DETAIL_DAYS = 14;
export function loggedDays(joined, food, today) { if (!/^\d{4}-\d\d-\d\d$/.test(joined || '')) return 0; return Object.entries(food || {}).filter(([d, f]) => d >= joined && d <= today && (f?.entries?.length || f?.base?.src === 'Typed in')).length; }
export const detailsEarned = (joined, food, today) => loggedDays(joined, food, today) >= DETAIL_DAYS;
