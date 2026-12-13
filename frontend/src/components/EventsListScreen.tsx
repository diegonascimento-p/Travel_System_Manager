import { useEffect, useState } from "react";
import { withEventBaseAddress } from "../controllers/eventBaseAddress";
import { downloadYearlyEventsPdf, type EventsServices } from "../controllers/yearlyEventsPdfController";
import { DEFAULT_DISTANCE_UNIT, type DistanceUnit } from "../models/distanceUnit";
import type { YearEvents } from "../models/event";
import { Link } from "../router/navigation";
import { defaultEventsServices } from "../services";
import { formatMeters, totalDistance } from "../utils/distance";
import { formatEventStart } from "../utils/format";
import { DownloadPdfControl } from "./DownloadPdfControl";
import { EventBaseAddressSelect } from "./EventBaseAddressSelect";

interface Props {
  accessToken: string;
  services?: EventsServices;
  /** The user's unit setting for showing distances. */
  unit?: DistanceUnit;
}

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | ({ status: "ready" } & YearEvents);

/**
 * Lists this year's events with a base address dropdown per event and the round-trip distance in the user's unit,
 * and offers a yearly PDF download.
 */
export function EventsListScreen({ accessToken, services = defaultEventsServices, unit = DEFAULT_DISTANCE_UNIT }: Props) {
  const year = new Date().getFullYear();
  const [state, setState] = useState<ListState>({ status: "loading" });
  const [reloads, setReloads] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    services
      .fetchEventsForYear(year, accessToken)
      .then((result) => active && setState({ status: "ready", ...result }))
      .catch((e: unknown) =>
        active && setState({ status: "error", message: e instanceof Error ? e.message : "Could not load events." }),
      );
    return () => {
      active = false;
    };
  }, [accessToken, services, year, reloads]);

  /** Shows the event's new base address at once, saves it, then reloads the list for its recalculated distance. */
  const changeBaseAddress = async (eventId: string, baseAddress: string) => {
    setState((prev) => (prev.status === "ready" ? { ...prev, events: withEventBaseAddress(prev.events, eventId, baseAddress) } : prev));
    setSaveError(null);
    try {
      await services.saveEventBaseAddress(eventId, baseAddress, accessToken);
    } catch {
      setSaveError("Could not save the base address. Try again.");
    }
    setReloads((n) => n + 1);
  };

  return (
    <div className="events-screen">
      <h2>Events</h2>
      <DownloadPdfControl
        onDownload={async (selectedYear) => {
          await downloadYearlyEventsPdf(selectedYear, accessToken, services, unit);
        }}
      />
      <h3>{year}</h3>
      {state.status === "loading" && <p>Loading events…</p>}
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "ready" && state.baseAddress === null && (
        <p role="note">
          Miles are measured from your base address. <Link to="/settings">Set your base address</Link> to calculate them.
        </p>
      )}
      {state.status === "ready" && state.baseAddress !== null && (
        <p>Miles from {state.baseAddress} unless another base address is chosen for an event.</p>
      )}
      {saveError && <p role="alert">{saveError}</p>}
      {state.status === "ready" && state.events.length === 0 && <p>No events this year.</p>}
      {state.status === "ready" && state.events.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Start</th>
              <th>Event</th>
              <th>Base address</th>
              <th>Round trip</th>
            </tr>
          </thead>
          <tbody>
            {state.events.map((event) => (
              <tr key={event.id}>
                <td>{formatEventStart(event)}</td>
                <td>{event.name}</td>
                <td>
                  <EventBaseAddressSelect
                    eventName={event.name}
                    value={event.baseAddress}
                    options={state.baseAddresses}
                    onChange={(baseAddress) => void changeBaseAddress(event.id, baseAddress)}
                  />
                </td>
                <td>{formatMeters(event.distanceMeters, unit)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>
                Total
              </th>
              <td>{formatMeters(totalDistance(state.events.map((event) => event.distanceMeters)), unit)}</td>
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}
