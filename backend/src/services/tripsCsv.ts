import type { Trip } from "../models/Trip.js";
import { roundDistance } from "./tripRules.js";

export type DistanceUnit = "miles" | "kilometers";

const KM_PER_MILE = 1.609344;

/** The unit named by a request (miles when omitted), or null when it is not a known unit. */
export function parseDistanceUnit(value: unknown): DistanceUnit | null {
  if (value === undefined || value === "") return "miles";
  return value === "miles" || value === "kilometers" ? value : null;
}

/** A CSV (CRLF line ends) with a header row and one row per trip; distances are converted from miles. */
export function buildTripsCsv(trips: Trip[], unit: DistanceUnit): string {
  const distanceHeader = unit === "miles" ? "Distance (mi)" : "Distance (km)";
  const rows = trips.map((trip) => [
    trip.date,
    trip.origin,
    trip.destination,
    String(roundDistance(unit === "miles" ? trip.distance : trip.distance * KM_PER_MILE)),
    trip.purpose,
  ]);
  const header = ["Date", "Start location", "End location", distanceHeader, "Purpose"];
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** Quotes a cell when needed, and defuses spreadsheet formulas by prefixing a quote to text starting `= + - @`. */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
