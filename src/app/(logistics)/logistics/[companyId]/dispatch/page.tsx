import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { ConsolePageHeader, ConsoleSection } from "@/components/console/console-ui";
import { CompanyRequestForm, DispatchForm } from "@/components/logistics/dispatch-forms";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import {
  listCompanyRequests,
  listDispatchDrivers,
} from "@/features/logistics-company-dispatch/queries";
import { listContracts } from "@/features/logistics-contracts/queries";
import { getServerI18n } from "@/i18n/server";
import { requireLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Company dispatch",
  robots: { index: false, follow: false },
};

export default function CompanyDispatchPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <CompanyDispatchContent params={params} />
    </Suspense>
  );
}

async function CompanyDispatchContent({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params;
  if (!uuidSchema.safeParse(companyId).success) notFound();
  const [, { t }] = await Promise.all([
    requireLogisticsAccess(
      "logistics.dispatch.manage",
      companyId,
      `/logistics/${companyId}/dispatch`,
    ),
    getServerI18n(),
  ]);
  const [company, requests, drivers, contracts] = await Promise.all([
    getLogisticsCompany(companyId),
    listCompanyRequests(companyId),
    listDispatchDrivers(companyId),
    listContracts(companyId),
  ]);
  if (!company) notFound();

  const waiting = requests.filter((request) => !request.activeJobId).length;

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        eyebrow={t("logistics.pages.dispatch.eyebrow")}
        title={t("logistics.pages.dispatch.title")}
        description={t("logistics.pages.dispatch.description")}
        actions={
          <p className="font-mono text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase">
            {t("logistics.pages.dispatch.awaiting", { waiting, drivers: drivers.length })}
          </p>
        }
      />

      <ConsoleSection
        title={t("logistics.pages.dispatch.driversTitle")}
        description={t("logistics.pages.dispatch.driversDescription")}
      >
        <ul className="flex flex-wrap gap-2">
          {drivers.map((driver) => (
            <li
              key={driver.id}
              className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground"
            >
              <span className="font-medium text-foreground">{driver.name}</span> ·{" "}
              {driver.vehiclePlate ?? t("logistics.pages.dispatch.noVehicle")} ·{" "}
              {t("logistics.pages.dispatch.driverJobs", { count: driver.activeJobs })}
            </li>
          ))}
          {drivers.length === 0 ? (
            <li className="text-sm text-muted-foreground">
              {t("logistics.pages.dispatch.noDrivers")}
            </li>
          ) : null}
        </ul>
      </ConsoleSection>

      <ConsoleSection
        title={t("logistics.pages.dispatch.requestsTitle")}
        description={t("logistics.pages.dispatch.requestsDescription")}
        action={
          <Badge tone="neutral">
            {t("logistics.pages.dispatch.requestsCount", { count: requests.length })}
          </Badge>
        }
      >
        {requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("logistics.pages.dispatch.noRequests")}
          </p>
        ) : (
          <div className="space-y-2">
            {requests.map((request) => (
              <div
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 py-3 last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm font-medium">{request.requestNumber}</p>
                  <p className="text-sm">
                    {request.pickupName} → {request.dropoffName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("logistics.pages.dispatch.distanceFee", {
                      distance: request.distanceKm,
                      fee: request.fee,
                      currency: request.currency,
                    })}
                    {request.contractNumber ? ` · ${request.contractNumber}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={request.status === "COMPLETED" ? "success" : "neutral"}>
                    {t(`logistics.enums.requestStatus.${request.status}`)}
                  </Badge>
                  {request.status === "PENDING" && !request.activeJobId ? (
                    <DispatchForm companyId={companyId} request={request} />
                  ) : null}
                  {request.activeJobId ? (
                    <Link
                      href={`/logistics/${companyId}/jobs`}
                      className="text-sm text-accent hover:underline"
                    >
                      {t("logistics.pages.dispatch.viewJob")} →
                    </Link>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </ConsoleSection>

      <ConsoleSection
        title={t("logistics.pages.dispatch.newRequestTitle")}
        description={t("logistics.pages.dispatch.newRequestDescription")}
        className="max-w-3xl"
      >
        <CompanyRequestForm companyId={companyId} contracts={contracts} />
      </ConsoleSection>
    </div>
  );
}
