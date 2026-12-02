import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { ContractForm, DeliveryRecordForm } from "@/components/logistics/contract-forms";
import { Badge } from "@/components/ui/badge";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import { listCompanyClients } from "@/features/logistics-clients/queries";
import { getContractDetail } from "@/features/logistics-contracts/queries";
import { contractProgress, isExpiringSoon } from "@/features/logistics-contracts/pricing";
import { getServerI18n } from "@/i18n/server";
import { requireLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Contract detail",
  robots: { index: false, follow: false },
};

export default function ContractDetailPage({
  params,
}: {
  params: Promise<{ companyId: string; contractId: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <ContractDetailContent params={params} />
    </Suspense>
  );
}

async function ContractDetailContent({
  params,
}: {
  params: Promise<{ companyId: string; contractId: string }>;
}) {
  const { companyId, contractId } = await params;
  if (!uuidSchema.safeParse(companyId).success || !uuidSchema.safeParse(contractId).success) {
    notFound();
  }
  const [, { t }] = await Promise.all([
    requireLogisticsAccess(
      "logistics.contract.manage",
      companyId,
      `/logistics/${companyId}/contracts`,
    ),
    getServerI18n(),
  ]);
  const [company, contract, clients] = await Promise.all([
    getLogisticsCompany(companyId),
    getContractDetail(contractId, companyId),
    listCompanyClients(companyId),
  ]);
  if (!company || !contract) notFound();

  const progress = contractProgress(contract.deliveredCount, contract.monthlyAllocation);
  const expiring = isExpiringSoon(contract.endsAt);

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        eyebrow={t("logistics.pages.contractDetail.eyebrow")}
        title={contract.title}
        description={t("logistics.pages.contractDetail.description", {
          number: contract.contractNumber,
          client: contract.clientName,
          version: contract.version,
        })}
        actions={
          <>
            <Badge tone={contract.status === "ACTIVE" ? "success" : "neutral"}>
              {t(`logistics.enums.contractStatus.${contract.status}`)}
            </Badge>
            {expiring ? (
              <Badge tone="neutral">{t("logistics.pages.contractDetail.expiring")}</Badge>
            ) : null}
          </>
        }
      />

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.contractDetail.performance")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("logistics.pages.contractDetail.progress", { count: contract.deliveredCount })}
          {progress.remaining !== null
            ? t("logistics.pages.contractDetail.progressRemaining", {
                remaining: progress.remaining,
                percent: progress.percent,
              })
            : t("logistics.pages.contractDetail.noAllocation")}
        </p>
        {progress.remaining !== null ? (
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        ) : null}
        {contract.sla ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {t("logistics.pages.contractDetail.sla", {
              hours: contract.sla.maxDeliveryHours ?? "—",
              rate:
                contract.sla.minCompletionRateBps === null
                  ? "—"
                  : `${contract.sla.minCompletionRateBps / 100}%`,
              proof: contract.sla.proofRequired
                ? t("logistics.pages.contractDetail.required")
                : t("logistics.pages.contractDetail.optional"),
              otp: contract.sla.otpRequired
                ? t("logistics.pages.contractDetail.required")
                : t("logistics.pages.contractDetail.optional"),
            })}
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.contractDetail.deliveries")}
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {contract.deliveries.map((delivery) => (
            <li key={delivery.id}>
              {delivery.reference} · {delivery.charge} {contract.currency} · {delivery.status}
            </li>
          ))}
          {contract.deliveries.length === 0 ? (
            <li className="text-muted-foreground">{t("logistics.pages.contractDetail.none")}</li>
          ) : null}
        </ul>
        {contract.status === "ACTIVE" ? (
          <div className="mt-4 border-t border-border pt-4">
            <DeliveryRecordForm companyId={companyId} contractId={contractId} />
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.contractDetail.versions")}
        </h2>
        <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
          {contract.versions.map((version) => (
            <li key={version.id}>
              v{version.version} · {t(`logistics.enums.contractStatus.${version.status}`)} ·{" "}
              {new Date(version.createdAt).toLocaleDateString()}
            </li>
          ))}
        </ul>
      </section>

      <section className="max-w-3xl rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">
          {t("logistics.pages.contractDetail.editDraft")}
        </h2>
        {contract.status === "DRAFT" ? (
          <div className="mt-4">
            <ContractForm companyId={companyId} clients={clients} contract={contract} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("logistics.pages.contractDetail.editLocked")}
          </p>
        )}
      </section>
    </div>
  );
}
