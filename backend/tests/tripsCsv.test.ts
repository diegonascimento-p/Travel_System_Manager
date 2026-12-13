import { describe, expect, it } from "vitest";
import { buildTripsCsv, csvCell, parseDistanceUnit } from "../src/services/tripsCsv.js";

const trip = { id: 1, date: "2026-11-03", origin: "Office", destination: "Acme HQ", distance: 10, purpose: "Visit" };

describe("buildTripsCsv", () => {
  it("writes a header and one row per trip", () => {
    expect(buildTripsCsv([trip], "miles")).toBe(
      "Date,Start location,End location,Distance (mi),Purpose\r\n2026-11-03,Office,Acme HQ,10,Visit\r\n",
    );
  });
  it("writes only the header without trips", () => {
    expect(buildTripsCsv([], "miles")).toBe("Date,Start location,End location,Distance (mi),Purpose\r\n");
  });
  it("converts distances to kilometers", () => {
    expect(buildTripsCsv([trip], "kilometers")).toContain("Distance (km)");
    expect(buildTripsCsv([trip], "kilometers")).toContain(",16.09,");
  });
});

describe("csvCell", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('a, "b"\nc')).toBe('"a, ""b""\nc"');
  });
  it("defuses spreadsheet formulas", () => {
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
  });
});

describe("parseDistanceUnit", () => {
  it("defaults to miles and rejects unknown units", () => {
    expect(parseDistanceUnit(undefined)).toBe("miles");
    expect(parseDistanceUnit("kilometers")).toBe("kilometers");
    expect(parseDistanceUnit("furlongs")).toBeNull();
  });
});
