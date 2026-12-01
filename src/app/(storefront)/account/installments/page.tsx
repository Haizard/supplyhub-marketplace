import type { Metadata } from "next";
import Link from "next/link";

import { AcceptInstallmentForm } from "@/components/installments/forms";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listBuyerInstallments } from "@/features/installments/queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "My installment agreements",
  robots: { index: false, follow: false },
};

export default async function BuyerInstallmentsPage() {
  const actor = await requireActor("/account/installments");
  const [agreements, { t, formatDate }] = await Promise.all([
    listBuyerInstallments(actor.id),
    getServerI18n(),
  ]);

  function label(group: string, value: string): string {
    const key = `account.enums.${group}.${value}`;
    const translated = t(key);
    return translated === key ? value : translated;
  }

  return (
    <PageShell className="space-y-6 py-8">
      <header>
        <h1 className="font-display text-3xl tracking-tight">{t("account.installments.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("account.installments.intro")}</p>
      </header>

      {agreements.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("account.installments.empty")}</p>
      ) : null}

      {agreements.map((agreement) => (
        <article
          key={agreement.id}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-sm">{agreement.agreementNumber}</p>
              <p className="text-sm text-muted-foreground">
                {t("account.installments.seller", { name: agreement.counterpartyName })}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("account.installments.outstanding", {
                  amount: agreement.outstandingBalance,
                  currency: agreement.currency,
                })}
                {agreement.nextDueDate
                  ? ` · ${t("account.installments.nextDue", {
                      date: formatDate(agreement.nextDueDate, { dateStyle: "medium" }),
                    })}`
                  : ""}
              </p>
            </div>
            <Badge tone={agreement.status === "ACTIVE" ? "success" : "neutral"}>
              {label("agreementStatus", agreement.status)}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="secondary" size="sm">
              <Link href={`/account/installments/${agreement.id}`}>
                {t("account.installments.view")}
              </Link>
            </Button>
            {agreement.status === "PENDING_CUSTOMER_ACCEPTANCE" ? (
              <AcceptInstallmentForm agreementId={agreement.id} />
            ) : null}
          </div>
        </article>
      ))}
    </PageShell>
  );
}
