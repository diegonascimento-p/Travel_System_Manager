import type { EventsServices } from "../controllers/yearlyEventsPdfController";
import { downloadEventsPdf } from "../pdf/downloadEventsPdf";
import { fetchEventsForYear, saveEventBaseAddress } from "./eventsApi";

export const defaultEventsServices: EventsServices = {
  fetchEventsForYear,
  downloadEventsPdf,
  saveEventBaseAddress,
};
