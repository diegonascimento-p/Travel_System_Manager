import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { EventsServices } from "../controllers/yearlyEventsPdfController";
import type { EventWithMiles } from "../models/event";
import { EventsListScreen } from "./EventsListScreen";

const eventsByYear: Record<number, EventWithMiles[]> = {
  2024: [
    { id: "a", name: "Client visit - Acme", date: "2024-03-15", start: null, location: "Acme HQ", baseAddress: "Home", distanceMeters: 67_592, miles: 42 },
    { id: "b", name: "Workshop", date: "2024-06-01", start: null, location: "Hall", baseAddress: "Home", distanceMeters: 12_070, miles: 7.5 },
    { id: "c", name: "Review", date: "2024-12-31", start: null, location: "Office", baseAddress: "Home", distanceMeters: 4_828, miles: 3 },
  ],
};

function makeServices(overrides: Partial<EventsServices> = {}) {
  return {
    fetchEventsForYear: vi.fn(async (year: number) => ({
      baseAddress: "Home" as string | null,
      baseAddresses: ["Home", "Office"],
      events: eventsByYear[year] ?? [],
    })),
    downloadEventsPdf: vi.fn(async () => {}),
    saveEventBaseAddress: vi.fn(async () => {}),
    ...overrides,
  };
}

