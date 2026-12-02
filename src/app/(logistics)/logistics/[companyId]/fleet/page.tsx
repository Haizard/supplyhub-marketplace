import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { ConsolePageHeader, ConsoleSection } from "@/components/console/console-ui";
import {
  DocumentForm,
  DocumentReviewForm,
  FleetForm,
  MaintenanceForm,
  VehicleForm,
  VehicleStatusForm,
} from "@/components/logistics/fleet-forms";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  listFleets,
  listMaintenance,
  listVehicleDocuments,
  listVehicles,
} from "@/features/logistics-fleet/queries";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import { getServerI18n } from "@/i18n/server";
import { requireLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Company fleet",
  robots: { index: false, follow: false },
};

export default function CompanyFleetPage({ params }: { params: Promise<{ companyId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <CompanyFleetContent params={params} />
    </Suspense>
  );
}

async function CompanyFleetContent({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params;
  if (!uuidSchema.safeParse(companyId).success) notFound();
  const [, { t }] = await Promise.all([
    requireLogisticsAccess("logistics.fleet.manage", companyId, `/logistics/${companyId}/fleet`),
    getServerI18n(),
  ]);
  const [company, fleets, vehicles, documents, maintenance] = await Promise.all([
    getLogisticsCompany(companyId),
    listFleets(companyId),
    listVehicles(companyId),
    listVehicleDocuments(companyId),
    listMaintenance(companyId),
  ]);
  if (!company) notFound();

  const inService = vehicles.filter((vehicle) => vehicle.status === "ACTIVE").length;

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        eyebrow={t("logistics.pages.fleet.eyebrow")}
        title={t("logistics.pages.fleet.title")}
        description={t("logistics.pages.fleet.description")}
        actions={
          <p className="font-mono text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase">
            {t("logistics.pages.fleet.inService", { inService, total: vehicles.length })}
          </p>
        }
      />

      <ConsoleSection
        title={t("logistics.pages.fleet.fleetsTitle")}
        description={t("logistics.pages.fleet.fleetsDescription")}
        action={
          <Badge tone="neutral">
            {t("logistics.pages.fleet.fleetsCount", { count: fleets.length })}
          </Badge>
        }
      >
        <div className="space-y-3">
          {fleets.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("logistics.pages.fleet.noFleets")}</p>
          ) : (
            fleets.map((fleet) => (
              <p key={fleet.id} className="text-sm">
                <span className="font-medium">{fleet.name}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {t("logistics.pages.fleet.fleetVehicles", { count: fleet.vehicleCount })}
                </span>
              </p>
            ))
          )}
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <FleetForm companyId={companyId} />
        </div>
      </ConsoleSection>

      <ConsoleSection
        title={t("logistics.pages.fleet.vehiclesTitle")}
        description={t("logistics.pages.fleet.vehiclesDescription")}
        action={
          <Badge tone="neutral">
            {t("logistics.pages.fleet.vehiclesCount", { count: vehicles.length })}
          </Badge>
        }
      >
        <div className="space-y-1">
          {vehicles.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("logistics.pages.fleet.noVehicles")}</p>
          ) : (
            vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 py-3 last:border-b-0"
              >
                <div>
                  <p className="font-medium">{vehicle.plate}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("logistics.pages.fleet.vehicleMeta", {
                      type: vehicle.type,
                      ownership: vehicle.ownership,
                      count: vehicle.documentCount,
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={vehicle.status === "ACTIVE" ? "success" : "neutral"}>
                    {t(`logistics.enums.vehicleStatus.${vehicle.status}`)}
                  </Badge>
                  <VehicleStatusForm companyId={companyId} vehicle={vehicle} />
                </div>
              </div>
            ))
          )}
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <VehicleForm companyId={companyId} fleets={fleets} />
        </div>
      </ConsoleSection>

      <ConsoleSection
        title={t("logistics.pages.fleet.documentsTitle")}
        description={t("logistics.pages.fleet.documentsDescription")}
      >
        <div className="space-y-1">
          {documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("logistics.pages.fleet.noDocuments")}
            </p>
          ) : (
            documents.map((document) => (
              <div
                key={document.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 py-2 text-sm last:border-b-0"
              >
                <span>
                  {document.type} · {document.reference || document.storageKey}
                </span>
                <div className="flex items-center gap-3">
                  <Badge tone={document.status === "APPROVED" ? "success" : "neutral"}>
                    {document.status}
                  </Badge>
                  {document.status === "PENDING" ? (
                    <DocumentReviewForm companyId={companyId} document={document} />
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <DocumentForm companyId={companyId} vehicles={vehicles} />
        </div>
      </ConsoleSection>

      <ConsoleSection
        title={t("logistics.pages.fleet.maintenanceTitle")}
        description={t("logistics.pages.fleet.maintenanceDescription")}
      >
        <div className="space-y-1">
          {maintenance.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("logistics.pages.fleet.noMaintenance")}
            </p>
          ) : (
            maintenance.map((entry) => (
              <p key={entry.id} className="text-sm text-muted-foreground">
                {t("logistics.pages.fleet.maintenanceLine", {
                  date: new Date(entry.performedAt).toLocaleDateString(),
                  cost: entry.cost,
                  currency: entry.currency,
                  description: entry.description,
                })}
              </p>
            ))
          )}
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <MaintenanceForm companyId={companyId} vehicles={vehicles} />
        </div>
      </ConsoleSection>
    </div>
  );
}
