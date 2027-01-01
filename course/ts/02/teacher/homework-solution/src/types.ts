export type City = { name: string; region: string };

export interface Trip {
  readonly id: number;
  from: City;
  to: City;
  price: number;
  stop?: string;
}

export interface NightTrip extends Trip {
  beds: number;
}

// БОНУС
export interface Ticket {
  passenger: string;
  trip: Trip;
  count: number;
}
