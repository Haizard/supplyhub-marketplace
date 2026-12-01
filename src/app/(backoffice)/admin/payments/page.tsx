import type { Metadata } from "next";
import { Link2, ReceiptText } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { PaymentStatusBadge, RefundStatusBadge } from "@/components/payments/payment-status-badge";
import { RefundForm } from "@/components/payments/refund-form";
import { PageShell } from "@/components/storefront/page-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/features/catalog/money";
import { paymentMethodLabel } from "@/features/payments/methods";
import { listPaymentReconciliation } from "@/features/payments/queries";
import { getServerI18n } from "@/i18n/server";
import { formatDateTime } from "@/lib/utils/format-date";
import { requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Payments and reconciliation",
  description: "Reconcile LynxPay settlements, refunds, and commission ledger entries.",
  robots: { index: false, follow: false },
};

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<AdminPaymentsSkeleton />}>
      <AdminPaymentsContent />
    </Suspense>
  );
}

async function AdminPaymentsContent() {
  const [admin, report, { t }] = await Promise.all([
    requireAdmin(),
    listPaymentReconciliation(),
    getServerI18n(),
  ]);
  const { totals, rows } = report;
  const currency = rows[0]?.currency ?? "TZS";

  return (
    <PageShell className="pt-10 sm:pt-14">
      <div className="flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow text-muted-foreground">{t("admin.eyebrow")}</p>
          <h1 className="mt-3 font-display text-4xl leading-none font-medium tracking-[-0.04em] text-balance sm:text-5xl">
            {t("admin.paymentsReconciliation")}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
            {t("admin.paymentsIntro")}
          </p>
          <p className="mt-3 font-mono text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase">
            {t("admin.signedInAs", { name: admin.name })}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3 lg:gap-x-10">
          <div>
            <dt className="eyebrow text-muted-foreground">{t("admin.pages.payments.confirmed")}</dt>
            <dd className="mt-1 font-display text-2xl font-medium">{totals.successfulPayments}</dd>
          </div>
          <div>
            <dt className="eyebrow text-muted-foreground">
              {t("admin.pages.payments.merchantNet")}
            </dt>
            <dd className="mt-1 font-display text-2xl font-medium tabular-nums">
              {formatMoney(totals.netCents, currency)}
            </dd>
          </div>
          <div>
            <dt className="eyebrow text-muted-foreground">{t("admin.pages.payments.flagged")}</dt>
            <dd className="mt-1 font-display text-2xl font-medium">{totals.flaggedPayments}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label={t("admin.pages.payments.customerPaid")}
          value={formatMoney(totals.grossCents, currency)}
        />
        <SummaryCard
          label={t("admin.pages.payments.providerFees")}
          value={formatMoney(totals.feeCents, currency)}
        />
        <SummaryCard
          label={t("admin.pages.payments.refunded")}
          value={formatMoney(totals.refundedCents, currency)}
        />
        <SummaryCard
          label={t("admin.pages.payments.ledgerNet")}
          value={formatMoney(totals.ledgerNetCents, currency)}
          detail={t("admin.pages.payments.ledgerDetail", {
            studios: formatMoney(totals.vendorEarningCents, currency),
            platform: formatMoney(totals.platformCommissionCents, currency),
          })}
        />
      </div>

      {totals.reconciled ? (
        <Notice tone="success" className="mt-6">
          {t("admin.pages.payments.reconciled")}
        </Notice>
      ) : (
        <Notice tone="danger" className="mt-6">
          {t("admin.pages.payments.mismatch", {
            ledger: formatMoney(totals.ledgerNetCents, currency),
            net: formatMoney(totals.netCents - totals.refundedCents, currency),
          })}
        </Notice>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="size-5" aria-hidden="true" />}
          title={t("admin.pages.payments.emptyTitle")}
          description={t("admin.pages.payments.emptyBody")}
          className="mt-8"
        />
      ) : (
        <ul className="mt-8 space-y-5">
          {rows.map((payment) => {
            const remainingRefundable =
              payment.netCents - payment.refundedCents - payment.pendingRefundCents;
            const canRefund =
              (payment.status === "SUCCEEDED" || payment.status === "PARTIALLY_REFUNDED") &&
              remainingRefundable > 0;

            return (
              <li key={payment.id}>
                <article className="rounded-xl border border-border bg-surface p-6 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          href={`/orders/${payment.orderNumber}`}
                          className="font-mono text-sm font-medium tracking-[0.04em] underline-offset-4 hover:underline"
                        >
                          {payment.orderNumber}
                        </Link>
                        <PaymentStatusBadge status={payment.status} />
                        <span className="font-mono text-[0.625rem] tracking-[0.14em] text-muted-foreground uppercase">
                          {t("admin.pages.payments.attempt", { attempt: payment.attempt })}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {paymentMethodLabel(payment.method)} ·{" "}
                        {t("admin.pages.payments.started", {
                          date: formatDateTime(payment.initiatedAt),
                        })}
                        {payment.completedAt
                          ? ` · ${t("admin.pages.payments.confirmedAt", {
                              date: formatDateTime(payment.completedAt),
                            })}`
                          : ""}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("admin.pages.payments.orderStatusLabel", {
                        status: payment.orderStatus.replaceAll("_", " ").toLowerCase(),
                      })}
                    </p>
                  </div>

                  <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border pt-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
                    <Amount
                      label={t("admin.pages.payments.orderTotal")}
                      cents={payment.orderTotalCents}
                      currency={currency}
                    />
                    <Amount
                      label={t("admin.pages.payments.customerPaid")}
                      cents={payment.grossCents}
                      currency={currency}
                    />
                    <Amount
                      label={t("admin.pages.payments.providerFee")}
                      cents={payment.feeCents}
                      currency={currency}
                    />
                    <Amount
                      label={t("admin.pages.payments.merchantNet")}
                      cents={payment.netCents}
                      currency={currency}
                    />
                    <Amount
                      label={t("admin.pages.payments.refunded")}
                      cents={payment.refundedCents}
                      currency={currency}
                    />
                    <Amount
                      label={t("admin.pages.payments.ledgerNet")}
                      cents={payment.ledgerNetCents}
                      currency={currency}
                    />
                  </dl>

                  {payment.failureMessage ? (
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                      <span className="text-danger">
                        {t("admin.pages.payments.providerMessage")}{" "}
                      </span>
                      {payment.failureMessage}
                    </p>
                  ) : null}

                  {payment.issues.length > 0 ? (
                    <div className="mt-4 rounded-md border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm leading-5 text-danger">
                      <p className="font-medium">{t("admin.pages.payments.notReconciled")}</p>
                      <ul className="mt-1 list-disc space-y-1 pl-4">
                        {payment.issues.map((issue) => (
                          <li key={issue}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {payment.refunds.length > 0 ? (
                    <div className="mt-5 border-t border-border pt-4">
                      <p className="eyebrow text-muted-foreground">
                        {t("admin.pages.payments.refunds")}
                      </p>
                      <ul className="mt-2 space-y-2 text-sm">
                        {payment.refunds.map((refund) => (
                          <li
                            key={refund.id}
                            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground"
                          >
                            <RefundStatusBadge status={refund.status} />
                            <span className="font-medium text-foreground tabular-nums">
                              {formatMoney(refund.amountCents, currency)}
                            </span>
                            <span>{refund.reason}</span>
                            <span className="text-xs">{formatDateTime(refund.createdAt)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {canRefund ? (
                    <RefundForm
                      orderNumber={payment.orderNumber}
                      paymentId={payment.id}
                      remainingCents={remainingRefundable}
                      currency={currency}
                    />
                  ) : null}

                  {payment.pendingRefundCents > 0 ? (
                    <p className="mt-4 text-xs text-muted-foreground">
                      {t("admin.pages.payments.pendingRefund", {
                        amount: formatMoney(payment.pendingRefundCents, currency),
                      })}
                    </p>
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-8 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <Link2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        {t("admin.pages.payments.footer")}
      </p>
    </PageShell>
  );
}

function Amount({ label, cents, currency }: { label: string; cents: number; currency: string }) {
  return (
    <div>
      <dt className="eyebrow text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium tabular-nums">{formatMoney(cents, currency)}</dd>
    </div>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="eyebrow text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl font-medium tabular-nums">{value}</p>
      {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
    </div>
  );
}

function AdminPaymentsSkeleton() {
  return (
    <PageShell className="pt-10 sm:pt-14">
      <div role="status" aria-busy="true">
        <div className="border-b border-border pb-8">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-4 h-12 w-96 max-w-full" />
          <Skeleton className="mt-4 h-4 w-full max-w-xl" />
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <div className="mt-6 space-y-5">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </div>
    </PageShell>
  );
}
