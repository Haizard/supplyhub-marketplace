import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import {
  DecideAmendmentForm,
  SignInstallmentDocumentForm,
} from "@/components/installments/contract-forms";
import { AcceptFinancingForm } from "@/components/installments/financing-forms";
import {
  listContractDocuments,
  listFinancingApplications,
  listInstallmentAmendments,
} from "@/features/installments/contract-queries";
import { isFeatureEnabled } from "@/features/flags/service";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { StartInstallmentPaymentForm } from "@/components/installments/payment-forms";
import { OpenInstallmentDisputeForm } from "@/components/installments/report-forms";
import { getBuyerAgreementDetail } from "@/features/installments/queries";
import { listAgreementPayments } from "@/features/installments/payment-queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Installment agreement",
  robots: { index: false, follow: false },
};

export default async function BuyerInstallmentDetailPage({
  params,
}: {
  params: Promise<{ agreementId: string }>;
}) {
  const { agreementId } = await params;
  if (!uuidSchema.safeParse(agreementId).success) notFound();
  const actor = await requireActor(`/account/installments/${agreementId}`);
  const agreement = await getBuyerAgreementDetail(actor.id, agreementId);
  if (!agreement) notFound();
  const [payments, documents, amendments, applications, financingEnabled, { t, formatDate }] =
    await Promise.all([
      listAgreementPayments(agreementId, { buyerUserId: actor.id }),
      listContractDocuments(agreementId),
      listInstallmentAmendments(agreementId),
      listFinancingApplications(agreementId),
      isFeatureEnabled("phase10.installmentFinancing"),
      getServerI18n(),
    ]);
  const nextAmount =
    agreement.schedule.find((entry) => entry.status === "PENDING")?.amount ??
    agreement.installmentAmount;

  function label(group: string, value: string): string {
    const key = `account.enums.${group}.${value}`;
    const translated = t(key);
    return translated === key ? value : translated;
  }

  const copy = (key: string) => t(`account.installments.${key}`);

  return (
    <PageShell className="space-y-6 py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-tight">{agreement.agreementNumber}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("account.installments.seller", { name: agreement.counterpartyName })}
          </p>
        </div>
        <Badge tone={agreement.status === "ACTIVE" ? "success" : "neutral"}>
          {label("agreementStatus", agreement.status)}
        </Badge>
      </header>

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("summaryTitle")}</h2>
        <dl className="mt-3 grid gap-2 sm:grid-cols-2">
          <dt>{copy("cashPrice")}</dt>
          <dd>
            {agreement.cashPrice} {agreement.currency}
          </dd>
          <dt>{copy("deposit").replace("{mode}", label("depositMode", agreement.depositMode))}</dt>
          <dd>
            {agreement.depositAmount} {agreement.currency}
          </dd>
          <dt>{copy("totalPayable")}</dt>
          <dd>
            {agreement.totalPayable} {agreement.currency}
          </dd>
          <dt>{copy("outstandingBalance")}</dt>
          <dd>
            {agreement.outstandingBalance} {agreement.currency}
          </dd>
          <dt>{copy("schedule")}</dt>
          <dd>
            {agreement.installmentCount} × {agreement.installmentAmount} ·{" "}
            {label("frequency", agreement.frequency)}
          </dd>
          <dt>{copy("possession")}</dt>
          <dd>{label("possession", agreement.possessionModel)}</dd>
          <dt>{copy("gracePeriod")}</dt>
          <dd>{t("account.installments.graceDays", { count: agreement.gracePeriodDays })}</dd>
          <dt>{copy("source")}</dt>
          <dd>{label("source", agreement.source)}</dd>
        </dl>
        {agreement.latePaymentPolicy ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {copy("latePolicy").replace("{policy}", agreement.latePaymentPolicy)}
          </p>
        ) : null}
        {agreement.cancellationReason ? (
          <p className="mt-3 text-xs text-danger">
            {copy("cancelled").replace("{reason}", agreement.cancellationReason)}
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("itemsTitle")}</h2>
        <ul className="mt-3 space-y-2">
          {agreement.items.map((item) => (
            <li key={`${item.productName}-${item.sku ?? ""}`}>
              {item.productName} · {item.quantity} × {item.unitPrice} = {item.lineTotal}{" "}
              {agreement.currency}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("scheduleTitle")}</h2>
        <table className="mt-3 w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-2">{copy("colIndex")}</th>
              <th>{copy("colDue")}</th>
              <th>{copy("colAmount")}</th>
              <th>{copy("colStatus")}</th>
            </tr>
          </thead>
          <tbody>
            {agreement.schedule.map((entry) => (
              <tr key={entry.sequence} className="border-b border-border/50">
                <td className="py-2">{entry.sequence}</td>
                <td>{formatDate(entry.dueDate, { dateStyle: "medium" })}</td>
                <td>
                  {entry.amount} {entry.currency}
                </td>
                <td>{label("scheduleStatus", entry.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {["PENDING_DEPOSIT", "ACTIVE", "OVERDUE"].includes(agreement.status) ? (
        <section className="rounded-xl border border-border bg-surface p-6 text-sm">
          <h2 className="font-display text-lg font-medium">{copy("paymentTitle")}</h2>
          <div className="mt-4">
            <StartInstallmentPaymentForm agreementId={agreement.id} suggestedAmount={nextAmount} />
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("historyTitle")}</h2>
        <ul className="mt-3 space-y-2">
          {payments.map((payment) => (
            <li key={payment.id} className="rounded-md border border-border/50 p-3 text-xs">
              <p>
                {payment.reference} · {payment.amount} {payment.currency} · {payment.method} ·{" "}
                <span className="font-medium">{label("paymentStatus", payment.status)}</span>
              </p>
              <p className="text-muted-foreground">
                {payment.verifiedAt
                  ? copy("verified").replace(
                      "{date}",
                      formatDate(payment.verifiedAt, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }),
                    )
                  : copy("awaitingVerification")}
                {payment.allocations.length > 0
                  ? ` · ${copy("allocated").replace(
                      "{list}",
                      payment.allocations.map((a) => a.sequence).join(", #"),
                    )}`
                  : ""}
              </p>
              {payment.checkoutUrl && payment.status === "PENDING" ? (
                <a href={payment.checkoutUrl} className="text-accent underline">
                  {copy("continueAtProvider")}
                </a>
              ) : null}
              {payment.receipt ? (
                <a
                  href={`/api/installments/receipts/${payment.receipt.id}`}
                  className="ml-3 text-accent underline"
                >
                  {copy("downloadReceipt").replace("{number}", payment.receipt.receiptNumber)}
                </a>
              ) : null}
            </li>
          ))}
          {payments.length === 0 ? (
            <li className="text-muted-foreground">{copy("noPayments")}</li>
          ) : null}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("versionsTitle")}</h2>
        <ul className="mt-3 space-y-3">
          {documents.map((document) => (
            <li key={document.id} className="rounded-md border border-border/50 p-3 text-xs">
              <p>
                v{document.version} · {document.documentNumber} ·{" "}
                {label("documentStatus", document.status)} · sha256{" "}
                {document.contentHash.slice(0, 12)}
              </p>
              <p className="text-muted-foreground">
                {copy("signatures").replace(
                  "{list}",
                  document.signatures.map((s) => s.role).join(", ") || copy("noSignatures"),
                )}
              </p>
              <details className="mt-2">
                <summary className="cursor-pointer text-accent">{copy("readContract")}</summary>
                <pre className="mt-2 whitespace-pre-wrap">{document.body}</pre>
              </details>
              {!document.signatures.some((s) => s.role === "BUYER") &&
              document.status !== "VOID" ? (
                <div className="mt-2">
                  <SignInstallmentDocumentForm documentId={document.id} />
                </div>
              ) : null}
            </li>
          ))}
          {documents.length === 0 ? (
            <li className="text-muted-foreground">{copy("noVersions")}</li>
          ) : null}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("amendmentsTitle")}</h2>
        <ul className="mt-3 space-y-2 text-xs">
          {amendments.map((amendment) => (
            <li key={amendment.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                v{amendment.version} · {label("amendmentStatus", amendment.status)} ·{" "}
                {amendment.reason}
              </span>
              {amendment.status === "PROPOSED" ? (
                <DecideAmendmentForm amendmentId={amendment.id} />
              ) : null}
            </li>
          ))}
          {amendments.length === 0 ? (
            <li className="text-muted-foreground">{copy("noAmendments")}</li>
          ) : null}
        </ul>
      </section>

      {financingEnabled && applications.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface p-6 text-sm">
          <h2 className="font-display text-lg font-medium">{copy("financingTitle")}</h2>
          <ul className="mt-3 space-y-2 text-xs">
            {applications.map((application) => (
              <li
                key={application.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {application.applicationNumber} · {application.partnerCode} ·{" "}
                  {application.requestedAmount} {application.currency} ·{" "}
                  {label("financingStatus", application.status)}
                  {application.offeredAmount
                    ? ` · ${copy("offered").replace("{amount}", String(application.offeredAmount))}`
                    : ""}
                </span>
                {application.status === "APPROVED" ? (
                  <AcceptFinancingForm applicationId={application.id} />
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("disputeTitle")}</h2>
        <div className="mt-4 max-w-lg">
          <OpenInstallmentDisputeForm agreementId={agreement.id} compact />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6 text-sm">
        <h2 className="font-display text-lg font-medium">{copy("eventsTitle")}</h2>
        <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
          {agreement.events.map((event, index) => (
            <li key={`${event.type}-${index}`}>
              {event.type}
              {event.fromStatus ? ` (${event.fromStatus} → ${event.toStatus})` : ""} ·{" "}
              {formatDate(event.createdAt, { dateStyle: "medium", timeStyle: "short" })}
            </li>
          ))}
        </ul>
      </section>

      <details className="rounded-xl border border-border bg-surface p-6 text-xs">
        <summary className="cursor-pointer font-medium">{copy("snapshot")}</summary>
        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(agreement.termsSnapshot, null, 2)}
        </pre>
      </details>
    </PageShell>
  );
}
