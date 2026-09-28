/**
 * List of cities for the city selector.
 * Nagpur first (project's primary market), then other Maharashtra and major cities.
 */
export const CITIES = [
  'Nagpur',
  'Pune',
  'Mumbai',
  'Nashik',
  'Chhatrapati Sambhajinagar',
  'Amravati',
  'Wardha',
  'Chandrapur',
  'Bhandara',
  'Gondia',
  'Akola',
  'Kolhapur',
  'Solapur',
  'Hyderabad',
  'Bengaluru',
  'Delhi NCR',
  'Other',
] as const;

export type City = (typeof CITIES)[number];
