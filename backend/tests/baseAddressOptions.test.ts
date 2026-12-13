import { describe, expect, it } from "vitest";
import { baseAddressOptions, effectiveBaseAddress } from "../src/services/baseAddressOptions.js";

describe("baseAddressOptions", () => {
  it("puts the profile's base address first and removes duplicates", () => {
    expect(baseAddressOptions("Home", ["Office", "Home", "Annex"])).toEqual(["Home", "Office", "Annex"]);
  });

  it("lists only used addresses when the profile has none", () => {
    expect(baseAddressOptions(null, ["Office"])).toEqual(["Office"]);
  });
});

describe("effectiveBaseAddress", () => {
  it("prefers the event's own base address over the profile's", () => {
    expect(effectiveBaseAddress("Office", "Home")).toBe("Office");
    expect(effectiveBaseAddress(undefined, "Home")).toBe("Home");
    expect(effectiveBaseAddress(undefined, null)).toBeNull();
  });
});
