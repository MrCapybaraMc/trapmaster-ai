// The trap picker opens on 1 January 2027 at 00:00 Polish time.
export const PICKER_OPENS = Date.parse("2027-01-01T00:00:00+01:00");
export const PICKER_NOTICE = "Ta funkcja będzie dostępna od 1 stycznia 2027, godz. 00:00.";

export function pickerClock() {
  const now = Date.now();
  return { now, closed: now < PICKER_OPENS };
}
