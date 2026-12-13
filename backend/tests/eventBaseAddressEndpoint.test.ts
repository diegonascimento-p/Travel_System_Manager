import request from "supertest";
import { describe, expect, it } from "vitest";
import { FakeDistanceCalculator, FakeGeocoder, InMemoryEventRepository, symmetric } from "./fakes.js";
import { testApp } from "./testApp.js";

const auth = ["Authorization", "Bearer token"] as const;

/** An app where the user measured events from "Office" before switching their base address to "Home". */
async function appWithTwoBaseAddresses() {
  const app = testApp({
    eventRepository: new InMemoryEventRepository([
      { id: "a", name: "Client visit", date: "2024-03-15", start: null, location: "Acme HQ" },
      { id: "c", name: "Review", date: "2024-09-20", start: null, location: "Acme HQ" },
    ]),
    geocoder: new FakeGeocoder({ Home: { latitude: 0, longitude: 0 }, Office: { latitude: 1, longitude: 1 } }),
    distanceCalculator: new FakeDistanceCalculator(symmetric(["Home", "Acme HQ", 10_000], ["Office", "Acme HQ", 3_000])),
  });
  await request(app).put("/api/settings").set(...auth).send({ baseAddress: "Office" });
  await request(app).get("/api/events").query({ year: 2024 }).set(...auth);
  await request(app).put("/api/settings").set(...auth).send({ baseAddress: "Home" });
  return app;
}

function loadEvents(app: Awaited<ReturnType<typeof appWithTwoBaseAddresses>>) {
  return request(app).get("/api/events").query({ year: 2024 }).set(...auth);
}

describe("PUT /api/events/:eventId/base-address", () => {
  it("lists the available base addresses and each event's own base address, defaulting to the profile's", async () => {
    const app = await appWithTwoBaseAddresses();

    const response = await loadEvents(app);

    expect(response.body.baseAddress).toBe("Home");
    expect(response.body.baseAddresses).toEqual(["Home", "Office"]);
    expect(response.body.events.map((e: { baseAddress: string }) => e.baseAddress)).toEqual(["Home", "Home"]);
  });

  it("sets the base address of one event only and measures its miles from it", async () => {
    const app = await appWithTwoBaseAddresses();

    const saved = await request(app).put("/api/events/a/base-address").set(...auth).send({ baseAddress: "Office" });
    const response = await loadEvents(app);

    expect(saved.status).toBe(200);
    expect(saved.body).toEqual({ eventId: "a", baseAddress: "Office" });
    expect(response.body.baseAddress).toBe("Home");
    expect(response.body.events.map((e: { baseAddress: string }) => e.baseAddress)).toEqual(["Office", "Home"]);
    expect(response.body.events.map((e: { distanceMeters: number }) => e.distanceMeters)).toEqual([6_000, 20_000]);
  });

  it("keeps the event's base address when the profile's base address changes", async () => {
    const app = await appWithTwoBaseAddresses();
    await request(app).put("/api/events/a/base-address").set(...auth).send({ baseAddress: "Home" });

    await request(app).put("/api/settings").set(...auth).send({ baseAddress: "Office" });
    const response = await loadEvents(app);

    expect(response.body.events.map((e: { baseAddress: string }) => e.baseAddress)).toEqual(["Home", "Office"]);
  });

  it("goes back to the profile's base address when cleared with null", async () => {
    const app = await appWithTwoBaseAddresses();
    await request(app).put("/api/events/a/base-address").set(...auth).send({ baseAddress: "Office" });

    const cleared = await request(app).put("/api/events/a/base-address").set(...auth).send({ baseAddress: null });
    const response = await loadEvents(app);

    expect(cleared.body).toEqual({ eventId: "a", baseAddress: "Home" });
    expect(response.body.events[0].baseAddress).toBe("Home");
  });

  it.each([[{ baseAddress: "Mars Base" }], [{ baseAddress: "" }], [{ baseAddress: 3 }], [{}]])(
    "rejects %o with 400 and saves nothing",
    async (body) => {
      const app = await appWithTwoBaseAddresses();

      const response = await request(app).put("/api/events/a/base-address").set(...auth).send(body);

      expect(response.status).toBe(400);
      expect(response.body.fields.baseAddress).toBeTruthy();
      expect((await loadEvents(app)).body.events[0].baseAddress).toBe("Home");
    },
  );

  it("requires a Google access token", async () => {
    const response = await request(testApp()).put("/api/events/a/base-address").send({ baseAddress: "Home" });
    expect(response.status).toBe(401);
  });
});
