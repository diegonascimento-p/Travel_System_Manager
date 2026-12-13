import { useState } from "react";
import { useDistanceUnit } from "../settings/DistanceUnitContext";
import type { TripsServices } from "../services/tripsApi";
import { saveBlob } from "../utils/download";

interface Props {
  services: Pick<TripsServices, "exportTrips">;
}

/** Date range inputs and an Export button that downloads the range's trips as a CSV file. */
export function TripsExportControl({ services }: Props) {
  const { unit } = useDistanceUnit();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rangeError = from && to && from > to ? "The start date must not be after the end date." : null;
  const ready = Boolean(from && to) && !rangeError;

  async function handleExport() {
    setBusy(true);
    setError(null);
    try {
      const file = await services.exportTrips(from, to, unit);
      saveBlob(file.blob, file.filename);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not export the trips.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="trips-export">
      <label>
        From <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      </label>{" "}
      <label>
        To <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </label>{" "}
      <button type="button" className="button button-primary" onClick={handleExport} disabled={!ready || busy} aria-busy={busy}>
        Export
      </button>
      <p className="muted">Select a start and end date (both included) to download your trips as a CSV file.</p>
      {rangeError && <p role="alert">{rangeError}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
