import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { listAllDisputes } from "@/features/disputes/queries";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Dispute centre",
  robots: { index: false, follow: false },
};

export default function AdminDisputesPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="py-8" role="status" aria-busy="true">
          <Skeleton className="h-80" />
        </PageShell>
      }
    >
      <AdminDisputesContent />
    </Suspense>
  );
}

async function AdminDisputesContent() {
  const [, disputes, { t }] = await Promise.all([
    requireAdmin(),
    listAllDisputes(),
    getServerI18n(),
  ]);

  return (
    <PageShell className="space-y-6 py-8">
      <header>
        <h1 className="font-display text-3xl tracking-tight">{t("admin.pages.disputes.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("admin.pages.disputes.intro")}</p>
      </header>

      {disputes.length === 0 ? (
        <EmptyState
          title={t("admin.pages.disputes.emptyTitle")}
          description={t("admin.pages.disputes.emptyBody")}
        />
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {disputes.map((dispute) => (
            <li key={dispute.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <Link
                  href={`/admin/disputes/${dispute.id}`}
                  className="font-mono text-sm font-medium hover:underline"
                >
                  {dispute.disputeNumber}
                </Link>
                <p className="text-sm">{dispute.reason}</p>
                <p className="text-xs text-muted-foreground">
                  {dispute.buyerName} · {dispute.vendorName} ·{" "}
                  {t("admin.pages.disputes.orderRef", { number: dispute.orderNumber })}
                </p>
              </div>
              <Badge tone={dispute.status === "RESOLVED" ? "success" : "neutral"}>
                {t(`admin.pages.disputes.status.${dispute.status.toLowerCase()}`)}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
