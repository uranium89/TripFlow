import { type Spec, action, page, query, route } from "@wasp.sh/spec";
import { CatalogPage } from "./CatalogPage" with { type: "ref" };
import { ImportPage } from "./ImportPage" with { type: "ref" };
import { commitImport, dryRunImport } from "./importOperations" with { type: "ref" };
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
  route("CatalogImportRoute", "/admin/catalog/import", page(ImportPage, { authRequired: true })),
  action(dryRunImport, { entities: ["Tour", "TourDeparture"] }),
  action(commitImport, { entities: ["Tour", "TourDeparture", "AuditLog"] }),
  query(getTours, { entities: ["Tour", "TourDeparture"] }),
  query(getTourDepartures, { entities: ["TourDeparture"] }),
  action(createTour, { entities: ["Tour", "AuditLog"] }),
  action(updateTour, { entities: ["Tour", "AuditLog"] }),
  action(archiveTour, { entities: ["Tour", "AuditLog"] }),
  action(createDeparture, { entities: ["Tour", "TourDeparture", "AuditLog"] }),
  action(updateDeparture, { entities: ["TourDeparture", "AuditLog"] }),
];