describe("EventsListScreen", () => {
  it("shows a Download PDF button with a year selector next to it", async () => {
    render(<EventsListScreen accessToken="token" services={makeServices()} />);

    const select = screen.getByRole("combobox", { name: "Year" });
    const button = screen.getByRole("button", { name: "Download PDF" });
    expect(select.closest(".download-pdf")).toBe(button.closest(".download-pdf"));
    expect(select).toHaveValue(String(new Date().getFullYear()));
    expect(screen.getByRole("option", { name: "1900" })).toBeInTheDocument();
    await screen.findByText(/No events this year|Round trip/);
  });

  it("downloads a PDF listing every event of the selected year", async () => {
    const services = makeServices();
    render(<EventsListScreen accessToken="token" services={services} />);

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Year" }), "2024");
    await userEvent.click(screen.getByRole("button", { name: "Download PDF" }));

    await waitFor(() => expect(services.downloadEventsPdf).toHaveBeenCalledTimes(1));
    expect(services.fetchEventsForYear).toHaveBeenCalledWith(2024, "token");
    expect(services.downloadEventsPdf).toHaveBeenCalledWith({
      title: "Distance traveled in 2024",
      fileName: "distance-traveled-2024.pdf",
      head: ["Date", "Event", "Distance traveled"],
      rows: [
        ["15 March 2024", "Client visit - Acme", "42.0 mi"],
        ["1 June 2024", "Workshop", "7.5 mi"],
        ["31 December 2024", "Review", "3.0 mi"],
      ],
    });
  });

  it("does nothing for a year without events", async () => {
    const services = makeServices();
    render(<EventsListScreen accessToken="token" services={services} />);
    await screen.findByText(/No events this year/);

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Year" }), "2022");
    await userEvent.click(screen.getByRole("button", { name: "Download PDF" }));

    await waitFor(() => expect(services.fetchEventsForYear).toHaveBeenCalledWith(2022, "token"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Download PDF" })).toBeEnabled());
    expect(services.downloadEventsPdf).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("explains why the PDF could not be generated", async () => {
    const services = makeServices({
      fetchEventsForYear: vi.fn(async () => {
        throw new Error("Could not load events (status 502)");
      }),
    });
    render(<EventsListScreen accessToken="token" services={services} />);
    await screen.findByRole("alert");

    await userEvent.click(screen.getByRole("button", { name: "Download PDF" }));

    await waitFor(() => expect(screen.getAllByRole("alert")).toHaveLength(2));
    expect(services.downloadEventsPdf).not.toHaveBeenCalled();
  });

  function renderCurrentYear(events: Omit<EventWithMiles, "date" | "start" | "baseAddress">[], unit?: "miles" | "kilometers") {
    const year = new Date().getFullYear();
    const services = makeServices({
      fetchEventsForYear: vi.fn(async () => ({
        baseAddress: "Home" as string | null,
        baseAddresses: ["Home"],
        events: events.map((event, i) => ({ baseAddress: "Home", ...event, date: `${year}-03-${String(i + 10)}`, start: null })),
      })),
    });
    render(<EventsListScreen accessToken="token" services={services} unit={unit} />);
    return year;
  }

  const rowOf = (name: string) => screen.getByText(name).closest("tr")!;

  it("lists the current year's events with date, name and round-trip distance next to each", async () => {
    const year = renderCurrentYear([
      { id: "x", name: "Client visit - Acme", location: "Acme HQ", distanceMeters: 16_093.44, miles: 10 },
      { id: "y", name: "Office", location: "Office", distanceMeters: 3_218.688, miles: 2 },
    ]);

    expect(await screen.findByText("Client visit - Acme")).toBeInTheDocument();
    expect(screen.getByText(`10/03/${year}`)).toBeInTheDocument();
    expect(rowOf("Client visit - Acme")).toHaveTextContent("10.0 mi");
    expect(rowOf("Office")).toHaveTextContent("2.0 mi");
  });

  it("shows each event's start as DD/MM/YYYY HH:mm in 24-hour time in the user's local time zone", async () => {
    const year = new Date().getFullYear();
    const at = (month: number, day: number, hours: number, minutes: number) => new Date(year, month - 1, day, hours, minutes);
    const services = makeServices({
      fetchEventsForYear: vi.fn(async () => ({
        baseAddress: "Home" as string | null,
        baseAddresses: ["Home"],
        events: [
          { id: "m", name: "Morning", date: `${year}-03-05`, start: at(3, 5, 9, 5).toISOString(), location: null, baseAddress: "Home", distanceMeters: null, miles: null },
          { id: "a", name: "Afternoon", date: `${year}-03-06`, start: at(3, 6, 14, 45).toISOString(), location: null, baseAddress: "Home", distanceMeters: null, miles: null },
          { id: "d", name: "All day", date: `${year}-03-07`, start: null, location: null, baseAddress: "Home", distanceMeters: null, miles: null },
        ],
      })),
    });
    render(<EventsListScreen accessToken="token" services={services} />);

    await screen.findByText("Morning");
    expect(screen.getByRole("columnheader", { name: "Start" })).toBeInTheDocument();
    expect(rowOf("Morning")).toHaveTextContent(`05/03/${year} 09:05`);
    expect(rowOf("Afternoon")).toHaveTextContent(`06/03/${year} 14:45`);
    expect(rowOf("Afternoon")).not.toHaveTextContent("PM");
    expect(rowOf("All day")).toHaveTextContent(`07/03/${year}`);
  });

  it("shows the distance in miles when the unit setting is miles", async () => {
    renderCurrentYear([{ id: "x", name: "Acme", location: "Acme HQ", distanceMeters: 16_093.44, miles: 10 }], "miles");
    await screen.findByText("Acme");
    expect(rowOf("Acme")).toHaveTextContent("10.0 mi");
  });

  it("shows the distance in kilometers when the unit setting is kilometers", async () => {
    renderCurrentYear([{ id: "x", name: "Acme", location: "Acme HQ", distanceMeters: 21_000, miles: 13.05 }], "kilometers");
    await screen.findByText("Acme");
    expect(rowOf("Acme")).toHaveTextContent("21.0 km");
  });

  it("shows no distance for events without a location or whose location cannot be found, and the others normally", async () => {
    renderCurrentYear([
      { id: "n", name: "No location", location: null, distanceMeters: null, miles: null },
      { id: "u", name: "Atlantis trip", location: "Atlantis", distanceMeters: null, miles: null },
      { id: "x", name: "Acme", location: "Acme HQ", distanceMeters: 21_000, miles: 13.05 },
    ], "kilometers");

    await screen.findByText("Acme");
    expect(rowOf("No location").lastElementChild).toHaveTextContent(/^$/);
    expect(rowOf("Atlantis trip").lastElementChild).toHaveTextContent(/^$/);
    expect(rowOf("Acme")).toHaveTextContent("21.0 km");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an event of 10 mi as 16.1 km when the unit is kilometers", async () => {
    renderCurrentYear([{ id: "x", name: "Acme", location: "Acme HQ", distanceMeters: 16_093.44, miles: 10 }], "kilometers");
    await screen.findByText("Acme");
    expect(rowOf("Acme").lastElementChild).toHaveTextContent(/^16\.1 km$/);
  });

  it("shows distances with exactly one decimal place", async () => {
    renderCurrentYear([{ id: "x", name: "Acme", location: "Acme HQ", distanceMeters: 12.345 * 1609.344, miles: 12.345 }], "miles");
    await screen.findByText("Acme");
    expect(rowOf("Acme").lastElementChild).toHaveTextContent(/^12\.3 mi$/);
  });

  it("totals the events' distances in kilometers from the unrounded distances", async () => {
    // 1.04 mi each rounds to 1.7 km, but the total of 3.12 mi is 5.0 km, not 5.1 km.
    renderCurrentYear(
      ["a", "b", "c"].map((id) => ({ id, name: `Event ${id}`, location: "X", distanceMeters: 1.04 * 1609.344, miles: 1.04 })),
      "kilometers",
    );
    await screen.findByText("Event a");
    expect(rowOf("Event a").lastElementChild).toHaveTextContent("1.7 km");
    expect(rowOf("Total").lastElementChild).toHaveTextContent(/^5\.0 km$/);
  });

  it("totals the events' distances in miles, skipping unknown ones", async () => {
    renderCurrentYear([
      { id: "x", name: "Acme", location: "Acme HQ", distanceMeters: 16_093.44, miles: 10 },
      { id: "n", name: "No location", location: null, distanceMeters: null, miles: null },
      { id: "y", name: "Office", location: "Office", distanceMeters: 3_218.688, miles: 2 },
    ], "miles");
    await screen.findByText("Acme");
    expect(rowOf("Total").lastElementChild).toHaveTextContent(/^12\.0 mi$/);
  });

  it("downloads the PDF in the chosen unit", async () => {
    const services = makeServices();
    render(<EventsListScreen accessToken="token" services={services} unit="kilometers" />);

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Year" }), "2024");
    await userEvent.click(screen.getByRole("button", { name: "Download PDF" }));

    await waitFor(() => expect(services.downloadEventsPdf).toHaveBeenCalledTimes(1));
    expect(services.downloadEventsPdf).toHaveBeenCalledWith(
      expect.objectContaining({ rows: expect.arrayContaining([["15 March 2024", "Client visit - Acme", "67.6 km"]]) }),
    );
  });

  it("says which base address the miles are measured from", async () => {
    render(<EventsListScreen accessToken="token" services={makeServices()} />);
    expect(await screen.findByText("Miles from Home unless another base address is chosen for an event.")).toBeInTheDocument();
  });

  it("asks for a base address when none is saved", async () => {
    const services = makeServices({ fetchEventsForYear: vi.fn(async () => ({ baseAddress: null, baseAddresses: [], events: [] })) });
    render(<EventsListScreen accessToken="token" services={services} />);

    expect(await screen.findByRole("link", { name: "Set your base address" })).toHaveAttribute("href", "/settings");
  });

  describe("base address per event", () => {
    const year = new Date().getFullYear();
    const rows = (): EventWithMiles[] => [
      { id: "a", name: "Visit A", date: `${year}-03-10`, start: null, location: "Acme HQ", baseAddress: "Home", distanceMeters: 16_093.44, miles: 10 },
      { id: "b", name: "Visit B", date: `${year}-03-11`, start: null, location: "Acme HQ", baseAddress: "Home", distanceMeters: 16_093.44, miles: 10 },
    ];

    /** A fake backend that stores each event's base address and returns it on the next load. */
    function servicesWithStore(saveFails = false) {
      const saved = new Map<string, string>();
      return makeServices({
        fetchEventsForYear: vi.fn(async () => ({
          baseAddress: "Home" as string | null,
          baseAddresses: ["Home", "Office"],
          events: rows().map((event) => ({ ...event, baseAddress: saved.get(event.id) ?? event.baseAddress })),
        })),
        saveEventBaseAddress: vi.fn(async (eventId: string, baseAddress: string) => {
          if (saveFails) throw new Error("status 502");
          saved.set(eventId, baseAddress);
        }),
      });
    }

    const dropdown = (name: string) => screen.getByRole("combobox", { name: `Base address for ${name}` });

    it("shows a base address dropdown on every event row with the available addresses", async () => {
      render(<EventsListScreen accessToken="token" services={servicesWithStore()} />);
      await screen.findByText("Visit A");

      for (const name of ["Visit A", "Visit B"]) {
        expect(rowOf(name)).toContainElement(dropdown(name));
        expect(dropdown(name)).toHaveValue("Home");
      }
      expect([...dropdown("Visit A").querySelectorAll("option")].map((o) => o.textContent)).toEqual(["Home", "Office"]);
    });

    it("sets the base address of the chosen event only and keeps it after reloading", async () => {
      const services = servicesWithStore();
      const { unmount } = render(<EventsListScreen accessToken="token" services={services} />);
      await screen.findByText("Visit A");

      await userEvent.selectOptions(dropdown("Visit A"), "Office");

      expect(services.saveEventBaseAddress).toHaveBeenCalledWith("a", "Office", "token");
      expect(dropdown("Visit A")).toHaveValue("Office");
      expect(dropdown("Visit B")).toHaveValue("Home");
      await waitFor(() => expect(services.fetchEventsForYear).toHaveBeenCalledTimes(2));

      unmount();
      render(<EventsListScreen accessToken="token" services={services} />);
      await screen.findByText("Visit A");
      expect(dropdown("Visit A")).toHaveValue("Office");
      expect(dropdown("Visit B")).toHaveValue("Home");
    });

    it("explains when the base address could not be saved and shows the saved one again", async () => {
      render(<EventsListScreen accessToken="token" services={servicesWithStore(true)} />);
      await screen.findByText("Visit A");

      await userEvent.selectOptions(dropdown("Visit A"), "Office");

      expect(await screen.findByRole("alert")).toHaveTextContent("Could not save the base address");
      await waitFor(() => expect(dropdown("Visit A")).toHaveValue("Home"));
    });

    it("shows a placeholder when an event has no base address yet", async () => {
      const services = makeServices({
        fetchEventsForYear: vi.fn(async () => ({
          baseAddress: null,
          baseAddresses: ["Office"],
          events: rows().map((event) => ({ ...event, baseAddress: null })),
        })),
      });
      render(<EventsListScreen accessToken="token" services={services} />);
      await screen.findByText("Visit A");

      expect(dropdown("Visit A")).toHaveDisplayValue("Choose a base address");
    });
  });
});
