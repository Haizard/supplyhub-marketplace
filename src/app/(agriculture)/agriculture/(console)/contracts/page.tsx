import type { Metadata } from "next";

import { AgreementDecisionForm, HarvestAgreementForm } from "@/components/agriculture/group-forms";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { isFeatureEnabled } from "@/features/flags/service";
import { getDatabase } from "@/server/db/client";
import { listAllFarmers, listHarvestAgreements } from "@/features/agriculture/group-queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Harvest purchase agreements",
  robots: { index: false, follow: false },
};

export default async function HarvestContractsPage() {
  const actor = await requireActor("/agriculture/contracts");
  const [enabled, { t }, farmers, groups, agreements] = await Promise.all([
    isFeatureEnabled("phase11.agricultureNetwork"),
    getServerI18n(),
    listAllFarmers(),
    getActiveGroups(),
    listHarvestAgreements({ buyerUserId: actor.id }),
  ]);
  const copy = (key: string) => t(`agriculture.pages.contracts.${key}`);

  return (
    <div className="space-y-6">
      <ConsolePageHeader title={copy("title")} description={copy("description")} />
      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("agriculture.console.disabled")}
        </p>
      ) : null}

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">{copy("newTitle")}</h2>
        <div className="mt-4">
          <HarvestAgreementForm farmers={farmers} groups={groups} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-lg font-medium">{copy("listTitle")}</h2>
        {agreements.map((agreement) => (
          <div
            key={agreement.id}
            className="space-y-2 rounded-lg border border-border bg-surface p-3 text-sm"
          >
            <p>
              {agreement.agreementNumber} · {agreement.cropName} · {agreement.expectedQuantity}{" "}
              {agreement.unit}
              {agreement.groupName ? ` · ${agreement.groupName}` : ""} · {agreement.status}
            </p>
            <p className="text-xs text-muted-foreground">
              {copy("paymentLine").replace(
                "{status}",
                agreement.paymentStatus ?? copy("paymentNotStarted"),
              )}
              {agreement.deliveredQuantity
                ? ` · ${copy("delivered")
                    .replace("{quantity}", String(agreement.deliveredQuantity))
                    .replace("{unit}", agreement.unit)}`
                : ""}
            </p>
            <AgreementDecisionForm agreementId={agreement.id} status={agreement.status} />
          </div>
        ))}
        {agreements.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("listEmpty")}</p>
        ) : null}
      </section>
    </div>
  );
}

async function getActiveGroups() {
  return getDatabase().farmerGroup.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, name: true },
  });
}
