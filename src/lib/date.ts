export function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** Value for an `<input type="date">` from an ISO date. */
export function toDateInput(iso: string) {
  return iso.slice(0, 10);
}

/** Today in local time, as an `<input type="date">` value. */
export function todayInput() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Day of the month (1-31) of a date. 1 if invalid. */
export function dayOfMonth(date: string) {
  return new Date(date).getUTCDate() || 1;
}

/** Date in English, for the invoice PDF: "Nov 20 2026". */
export function formatDateEn(iso: string) {
  const [day, month, year] = new Date(iso)
    .toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
    .split(' ');
  // en-GB abbreviates September as "Sept"
  return `${month.slice(0, 3)} ${day} ${year}`;
}

/** Like `formatDate`, with the year. */
export function formatFullDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
