import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { OpenDisputeForm } from "@/components/disputes/open-dispute-form";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { listBuyerDisputes, listDisputableOrders } from "@/features/disputes/queries";
import { getServerI18n } from "@/i18n/server";
import { requireCustomer } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "My disputes",
  robots: { index: false, follow: false },
};

export default function AccountDisputesPage() {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-80" />}>
      <AccountDisputesContent />
    </Suspense>
  );
}

async function AccountDisputesContent() {
  const actor = await requireCustomer("/account/disputes");
  const [disputes, orders, { t, formatDate }] = await Promise.all([
    listBuyerDisputes(actor.id),
    listDisputableOrders(actor.id),
    getServerI18n(),
  ]);

  return (
    <PageShell className="space-y-6 py-8">
      <header>
        <h1 className="font-display text-3xl tracking-tight">{t("account.disputes.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("account.disputes.intro")}</p>
      </header>

      {disputes.length === 0 ? (
        <EmptyState
          title={t("account.disputes.emptyTitle")}
          description={t("account.disputes.emptyBody")}
        />
      ) : (
        <ul className="space-y-3">
          {disputes.map((dispute) => (
            <li
              key={dispute.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-5"
            >
              <div>
                <Link
                  href={`/account/disputes/${dispute.id}`}
                  className="font-mono text-sm font-medium hover:underline"
                >
                  {dispute.disputeNumber}
                </Link>
                <p className="mt-1 text-sm">
                  {dispute.reason} · {dispute.vendorName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("account.disputes.orderMeta", {
                    number: dispute.orderNumber,
                    date: formatDate(dispute.createdAt, { dateStyle: "medium" }),
                  })}
                </p>
              </div>
              <Badge tone={dispute.status === "RESOLVED" ? "success" : "neutral"}>
                {t(`account.enums.disputeStatus.${dispute.status}`)}
              </Badge>
            </li>
          ))}
        </ul>
      )}

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">{t("account.disputes.formTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("account.disputes.formBody")}</p>
        <div className="mt-4 max-w-xl">
          <OpenDisputeForm orders={orders} />
        </div>
      </section>
    </PageShell>
  );
}
