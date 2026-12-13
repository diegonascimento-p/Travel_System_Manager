/** The base addresses chosen per calendar event, overriding the profile's base address. */
export interface EventBaseAddressRepository {
  /** The base address chosen for each of the user's events among `eventIds`, keyed by event id. */
  findByEventIds(userId: string, eventIds: string[]): Promise<Map<string, string>>;
  /** Sets the event's base address; null removes it so the event uses the profile's base address again. */
  save(userId: string, eventId: string, baseAddress: string | null): Promise<void>;
  /** Every distinct base address the user's events were chosen with or measured from, alphabetically. */
  findUsedAddresses(userId: string): Promise<string[]>;
}
