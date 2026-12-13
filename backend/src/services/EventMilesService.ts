import type { CalendarEvent, EventWithMiles } from "../models/Event.js";
import type { EventMileage } from "../models/EventMileage.js";
import type { EventBaseAddressRepository } from "../repositories/EventBaseAddressRepository.js";
import type { EventMileageRepository } from "../repositories/EventMileageRepository.js";
import type { EventRepository } from "../repositories/EventRepository.js";
import { baseAddressOptions, effectiveBaseAddress } from "./baseAddressOptions.js";
import { isInYear, yearBounds } from "./calendarYear.js";
import type { DistanceCalculator } from "./DistanceCalculator.js";
import { metersToMiles, roundTripMeters } from "./roundTrip.js";
import type { UserProfileService } from "./UserProfileService.js";

export interface EventsForYear {
  /** The profile's base address, used by events without their own; null when the user has not saved one. */
  baseAddress: string | null;
  /** The base addresses an event can be set to, the profile's first. */
  baseAddresses: string[];
  events: EventWithMiles[];
}

type LocatedEvent = CalendarEvent & { location: string };

export class EventMilesService {
  constructor(
    private readonly events: EventRepository,
    private readonly profiles: UserProfileService,
    private readonly distances: DistanceCalculator,
    private readonly mileages: EventMileageRepository,
    private readonly eventBaseAddresses: EventBaseAddressRepository,
  ) {}

  /**
   * Returns every event in the calendar year, oldest first, with the round-trip driving distance
   * between the event's base address (its own choice, or else the user's saved one) and its location.
   * Distances are calculated once and saved with the event; they are recalculated when the base
   * address or the location changes.
   */
  async getEventsForYear(accessToken: string, year: number): Promise<EventsForYear> {
    const { from, to } = yearBounds(year);
    const [events, { userId, profile }] = await Promise.all([
      this.events.findByDateRange(accessToken, from, to),
      this.profiles.getUserProfile(accessToken),
    ]);
    const inYear = events.filter((event) => isInYear(event.date, year)).sort(byDate);
    const [chosen, used] = await Promise.all([
      this.eventBaseAddresses.findByEventIds(userId, inYear.map((event) => event.id)),
      this.eventBaseAddresses.findUsedAddresses(userId),
    ]);
    const baseOf = (event: CalendarEvent) => effectiveBaseAddress(chosen.get(event.id), profile.baseAddress);
    const meters = await this.mileageByBaseAddress(userId, inYear, baseOf);
    return {
      baseAddress: profile.baseAddress,
      baseAddresses: baseAddressOptions(profile.baseAddress, used),
      events: inYear.map((event) => withDistance(event, baseOf(event), meters.get(event.id) ?? null)),
    };
  }

  /** Round-trip meters per event id, calculated separately for each group of events sharing a base address. */
  private async mileageByBaseAddress(
    userId: string,
    events: CalendarEvent[],
    baseOf: (event: CalendarEvent) => string | null,
  ): Promise<Map<string, number | null>> {
    const groups = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const base = baseOf(event);
      if (base !== null) groups.set(base, [...(groups.get(base) ?? []), event]);
    }
    const results = await Promise.all([...groups].map(([base, group]) => this.mileageFor(userId, base, group)));
    return new Map(results.flatMap((result) => [...result]));
  }

  /** Round-trip meters per event id, from saved mileage or calculated and saved now. */
  private async mileageFor(userId: string, baseAddress: string, events: CalendarEvent[]): Promise<Map<string, number | null>> {
    const located = events.filter(hasLocation);
    const saved = await this.mileages.findByEventIds(userId, located.map((event) => event.id));
    const stale = located.filter((event) => !isCurrent(saved.get(event.id), baseAddress, event.location));
    const calculated = await this.calculate(baseAddress, stale);
    if (calculated.length > 0) await this.mileages.saveAll(userId, calculated);

    const current = located.filter((event) => !stale.includes(event)).map((event) => saved.get(event.id)!);
    return new Map([...current, ...calculated].map((m) => [m.eventId, m.distanceMeters]));
  }

  /**
   * Calculates the events' mileage. When the map services fail as a whole (Nominatim or OSRM error, timeout) nothing is
   * returned, so those events show no mileage now and are calculated again on the next load.
   */
  private async calculate(baseAddress: string, events: LocatedEvent[]): Promise<EventMileage[]> {
    if (events.length === 0) return [];
    let roundTrips: Map<string, number>;
    try {
      roundTrips = await roundTripMeters(this.distances, baseAddress, [...new Set(events.map((e) => e.location))]);
    } catch (error) {
      console.error("Could not calculate event mileage", error);
      return [];
    }
    return events.map((event) => ({
      eventId: event.id,
      baseAddress,
      location: event.location,
      distanceMeters: roundTrips.get(event.location) ?? null,
    }));
  }
}

function hasLocation(event: CalendarEvent): event is LocatedEvent {
  return event.location !== null && event.location.trim() !== "";
}

function isCurrent(saved: EventMileage | undefined, baseAddress: string, location: string): boolean {
  return saved !== undefined && saved.baseAddress === baseAddress && saved.location === location;
}

function withDistance(event: CalendarEvent, baseAddress: string | null, meters: number | null): EventWithMiles {
  return {
    ...event,
    baseAddress,
    distanceMeters: meters,
    miles: meters === null ? null : metersToMiles(meters),
  };
}

function byDate(a: CalendarEvent, b: CalendarEvent): number {
  return a.date.localeCompare(b.date);
}
