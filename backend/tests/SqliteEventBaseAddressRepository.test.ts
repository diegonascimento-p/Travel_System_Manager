import { describe, expect, it } from "vitest";
import { SqliteEventBaseAddressRepository } from "../src/repositories/SqliteEventBaseAddressRepository.js";
import { SqliteEventMileageRepository } from "../src/repositories/SqliteEventMileageRepository.js";
import { migratedDatabase } from "./tripDatabase.js";

describe("SqliteEventBaseAddressRepository", () => {
  it("saves, replaces and clears each event's base address per user", async () => {
    const repository = new SqliteEventBaseAddressRepository(migratedDatabase());
    await repository.save("alice", "a", "Home");
    await repository.save("alice", "b", "Office");
    await repository.save("bob", "a", "Elm St");
    await repository.save("alice", "a", "Office");
    await repository.save("alice", "b", null);

    expect([...(await repository.findByEventIds("alice", ["a", "b", "missing"]))]).toEqual([["a", "Office"]]);
    expect([...(await repository.findByEventIds("bob", ["a"]))]).toEqual([["a", "Elm St"]]);
  });

  it("lists every distinct address the user's events were set to or measured from", async () => {
    const db = migratedDatabase();
    const repository = new SqliteEventBaseAddressRepository(db);
    await new SqliteEventMileageRepository(db).saveAll("alice", [
      { eventId: "x", baseAddress: "Old Home", location: "Acme", distanceMeters: 1 },
      { eventId: "y", baseAddress: "Home", location: "Acme", distanceMeters: 1 },
    ]);
    await repository.save("alice", "a", "Home");
    await repository.save("bob", "a", "Elm St");

    await expect(repository.findUsedAddresses("alice")).resolves.toEqual(["Home", "Old Home"]);
  });
});
