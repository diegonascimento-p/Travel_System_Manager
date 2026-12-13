import request from "supertest";
import { describe, expect, it } from "vitest";
import { testApp } from "./testApp.js";

const base = { origin: "Office", destination: "Acme HQ", distance: 12.5, purpose: "Client visit" };

async function appWithTrips() {
  const app = testApp();
  for (const date of ["2026-11-01", "2026-11-10", "2026-11-30", "2026-12-01"]) {
    await request(app).post("/api/trips").send({ ...base, date });
  }
  return app;
}

describe("GET /api/trips/export", () => {
  it("downloads a CSV with one row per trip in the inclusive range", async () => {
    const app = await appWithTrips();

    const response = await request(app).get("/api/trips/export?from=2026-11-01&to=2026-11-30");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toBe('attachment; filename="trips_2026-11-01_to_2026-11-30.csv"');
    expect(response.text.trim().split("\r\n")).toEqual([
      "Date,Start location,End location,Distance (mi),Purpose",
      "2026-11-01,Office,Acme HQ,12.5,Client visit",
      "2026-11-10,Office,Acme HQ,12.5,Client visit",
      "2026-11-30,Office,Acme HQ,12.5,Client visit",
    ]);
  });

  it("returns only the header when the range has no trips", async () => {
    const response = await request(await appWithTrips()).get("/api/trips/export?from=2025-01-01&to=2025-01-31");
    expect(response.status).toBe(200);
    expect(response.text).toBe("Date,Start location,End location,Distance (mi),Purpose\r\n");
  });

  it("rejects a missing, invalid or reversed range", async () => {
    const app = testApp();
    expect((await request(app).get("/api/trips/export")).status).toBe(400);
    expect((await request(app).get("/api/trips/export?from=2026-02-30&to=2026-03-01")).status).toBe(400);
    expect((await request(app).get("/api/trips/export?from=2026-03-02&to=2026-03-01")).status).toBe(400);
    expect((await request(app).get("/api/trips/export?from=2026-03-01&to=2026-03-02&unit=x")).status).toBe(400);
  });
});
