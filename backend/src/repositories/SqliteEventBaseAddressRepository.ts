import type { DatabaseSync } from "node:sqlite";
import type { EventBaseAddressRepository } from "./EventBaseAddressRepository.js";

/** Stores per-event base addresses in the SQLite `event_base_addresses` table created by the migrations. */
export class SqliteEventBaseAddressRepository implements EventBaseAddressRepository {
  constructor(private readonly db: DatabaseSync) {}

  async findByEventIds(userId: string, eventIds: string[]): Promise<Map<string, string>> {
    const found = new Map<string, string>();
    if (eventIds.length === 0) return found;
    const rows = this.db
      .prepare(
        `SELECT event_id, base_address FROM event_base_addresses
         WHERE google_user_id = ? AND event_id IN (SELECT value FROM json_each(?))`,
      )
      .all(userId, JSON.stringify(eventIds));
    for (const row of rows) found.set(String(row.event_id), String(row.base_address));
    return found;
  }

  async save(userId: string, eventId: string, baseAddress: string | null): Promise<void> {
    if (baseAddress === null) {
      this.db.prepare("DELETE FROM event_base_addresses WHERE google_user_id = ? AND event_id = ?").run(userId, eventId);
      return;
    }
    this.db
      .prepare(
        `INSERT INTO event_base_addresses (google_user_id, event_id, base_address) VALUES (?, ?, ?)
         ON CONFLICT (google_user_id, event_id) DO UPDATE
         SET base_address = excluded.base_address, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
      )
      .run(userId, eventId, baseAddress);
  }

  async findUsedAddresses(userId: string): Promise<string[]> {
    const rows = this.db
      .prepare(
        `SELECT base_address FROM event_base_addresses WHERE google_user_id = ?
         UNION
         SELECT base_address FROM event_mileage WHERE google_user_id = ?
         ORDER BY base_address`,
      )
      .all(userId, userId);
    return rows.map((row) => String(row.base_address));
  }
}
