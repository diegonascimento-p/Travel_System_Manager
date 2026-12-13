import type { EventBaseAddressRepository } from "../repositories/EventBaseAddressRepository.js";
import { baseAddressOptions, effectiveBaseAddress } from "./baseAddressOptions.js";
import type { UserProfileService } from "./UserProfileService.js";

/** The event's base address was rejected; `fields` holds the message per invalid field. */
export class EventBaseAddressValidationError extends Error {
  constructor(readonly fields: Record<string, string>) {
    super("The base address is invalid");
  }
}

export interface EventBaseAddress {
  eventId: string;
  /** The base address the event is now measured from (its own, or the profile's when cleared). */
  baseAddress: string | null;
}

/** Sets the base address of a single calendar event, leaving every other event unchanged. */
export class EventBaseAddressService {
  constructor(
    private readonly profiles: UserProfileService,
    private readonly eventBaseAddresses: EventBaseAddressRepository,
  ) {}

  /**
   * Saves the event's base address, which must be one of the user's available base addresses.
   * Null clears it, so the event uses the profile's base address again.
   */
  async setForEvent(accessToken: string, eventId: string, input: unknown): Promise<EventBaseAddress> {
    const requested = parseEventBaseAddress(input);
    const { userId, profile } = await this.profiles.getUserProfile(accessToken);
    if (requested !== null) {
      const options = baseAddressOptions(profile.baseAddress, await this.eventBaseAddresses.findUsedAddresses(userId));
      if (!options.includes(requested)) {
        throw new EventBaseAddressValidationError({ baseAddress: "Choose one of your base addresses." });
      }
    }
    await this.eventBaseAddresses.save(userId, eventId, requested);
    return { eventId, baseAddress: effectiveBaseAddress(requested ?? undefined, profile.baseAddress) };
  }
}

/** The base address from the request body: a non-empty string, or null to clear it. */
export function parseEventBaseAddress(input: unknown): string | null {
  const value = (input as { baseAddress?: unknown } | null)?.baseAddress;
  if (value === null) return null;
  if (typeof value !== "string" || value.trim() === "") {
    throw new EventBaseAddressValidationError({ baseAddress: "Base address is required." });
  }
  return value.trim();
}
