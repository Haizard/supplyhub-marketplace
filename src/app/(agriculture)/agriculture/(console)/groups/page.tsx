import type { Metadata } from "next";

import {
  FarmerGroupForm,
  GroupMemberForm,
  HarvestDeliveryForm,
  AcceptAgreementForm,
} from "@/components/agriculture/group-forms";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { isFeatureEnabled } from "@/features/flags/service";
import { getFarmerSummary } from "@/features/agriculture/queries";
import {
  listAllFarmers,
  listFarmerGroups,
  listHarvestAgreements,
} from "@/features/agriculture/group-queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Farmer groups",
  robots: { index: false, follow: false },
};

export default async function FarmerGroupsPage() {
  const actor = await requireActor("/agriculture/groups");
  const [enabled, { t }, farmer, farmers] = await Promise.all([
    isFeatureEnabled("phase11.agricultureNetwork"),
    getServerI18n(),
    getFarmerSummary(actor.id),
    listAllFarmers(),
  ]);
  const groups = farmer ? await listFarmerGroups(farmer.id) : [];
  const direct = farmer ? await listHarvestAgreements({ farmerId: farmer.id }) : [];
  const grouped = await Promise.all(
    groups.map((group) => listHarvestAgreements({ groupId: group.id })),
  );
  const agreements = [...direct, ...grouped.flat()];
  const copy = (key: string) => t(`agriculture.pages.groups.${key}`);

  return (
    <div className="space-y-6">
      <ConsolePageHeader title={copy("title")} description={copy("description")} />
      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("agriculture.console.disabled")}
        </p>
      ) : null}

      {farmer ? <FarmerGroupForm /> : null}
      {farmer && groups.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-medium">{copy("membersTitle")}</h2>
          <div className="mt-4">
            <GroupMemberForm
              groups={groups.map((group) => ({ id: group.id, name: group.name }))}
              farmers={farmers}
            />
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="font-display text-lg font-medium">{copy("myGroupsTitle")}</h2>
        {groups.map((group) => (
          <p key={group.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            {group.name} · {group.groupCode} ·{" "}
            {group.memberCount === 1
              ? copy("membersOne")
              : copy("membersOther").replace("{count}", String(group.memberCount))}{" "}
            · {copy("coordinator").replace("{name}", group.coordinatorName)}
          </p>
        ))}
        {groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("groupsEmpty")}</p>
        ) : null}
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-lg font-medium">{copy("agreementsTitle")}</h2>
        {agreements.map((agreement) => (
          <div
            key={agreement.id}
            className="space-y-2 rounded-lg border border-border bg-surface p-3 text-sm"
          >
            <p>
              {agreement.agreementNumber} · {agreement.cropName} · {agreement.expectedQuantity}{" "}
              {agreement.unit}
              {agreement.groupName
                ? ` · ${copy("groupLabel").replace("{name}", agreement.groupName)}`
                : ""}{" "}
              · {agreement.status}
            </p>
            {agreement.deliveredQuantity ? (
              <p className="text-xs text-muted-foreground">
                {copy("deliveredLine")
                  .replace("{quantity}", String(agreement.deliveredQuantity))
                  .replace("{unit}", agreement.unit)
                  .replace("{variance}", String(agreement.varianceKg))}
              </p>
            ) : null}
            {agreement.status === "PENDING_FARMER" ? (
              <AcceptAgreementForm agreementId={agreement.id} />
            ) : null}
            {agreement.status === "ACCEPTED" ? (
              <HarvestDeliveryForm agreementId={agreement.id} />
            ) : null}
          </div>
        ))}
        {agreements.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("agreementsEmpty")}</p>
        ) : null}
      </section>
    </div>
  );
}
