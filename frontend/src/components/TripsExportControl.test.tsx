import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeTripsServices, trip } from "../testing/fakeTripsServices";
import { TripsListScreen } from "./TripsListScreen";

describe("Trips export", () => {
  beforeEach(() => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:csv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows an Export button that is disabled until a date range is selected", async () => {
    render(<TripsListScreen page={1} services={fakeTripsServices([trip(1, "2026-11-03")])} />);
    expect(await screen.findByRole("button", { name: "Export" })).toBeDisabled();
  });

  it("downloads the CSV of the selected range", async () => {
    const services = fakeTripsServices([trip(1, "2026-11-03")]);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("trips_2026-11-01_to_2026-11-30.csv");
    });
    render(<TripsListScreen page={1} services={services} />);

    await userEvent.type(await screen.findByLabelText("From"), "2026-11-01");
    await userEvent.type(screen.getByLabelText("To"), "2026-11-30");
    await userEvent.click(screen.getByRole("button", { name: "Export" }));

    expect(services.exportTrips).toHaveBeenCalledWith("2026-11-01", "2026-11-30", "miles");
    await vi.waitFor(() => expect(click).toHaveBeenCalledTimes(1));
  });

  it("does not export when the start date is after the end date", async () => {
    render(<TripsListScreen page={1} services={fakeTripsServices()} />);
    await userEvent.type(await screen.findByLabelText("From"), "2026-11-30");
    await userEvent.type(screen.getByLabelText("To"), "2026-11-01");
    expect(screen.getByRole("button", { name: "Export" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("must not be after");
  });
});
