import type { Metadata } from "next";
import { Suspense } from "react";

import {
  AutoOfferForm,
  ExpireOpportunitiesForm,
  OfferForm,
  OpportunityForm,
} from "@/components/logistics/marketplace-forms";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getOpportunityScores,
  listOfferedOpportunities,
  listOpenOpportunities,
} from "@/features/logistics-marketplace/queries";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";
import { getDatabase } from "@/server/db/client";

export const metadata: Metadata = {
  title: "Logistics dispatch marketplace",
  robots: { index: false, follow: false },
};

export default function AdminLogisticsMarketplacePage() {
  return (
    <Suspense
      fallback={
        <PageShell className="py-8" role="status" aria-busy="true">
          <Skeleton className="h-80" />
        </PageShell>
      }
    >
      <AdminLogisticsMarketplaceContent />
    </Suspense>
  );
}

async function AdminLogisticsMarketplaceContent() {
  await requireAdmin();
  const [{ t }, open, offered] = await Promise.all([
    getServerI18n(),
    listOpenOpportunities(),
    listOfferedOpportunities(),
  ]);
  const requests = await getDatabase().deliveryRequest.findMany({
    where: { status: "PENDING", source: "PLATFORM" },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, requestNumber: true, pickupName: true, dropoffName: true },
  });
  const scoresByOpportunity = await Promise.all(
    open.map((opportunity) => getOpportunityScores(opportunity.id)),
  );

  return (
    <PageShell className="space-y-6 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-tight">
            {t("admin.pages.marketplace.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("admin.pages.marketplace.intro")}</p>
        </div>
        <ExpireOpportunitiesForm />
      </header>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("admin.pages.marketplace.publishTitle")}
        </h2>
        <div className="mt-4">
          <OpportunityForm
            requestIds={requests.map((request) => ({
              id: request.id,
              label: `${request.requestNumber} · ${request.pickupName} → ${request.dropoffName}`,
            }))}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">
          {t("admin.pages.marketplace.openTitle")}
        </h2>
        {open.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("admin.pages.marketplace.noOpen")}</p>
        ) : (
          open.map((opportunity, index) => (
            <div
              key={opportunity.id}
              className="space-y-3 rounded-xl border border-border bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-medium">{opportunity.opportunityNumber}</p>
                  <p className="text-sm">
                    {opportunity.pickupName} → {opportunity.dropoffName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {opportunity.distanceKm} km · {opportunity.fee} {opportunity.currency} ·{" "}
                    {opportunity.vehicleType ?? t("admin.pages.marketplace.anyVehicle")}
                  </p>
                </div>
                <Badge tone="neutral">{opportunity.status}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <AutoOfferForm opportunityId={opportunity.id} />
                <OfferForm
                  opportunityId={opportunity.id}
                  companies={(scoresByOpportunity[index] ?? []).map((score) => ({
                    id: score.companyId,
                    name: score.companyName,
                    score: score.score,
                    eligible: score.eligible,
                  }))}
                />
              </div>
              {scoresByOpportunity[index]?.length ? (
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {scoresByOpportunity[index].map((score) => (
                    <li key={score.id}>
                      {t("admin.pages.marketplace.rankLabel", { rank: score.rank ?? "—" })}{" "}
                      {score.companyName} ·{" "}
                      {t("admin.pages.marketplace.scoreLabel", { score: score.score })} ·{" "}
                      {score.eligible
                        ? t("admin.pages.marketplace.eligibleYes")
                        : t("admin.pages.marketplace.eligibleNo")}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">
          {t("admin.pages.marketplace.offersTitle")}
        </h2>
        {offered.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("admin.pages.marketplace.noOffers")}</p>
        ) : (
          offered.map((opportunity) => (
            <div
              key={opportunity.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-5"
            >
              <div>
                <p className="font-mono text-sm font-medium">{opportunity.opportunityNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {t("admin.pages.marketplace.offeredTo", {
                    name: opportunity.offeredToName ?? "—",
                    date: new Date(opportunity.expiresAt).toLocaleString(),
                  })}
                </p>
              </div>
              <Badge tone="neutral">{opportunity.status}</Badge>
            </div>
          ))
        )}
      </section>
    </PageShell>
  );
}
