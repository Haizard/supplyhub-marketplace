import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { DisputeMessageForm } from "@/components/disputes/dispute-message-form";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getDispute, listDisputeMessages } from "@/features/disputes/queries";
import { isDisputeClosed } from "@/features/disputes/status";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Dispute detail",
  robots: { index: false, follow: false },
};

export default function DisputeDetailPage({ params }: { params: Promise<{ disputeId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <DisputeDetailContent params={params} />
    </Suspense>
  );
}

async function DisputeDetailContent({ params }: { params: Promise<{ disputeId: string }> }) {
  const { disputeId } = await params;
  if (!uuidSchema.safeParse(disputeId).success) notFound();

  const actor = await requireActor("/account/disputes");
  const dispute = await getDispute(disputeId);
  if (!dispute || dispute.buyerId !== actor.id) notFound();
  const [messages, { t, formatDate }] = await Promise.all([
    listDisputeMessages(disputeId),
    getServerI18n(),
  ]);
  const statusLabel = t(`account.enums.disputeStatus.${dispute.status}`);

  return (
    <PageShell className="space-y-6 py-8">
      <Link
        href="/account/disputes"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← {t("account.disputes.back")}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-tight">{dispute.disputeNumber}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("account.disputes.headerMeta", {
              reason: dispute.reason,
              vendor: dispute.vendorName,
              number: dispute.orderNumber,
            })}
          </p>
        </div>
        <Badge tone={dispute.status === "RESOLVED" ? "success" : "neutral"}>{statusLabel}</Badge>
      </header>

      <div className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">{t("account.disputes.originalTitle")}</h2>
        <p className="mt-2 text-sm leading-6 whitespace-pre-line text-muted-foreground">
          {dispute.description}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">
          {t("account.disputes.conversationTitle")}
        </h2>
        <ul className="space-y-2">
          {messages.map((message) => (
            <li key={message.id} className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-muted-foreground">
                {message.senderName} ·{" "}
                {formatDate(message.createdAt, { dateStyle: "medium", timeStyle: "short" })}
              </p>
              <p className="mt-1 text-sm whitespace-pre-line">{message.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {!isDisputeClosed(dispute.status) ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <DisputeMessageForm disputeId={dispute.id} />
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("account.disputes.closed", { status: statusLabel })}
          {dispute.resolutionNote
            ? ` ${t("account.disputes.resolution", { note: dispute.resolutionNote })}`
            : ""}
        </p>
      )}
    </PageShell>
  );
}
