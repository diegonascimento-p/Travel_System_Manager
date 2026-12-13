import { formatEventDate, formatEventStart } from "./format";

describe("formatEventDate", () => {
  it("shows day, month name and year", () => {
    expect(formatEventDate("2024-03-15")).toBe("15 March 2024");
    expect(formatEventDate("2024-12-31")).toBe("31 December 2024");
  });
});

describe("formatEventStart", () => {
  it("shows the start as DD/MM/YYYY HH:mm in the user's local time zone", () => {
    const start = new Date(2024, 2, 5, 9, 5).toISOString();
    expect(formatEventStart({ date: "2024-03-05", start })).toBe("05/03/2024 09:05");
  });

  it("uses the 24-hour clock", () => {
    const start = new Date(2024, 2, 5, 14, 45).toISOString();
    expect(formatEventStart({ date: "2024-03-05", start })).toBe("05/03/2024 14:45");
    expect(formatEventStart({ date: "2024-03-05", start: "2024-03-05T00:15:00.000Z" }, "UTC")).toBe("05/03/2024 00:15");
  });

  it("converts the start to the user's time zone", () => {
    const start = "2024-03-15T23:30:00.000Z";
    expect(formatEventStart({ date: "2024-03-15", start }, "UTC")).toBe("15/03/2024 23:30");
    expect(formatEventStart({ date: "2024-03-15", start }, "Etc/GMT+3")).toBe("15/03/2024 20:30");
    expect(formatEventStart({ date: "2024-03-15", start }, "Etc/GMT-2")).toBe("16/03/2024 01:30");
  });

  it("shows only the date for all-day events, which have no start time", () => {
    expect(formatEventStart({ date: "2024-03-15", start: null })).toBe("15/03/2024");
  });
});
