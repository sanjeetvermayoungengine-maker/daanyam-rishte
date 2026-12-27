/**
 * Periods in 2026 when weddings are traditionally avoided. The engine scores each
 * day by tithi, nakshatra and weekday only, so it still returns dates inside them.
 * Both ends are included. Devuthani Ekadashi, which ends Chaturmas, is 21 November,
 * as on daanyam.in/muhurat/vivah.
 */
const AVOIDED_2026 = [
  ["2026-01-01", "2026-01-14"], // Kharmas
  ["2026-05-17", "2026-06-15"], // Adhik maas (Adhik Jyeshtha)
  ["2026-07-01", "2026-11-20"], // Chaturmas
  ["2026-12-16", "2026-12-31"], // Kharmas
];

export const isAvoidedForWeddings = (isoDate: string) =>
  AVOIDED_2026.some(([start, end]) => isoDate >= start && isoDate <= end);
