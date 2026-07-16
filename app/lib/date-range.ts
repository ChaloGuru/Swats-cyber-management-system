// Business timezone is Africa/Nairobi (UTC+3, no DST). Report date-range
// pickers send plain "YYYY-MM-DD" strings meant as business calendar days;
// `new Date("YYYY-MM-DD")` parses those as UTC midnight, which silently
// excludes an entire day's transactions once compared against real UTC
// timestamps with an `lte` upper bound (the "to" day never actually starts).
// These helpers anchor both ends of the range to Nairobi local time instead.
const BUSINESS_TZ_OFFSET = "+03:00";

export function startOfBusinessDay(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00${BUSINESS_TZ_OFFSET}`);
}

export function endOfBusinessDay(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999${BUSINESS_TZ_OFFSET}`);
}

// Client-side "today" as YYYY-MM-DD, avoiding toISOString()'s UTC
// conversion (which can roll back to the previous calendar day for browsers
// local to Nairobi between 00:00 and 02:59). Relies on the browser's local
// clock, so only correct when the user's device timezone is Nairobi.
export function todayBusinessDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Server-side equivalent: computes "today" in Nairobi time from the
// server's clock (which may run in any timezone, e.g. UTC on Vercel) via a
// fixed +3h offset rather than trusting the server's local timezone.
export function todayBusinessDateStringServer(): string {
  const nairobiNow = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const year = nairobiNow.getUTCFullYear();
  const month = String(nairobiNow.getUTCMonth() + 1).padStart(2, "0");
  const day = String(nairobiNow.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
