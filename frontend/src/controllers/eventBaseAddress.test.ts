import type { EventWithMiles } from "../models/event";
import { baseAddressChoices, withEventBaseAddress } from "./eventBaseAddress";

const event = (id: string): EventWithMiles => ({
  id, name: id, date: "2024-01-01", start: null, location: "X", baseAddress: "Home", distanceMeters: null, miles: null,
});

describe("withEventBaseAddress", () => {
  it("changes the base address of the given event only", () => {
    const events = [event("a"), event("b")];
    const changed = withEventBaseAddress(events, "a", "Office");
    expect(changed.map((e) => e.baseAddress)).toEqual(["Office", "Home"]);
    expect(changed[1]).toBe(events[1]);
    expect(events[0].baseAddress).toBe("Home");
  });
});

describe("baseAddressChoices", () => {
  it("lists the available addresses and keeps an event's own address that is not among them", () => {
    expect(baseAddressChoices(["Home", "Office"], "Office")).toEqual(["Home", "Office"]);
    expect(baseAddressChoices(["Home"], "Old Home")).toEqual(["Old Home", "Home"]);
    expect(baseAddressChoices(["Home"], null)).toEqual(["Home"]);
  });
});
