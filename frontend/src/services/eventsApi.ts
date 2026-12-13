import type { YearEvents } from "../models/event";

/** Loads the user's events in a calendar year with the miles from each event's base address to it. */
export async function fetchEventsForYear(year: number, accessToken: string): Promise<YearEvents> {
  const params = new URLSearchParams({ year: String(year) });
  const response = await fetch(`/api/events?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(`Could not load events (status ${response.status})`);
  }
  const { baseAddress, baseAddresses, events } = (await response.json()) as YearEvents;
  return { baseAddress, baseAddresses, events };
}

/** Sets the base address of one event; the other events keep theirs. */
export async function saveEventBaseAddress(eventId: string, baseAddress: string, accessToken: string): Promise<void> {
  const response = await fetch(`/api/events/${encodeURIComponent(eventId)}/base-address`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ baseAddress }),
  });
  if (!response.ok) {
    throw new Error(`Could not save the base address (status ${response.status})`);
  }
}
