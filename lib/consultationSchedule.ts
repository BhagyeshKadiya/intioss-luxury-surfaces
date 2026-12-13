/**
 * Consultation scheduling constants & validation helpers shared between
 * ConsultationSection.tsx (client) and app/api/consult/route.ts (server).
 *
 * NOTE: CLOSED_HOLIDAYS contains standard Indian national & major holidays
 * for 2026–2027 as editable placeholders. Confirm exact regional closures
 * for the Mumbai, Silvassa, and Kishangarh locations and adjust as needed.
 */

export const CONSULT_TIME_SLOTS: string[] = [
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
  "3:30 PM",
  "4:00 PM",
  "4:30 PM",
  "5:00 PM",
  "5:30 PM",
  "6:00 PM",
  "6:30 PM",
];

// Editable placeholders for Mumbai / Silvassa / Kishangarh store holiday calendar (YYYY-MM-DD)
export const CLOSED_HOLIDAYS: Record<string, string> = {
  // 2026
  "2026-01-01": "New Year's Day",
  "2026-01-14": "Makar Sankranti",
  "2026-01-26": "Republic Day",
  "2026-03-04": "Holi",
  "2026-05-01": "Maharashtra Day",
  "2026-08-15": "Independence Day",
  "2026-08-28": "Raksha Bandhan",
  "2026-09-14": "Ganesh Chaturthi",
  "2026-10-02": "Gandhi Jayanti",
  "2026-10-20": "Dussehra",
  "2026-11-08": "Diwali",
  "2026-11-09": "Diwali (Balipratipada)",
  "2026-12-25": "Christmas Day",
  // 2027
  "2027-01-01": "New Year's Day",
  "2027-01-14": "Makar Sankranti",
  "2027-01-26": "Republic Day",
  "2027-03-22": "Holi",
  "2027-05-01": "Maharashtra Day",
  "2027-08-15": "Independence Day",
  "2027-09-04": "Ganesh Chaturthi",
  "2027-10-02": "Gandhi Jayanti",
  "2027-10-10": "Dussehra",
  "2027-10-29": "Diwali",
  "2027-12-25": "Christmas Day",
};

/**
 * Validates a YYYY-MM-DD date string using local calendar date construction
 * to avoid UTC off-by-one weekday bugs.
 * Returns a user-facing error message if unavailable, or null if valid.
 */
export function getDateUnavailableReason(dateStr: string): string | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    return "Please enter a valid date.";
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const localDate = new Date(year, month - 1, day);

  if (
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return "Please enter a valid date.";
  }

  if (localDate.getDay() === 0) {
    return "We are closed on Sundays. Please choose another date.";
  }

  const holidayName = CLOSED_HOLIDAYS[dateStr.trim()];
  if (holidayName) {
    return `We are closed on ${holidayName}. Please choose another date.`;
  }

  return null;
}
