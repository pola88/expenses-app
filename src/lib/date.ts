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

/** Valor para un `<input type="date">` a partir de una fecha ISO. */
export function toDateInput(iso: string) {
  return iso.slice(0, 10);
}

/** Hoy en hora local, como valor de `<input type="date">`. */
export function todayInput() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Día del mes (1-31) de una fecha. Si no es válida, 1. */
export function dayOfMonth(date: string) {
  return new Date(date).getUTCDate() || 1;
}
