import type { Metadata } from "next";
import { Suspense } from "react";

import { DecideFinancingForm, FundFinancingForm } from "@/components/installments/financing-forms";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { isFeatureEnabled } from "@/features/flags/service";
import { listAllInstallmentFinancingApplications } from "@/features/installments/contract-queries";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Installment financing",
  robots: { index: false, follow: false },
};

export default function AdminInstallmentFinancingPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="py-8" role="status" aria-busy="true">
          <Skeleton className="h-80" />
        </PageShell>
      }
    >
      <Content />
    </Suspense>
  );
}

async function Content() {
  const [, enabled, applications, { t }] = await Promise.all([
    requireAdmin(),
    isFeatureEnabled("phase10.installmentFinancing"),
    listAllInstallmentFinancingApplications(),
    getServerI18n(),
  ]);

  return (
    <PageShell className="space-y-6 py-8">
      <header>
        <h1 className="font-display text-3xl tracking-tight">{t("admin.pages.financing.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("admin.pages.financing.intro")}</p>
      </header>

      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("admin.pages.financing.flagDisabled")}
        </p>
      ) : null}

      {applications.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("admin.pages.financing.empty")}</p>
      ) : null}

      {applications.map((application) => (
        <article
          key={application.id}
          className="space-y-3 rounded-xl border border-border bg-surface p-5 text-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono">{application.applicationNumber}</p>
              <p className="text-xs text-muted-foreground">
                {t("admin.pages.financing.detail", {
                  seller: application.sellerName,
                  email: application.buyerEmail,
                  partner: application.partnerCode,
                  amount: application.requestedAmount,
                  currency: application.currency,
                })}
                {application.offeredAmount
                  ? t("admin.pages.financing.offered", { amount: application.offeredAmount })
                  : ""}
              </p>
            </div>
            <Badge tone={application.status === "FUNDED" ? "success" : "neutral"}>
              {application.status}
            </Badge>
          </div>
          {application.status === "SUBMITTED" ? (
            <DecideFinancingForm applicationId={application.id} />
          ) : null}
          {application.status === "ACCEPTED" ? (
            <FundFinancingForm applicationId={application.id} />
          ) : null}
          {application.providerReference ? (
            <p className="text-xs text-muted-foreground">
              {t("admin.pages.financing.partnerReference", {
                ref: application.providerReference,
              })}
            </p>
          ) : null}
        </article>
      ))}
    </PageShell>
  );
}
