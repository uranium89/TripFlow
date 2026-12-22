import { type Spec, action, page, query, route } from "@wasp.sh/spec";
import { CatalogPage } from "./CatalogPage" with { type: "ref" };
import {
  archiveTour,
  createDeparture,
  createTour,
  getTourDepartures,
  getTours,
  updateDeparture,
  updateTour,
} from "./operations" with { type: "ref" };

export const catalogSpec: Spec = [
  route("CatalogRoute", "/admin/catalog", page(CatalogPage, { authRequired: true })),
  query(getTours, { entities: ["Tour", "TourDeparture"] }),
  query(getTourDepartures, { entities: ["TourDeparture"] }),
  action(createTour, { entities: ["Tour", "AuditLog"] }),
  action(updateTour, { entities: ["Tour", "AuditLog"] }),
  action(archiveTour, { entities: ["Tour", "AuditLog"] }),
  action(createDeparture, { entities: ["Tour", "TourDeparture", "AuditLog"] }),
  action(updateDeparture, { entities: ["TourDeparture", "AuditLog"] }),
];
