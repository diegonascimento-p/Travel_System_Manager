import express, { Router } from "express";
import type { EventsController } from "../controllers/EventsController.js";

export function eventsRoutes(controller: EventsController): Router {
  const router = Router();
  router.get("/", controller.listByYear);
  router.put("/:eventId/base-address", express.json({ limit: "4kb" }), controller.setBaseAddress);
  return router;
}
