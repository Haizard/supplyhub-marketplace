import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { InvoiceForm, InvoiceStatusForm } from "@/components/logistics/contract-forms";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import { listContracts, listInvoices } from "@/features/logistics-contracts/queries";
import { getServerI18n } from "@/i18n/server";
import { requireLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Logistics invoices",
  robots: { index: false, follow: false },
};

export default function CompanyInvoicesPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <CompanyInvoicesContent params={params} />
    </Suspense>
  );
}

async function CompanyInvoicesContent({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params;
  if (!uuidSchema.safeParse(companyId).success) notFound();
  const [, { t }] = await Promise.all([
    requireLogisticsAccess("logistics.finance.read", companyId, `/logistics/${companyId}/invoices`),
    getServerI18n(),
  ]);
  const [company, invoices, contracts] = await Promise.all([
    getLogisticsCompany(companyId),
    listInvoices(companyId),
    listContracts(companyId),
  ]);
  if (!company) notFound();

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        title={t("logistics.pages.invoices.title")}
        description={t("logistics.pages.invoices.description")}
      />

      {invoices.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("logistics.pages.invoices.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {invoices.map((invoice) => (
            <li
              key={invoice.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-5"
            >
              <div>
                <p className="font-mono text-sm font-medium">{invoice.invoiceNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {invoice.clientName} · {invoice.contractNumber} · {invoice.total}{" "}
                  {invoice.currency}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone={invoice.status === "PAID" ? "success" : "neutral"}>
                  {t(`logistics.enums.invoiceStatus.${invoice.status}`)}
                </Badge>
                <InvoiceStatusForm
                  companyId={companyId}
                  invoiceId={invoice.id}
                  status={invoice.status}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="max-w-2xl rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.invoices.generateHeading")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("logistics.pages.invoices.generateBody")}
        </p>
        <div className="mt-4">
          <InvoiceForm companyId={companyId} contracts={contracts} />
        </div>
      </section>
    </div>
  );
}
