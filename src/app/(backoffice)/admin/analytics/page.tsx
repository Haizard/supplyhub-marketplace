import type { Metadata } from "next";
import { Suspense } from "react";

import { PageShell } from "@/components/storefront/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getPlatformAnalytics } from "@/features/analytics/queries";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Platform analytics",
  robots: { index: false, follow: false },
};

export default function AdminAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="py-8" role="status" aria-busy="true">
          <Skeleton className="h-80" />
        </PageShell>
      }
    >
      <AdminAnalyticsContent />
    </Suspense>
  );
}

async function AdminAnalyticsContent() {
  const [, { t }] = await Promise.all([requireAdmin(), getServerI18n()]);
  const analytics = await getPlatformAnalytics();

  return (
    <PageShell className="space-y-6 py-8">
      <header>
        <h1 className="font-display text-3xl tracking-tight">{t("admin.pages.analytics.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("admin.pages.analytics.intro")}</p>
      </header>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(analytics).map(([key, metric]) => (
          <div key={key} className="rounded-xl border border-border bg-surface p-5">
            <dt className="text-xs text-muted-foreground">
              {t(`admin.pages.analytics.metrics.${key}`)}
            </dt>
            <dd className="mt-1 font-display text-2xl tracking-tight">{metric.value}</dd>
            <p className="mt-2 font-mono text-[0.65rem] text-muted-foreground">{metric.source}</p>
          </div>
        ))}
      </dl>
    </PageShell>
  );
}
