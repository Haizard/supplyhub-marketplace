import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import {
  OptimizationDecisionForm,
  OptimizationRequestForm,
} from "@/components/logistics/optimization-forms";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import {
  listOptimizationRequests,
  listOptimizationSuggestions,
  type RankingView,
} from "@/features/logistics-optimization/queries";
import { getServerI18n } from "@/i18n/server";
import { requireLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Dispatch optimisation",
  robots: { index: false, follow: false },
};

export default function OptimizationPage({ params }: { params: Promise<{ companyId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <OptimizationContent params={params} />
    </Suspense>
  );
}

async function RankingList({ title, ranking }: { title: string; ranking: RankingView[] }) {
  const { t } = await getServerI18n();

  return (
    <div className="min-w-0">
      <h3 className="text-sm font-medium">{title}</h3>
      <ol className="mt-2 space-y-1 text-xs">
        {ranking.map((candidate, index) => (
          <li key={candidate.membershipId} className="rounded-md bg-surface-muted px-2 py-1">
            {index + 1}. {candidate.driverName} · {candidate.score}
            {candidate.eligible ? "" : ` · ${t("logistics.pages.optimize.ineligible")}`}
            {candidate.rationale ? ` — ${candidate.rationale}` : ""}
          </li>
        ))}
        {ranking.length === 0 ? (
          <li className="text-muted-foreground">{t("logistics.pages.optimize.noRanking")}</li>
        ) : null}
      </ol>
    </div>
  );
}

async function OptimizationContent({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params;
  if (!uuidSchema.safeParse(companyId).success) notFound();
  const [, { t }] = await Promise.all([
    requireLogisticsAccess(
      "logistics.dispatch.manage",
      companyId,
      `/logistics/${companyId}/optimize`,
    ),
    getServerI18n(),
  ]);
  const [company, requests, suggestions] = await Promise.all([
    getLogisticsCompany(companyId),
    listOptimizationRequests(companyId),
    listOptimizationSuggestions(companyId),
  ]);
  if (!company) notFound();

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        title={t("logistics.pages.optimize.title")}
        description={t("logistics.pages.optimize.description")}
      />

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.optimize.generateHeading")}
        </h2>
        {requests.length > 0 ? (
          <div className="mt-4">
            <OptimizationRequestForm companyId={companyId} requests={requests} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("logistics.pages.optimize.noPending")}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.optimize.suggestionsHeading")}
        </h2>
        {suggestions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("logistics.pages.optimize.noSuggestions")}
          </p>
        ) : null}
        {suggestions.map((suggestion) => (
          <article
            key={suggestion.id}
            className="space-y-3 rounded-xl border border-border bg-surface p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{suggestion.requestNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {t("logistics.pages.optimize.meta", {
                    source: suggestion.source,
                    model: suggestion.model ?? t("logistics.pages.optimize.none"),
                    date: new Date(suggestion.createdAt).toLocaleString(),
                  })}
                </p>
                <p className="text-xs text-muted-foreground">{suggestion.note}</p>
                <p className="font-mono text-[10px] break-all text-muted-foreground">
                  {t("logistics.pages.optimize.inputHash", { hash: suggestion.inputHash })}
                </p>
              </div>
              <Badge tone={suggestion.status === "ACCEPTED" ? "success" : "neutral"}>
                {suggestion.status}
              </Badge>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <RankingList
                title={t("logistics.pages.optimize.baseline")}
                ranking={suggestion.baselineRanking}
              />
              <RankingList
                title={t("logistics.pages.optimize.saved")}
                ranking={suggestion.ranking}
              />
            </div>
            <OptimizationDecisionForm
              companyId={companyId}
              suggestionId={suggestion.id}
              status={suggestion.status}
            />
          </article>
        ))}
      </section>
    </div>
  );
}
