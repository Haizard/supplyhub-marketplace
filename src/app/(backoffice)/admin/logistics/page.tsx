import type { Metadata } from "next";
import { Suspense } from "react";

import { CompanyReviewForm } from "@/components/admin/company-review-form";
import { PageShell } from "@/components/storefront/page-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { listPendingLogisticsCompanies } from "@/features/logistics-companies/queries";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Logistics companies",
  robots: { index: false, follow: false },
};

export default function AdminLogisticsPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="py-8" role="status" aria-busy="true">
          <Skeleton className="h-80" />
        </PageShell>
      }
    >
      <AdminLogisticsContent />
    </Suspense>
  );
}

async function AdminLogisticsContent() {
  const [, companies, { t }] = await Promise.all([
    requireAdmin(),
    listPendingLogisticsCompanies(),
    getServerI18n(),
  ]);

  return (
    <PageShell className="space-y-6 py-8">
      <header>
        <h1 className="font-display text-3xl tracking-tight">
          {t("admin.pages.logisticsCompanies.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("admin.pages.logisticsCompanies.intro")}
        </p>
      </header>

      {companies.length === 0 ? (
        <EmptyState
          title={t("admin.pages.common.nothingToReview")}
          description={t("admin.pages.common.nothingToReviewBody")}
        />
      ) : (
        <ul className="space-y-3">
          {companies.map((company) => (
            <li key={company.id} className="rounded-xl border border-border bg-surface p-5">
              <p className="font-medium">{company.name}</p>
              <p className="text-xs text-muted-foreground">
                {company.companyCode} · {company.city ?? "—"} ·{" "}
                {t("admin.pages.logisticsCompanies.members", { count: company.memberCount })}
              </p>
              {company.description ? (
                <p className="mt-2 text-sm text-muted-foreground">{company.description}</p>
              ) : null}
              <div className="mt-4 max-w-lg">
                <CompanyReviewForm companyId={company.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
