import type { Metadata } from "next";

import {
  ActivityForm,
  CropForm,
  CropStatusForm,
  ExpenseForm,
  HarvestForm,
} from "@/components/agriculture/farm-forms";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { Badge } from "@/components/ui/badge";
import { isFeatureEnabled } from "@/features/flags/service";
import { getFarmManagementData } from "@/features/agriculture/farm-queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Farm management",
  robots: { index: false, follow: false },
};

export default async function FarmManagementPage() {
  const actor = await requireActor("/agriculture/farm-management");
  const [enabled, { t, formatDate }, data] = await Promise.all([
    isFeatureEnabled("phase11.agricultureNetwork"),
    getServerI18n(),
    getFarmManagementData(actor.id),
  ]);
  const farms = data.farmer?.farms ?? [];
  const plots = farms.flatMap((farm) => farm.plots);
  const crops = data.crops.map((crop) => ({
    id: crop.id,
    name: `${crop.cropName}${crop.variety ? ` · ${crop.variety}` : ""}`,
  }));
  const copy = (key: string) => t(`agriculture.pages.farmManagement.${key}`);

  return (
    <div className="space-y-6">
      <ConsolePageHeader title={copy("title")} description={copy("description")} />
      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("agriculture.console.disabled")}
        </p>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-4">
        <p className="rounded-xl border border-border bg-surface p-4 text-sm">
          {copy("crops").replace("{count}", String(data.season.cropCount))}
        </p>
        <p className="rounded-xl border border-border bg-surface p-4 text-sm">
          {copy("harvested").replace("{count}", String(data.season.harvestedCount))}
        </p>
        <p className="rounded-xl border border-border bg-surface p-4 text-sm">
          {copy("recordedCost").replace("{amount}", String(data.season.totalCost))}
        </p>
        <p className="rounded-xl border border-border bg-surface p-4 text-sm">
          {copy("harvestWeight").replace("{kg}", String(data.season.harvestedKg))}
        </p>
      </section>

      {farms.length > 0 ? <CropForm farms={farms} plots={plots} /> : null}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">{copy("cropsTitle")}</h2>
        {data.crops.map((crop) => (
          <article
            key={crop.id}
            className="space-y-3 rounded-xl border border-border bg-surface p-5 text-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">
                  {crop.cropName} {crop.variety ? `· ${crop.variety}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {copy("planted").replace(
                    "{date}",
                    crop.plantedAt
                      ? formatDate(crop.plantedAt, { dateStyle: "medium" })
                      : copy("notRecorded"),
                  )}
                  {crop.expectedHarvestAt
                    ? ` · ${copy("expected").replace(
                        "{date}",
                        formatDate(crop.expectedHarvestAt, { dateStyle: "medium" }),
                      )}`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={crop.status === "HARVESTED" ? "success" : "neutral"}>
                  {crop.status}
                </Badge>
                <CropStatusForm cropId={crop.id} status={crop.status} />
              </div>
            </div>
            <p className="text-xs">
              {copy("costLine")
                .replace("{cost}", String(crop.totalCost))
                .replace("{kg}", String(crop.harvestedKg))
                .replace("{perKg}", crop.costPerKg ?? copy("notAvailable"))}
            </p>
            <details className="text-xs">
              <summary className="cursor-pointer text-accent">{copy("details")}</summary>
              <div className="mt-2 space-y-1 text-muted-foreground">
                {crop.activities.map((activity, index) => (
                  <p key={`${activity.type}-${index}`}>
                    {activity.type} · {formatDate(activity.occurredAt, { dateStyle: "medium" })} ·{" "}
                    {activity.note ?? ""}
                  </p>
                ))}
                {crop.expenses.map((expense, index) => (
                  <p key={`${expense.category}-${index}`}>
                    {expense.category} · {expense.amount} {expense.currency} ·{" "}
                    {formatDate(expense.occurredAt, { dateStyle: "medium" })}
                  </p>
                ))}
                {crop.harvests.map((harvest, index) => (
                  <p key={`${harvest.harvestedAt}-${index}`}>
                    {copy("harvestLine")
                      .replace("{quantity}", String(harvest.quantity))
                      .replace("{unit}", harvest.unit)}{" "}
                    · {formatDate(harvest.harvestedAt, { dateStyle: "medium" })}
                  </p>
                ))}
              </div>
            </details>
          </article>
        ))}
        {data.crops.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("cropsEmpty")}</p>
        ) : null}
      </section>

      {crops.length > 0 ? (
        <>
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-display text-lg font-medium">{copy("activityTitle")}</h2>
            <div className="mt-4">
              <ActivityForm crops={crops} />
            </div>
          </section>
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-display text-lg font-medium">{copy("expenseTitle")}</h2>
            <div className="mt-4">
              <ExpenseForm crops={crops} />
            </div>
          </section>
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-display text-lg font-medium">{copy("harvestTitle")}</h2>
            <div className="mt-4">
              <HarvestForm crops={crops} />
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
