import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import {
  AssignVehicleForm,
  EmploymentForm,
  ReleaseVehicleForm,
  ScheduleForm,
} from "@/components/logistics/driver-forms";
import { Badge } from "@/components/ui/badge";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import { getDriverDetail } from "@/features/logistics-drivers/queries";
import { listVehicles } from "@/features/logistics-fleet/queries";
import { getServerI18n } from "@/i18n/server";
import { requireLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Driver details",
  robots: { index: false, follow: false },
};

export default function DriverDetailPage({
  params,
}: {
  params: Promise<{ companyId: string; membershipId: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <DriverDetailContent params={params} />
    </Suspense>
  );
}

async function DriverDetailContent({
  params,
}: {
  params: Promise<{ companyId: string; membershipId: string }>;
}) {
  const { companyId, membershipId } = await params;
  if (!uuidSchema.safeParse(companyId).success || !uuidSchema.safeParse(membershipId).success) {
    notFound();
  }
  const [access, { t }] = await Promise.all([
    requireLogisticsAccess("logistics.driver.view", companyId, `/logistics/${companyId}/drivers`),
    getServerI18n(),
  ]);
  const [company, detail, vehicles] = await Promise.all([
    getLogisticsCompany(companyId),
    getDriverDetail(membershipId, companyId),
    listVehicles(companyId),
  ]);
  if (!company || !detail) notFound();
  const canManage =
    access.permissions.has("*") || access.permissions.has("logistics.driver.manage");

  const days = t("logistics.pages.driverDetail.days").split(",");

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        eyebrow={t("logistics.pages.driverDetail.eyebrow")}
        title={detail.driverName}
        description={t("logistics.pages.driverDetail.driverRef", {
          id: detail.driverId.slice(0, 8),
        })}
        actions={
          <Badge tone={detail.status === "ACTIVE" ? "success" : "neutral"}>
            {t(`logistics.enums.membershipStatus.${detail.status}`)}
          </Badge>
        }
      />

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.driverDetail.compensation")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("logistics.pages.driverDetail.compensationMeta", {
            mode: detail.employment?.mode ?? t("logistics.pages.driverDetail.notConfigured"),
            type: detail.employment?.type ?? "—",
          })}
        </p>
        <div className="mt-4">
          {canManage ? (
            <EmploymentForm
              companyId={companyId}
              membershipId={membershipId}
              employment={detail.employment}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("logistics.pages.driverDetail.noAgreement")}
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.driverDetail.shifts")}
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {detail.schedules.map((shift) => (
            <li key={shift.id}>
              {days[shift.dayOfWeek]} · {shift.startTime}–{shift.endTime} ·{" "}
              {shift.isAvailable
                ? t("logistics.pages.driverDetail.available")
                : t("logistics.pages.driverDetail.unavailable")}
            </li>
          ))}
          {detail.schedules.length === 0 ? (
            <li className="text-muted-foreground">{t("logistics.pages.driverDetail.noShifts")}</li>
          ) : null}
        </ul>
        {canManage ? (
          <div className="mt-4 border-t border-border pt-4">
            <ScheduleForm companyId={companyId} membershipId={membershipId} />
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.driverDetail.assignments")}
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {detail.assignments.map((assignment) => (
            <li key={assignment.id} className="flex items-center justify-between gap-3">
              <span>
                {assignment.plate} · {assignment.vehicleType} · {assignment.status}
              </span>
              {canManage && assignment.status === "ACTIVE" ? (
                <ReleaseVehicleForm companyId={companyId} assignmentId={assignment.id} />
              ) : null}
            </li>
          ))}
          {detail.assignments.length === 0 ? (
            <li className="text-muted-foreground">
              {t("logistics.pages.driverDetail.noAssignment")}
            </li>
          ) : null}
        </ul>
        {canManage ? (
          <div className="mt-4 border-t border-border pt-4">
            <AssignVehicleForm
              companyId={companyId}
              membershipId={membershipId}
              vehicles={vehicles}
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
