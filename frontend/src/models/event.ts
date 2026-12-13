/** An event with the round-trip driving distance between the user's base address and its location. */
export interface EventWithMiles {
  id: string;
  name: string;
  /** Local date of the event, YYYY-MM-DD. */
  date: string;
  /** Start of the event as an ISO 8601 UTC timestamp; null for all-day events. */
  start: string | null;
  location: string | null;
  /** The base address the event is measured from (its own, or else the user's saved one); null when neither is set. */
  baseAddress: string | null;
  /**
   * Round-trip driving meters (base address to location and back). Null without a base address,
   * or when the event has no location OpenStreetMap can find or route to.
   */
  distanceMeters: number | null;
  /** `distanceMeters` in miles; null when unknown. */
  miles: number | null;
}

/** A calendar year's events and the base address their miles were measured from. */
export interface YearEvents {
  /** The saved base address events use unless one is chosen for them; null when the user has not saved one. */
  baseAddress: string | null;
  /** The base addresses an event can be set to, the saved one first. */
  baseAddresses: string[];
  events: EventWithMiles[];
}
