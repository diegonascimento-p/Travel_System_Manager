import type { EventWithMiles } from "../models/event";

/** The events with the base address of the one event changed; every other event is returned unchanged. */
export function withEventBaseAddress(events: EventWithMiles[], eventId: string, baseAddress: string): EventWithMiles[] {
  return events.map((event) => (event.id === eventId ? { ...event, baseAddress } : event));
}

/** The options of an event's base address dropdown: the available addresses, plus its own if it is not among them. */
export function baseAddressChoices(available: string[], current: string | null): string[] {
  return current === null || available.includes(current) ? available : [current, ...available];
}
