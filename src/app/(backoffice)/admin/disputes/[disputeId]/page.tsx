import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { DisputeStatusForm } from "@/components/admin/dispute-status-form";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getDispute, listDisputeMessages } from "@/features/disputes/queries";
import { isDisputeClosed } from "@/features/disputes/status";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Review dispute",
  robots: { index: false, follow: false },
};

export default function AdminDisputeDetailPage({
  params,
}: {
  params: Promise<{ disputeId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageShell className="py-8" role="status" aria-busy="true">
          <Skeleton className="h-96" />
        </PageShell>
      }
    >
      <AdminDisputeDetailContent params={params} />
    </Suspense>
  );
}

async function AdminDisputeDetailContent({ params }: { params: Promise<{ disputeId: string }> }) {
  const { disputeId } = await params;
  if (!uuidSchema.safeParse(disputeId).success) notFound();
  const [, { t }] = await Promise.all([requireAdmin(), getServerI18n()]);

  const dispute = await getDispute(disputeId);
  if (!dispute) notFound();
  const messages = await listDisputeMessages(disputeId);
  const statusLabel = t(`admin.pages.disputes.status.${dispute.status.toLowerCase()}`);

  return (
    <PageShell className="space-y-6 py-8">
      <Link href="/admin/disputes" className="text-sm text-muted-foreground hover:text-foreground">
        ← {t("admin.pages.disputes.back")}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-tight">{dispute.disputeNumber}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {dispute.reason} · {dispute.buyerName} · {dispute.vendorName}
          </p>
        </div>
        <Badge tone={dispute.status === "RESOLVED" ? "success" : "neutral"}>{statusLabel}</Badge>
      </header>

      <div className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-medium">{t("admin.pages.disputes.report")}</h2>
        <p className="mt-2 text-sm leading-6 whitespace-pre-line text-muted-foreground">
          {dispute.description}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">
          {t("admin.pages.disputes.conversation")}
        </h2>
        <ul className="space-y-2">
          {messages.map((message) => (
            <li key={message.id} className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-muted-foreground">
                {message.senderName} · {new Date(message.createdAt).toLocaleString()}
              </p>
              <p className="mt-1 text-sm whitespace-pre-line">{message.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {!isDisputeClosed(dispute.status) ? (
        <section className="max-w-xl rounded-xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-medium">{t("admin.pages.disputes.decision")}</h2>
          <div className="mt-4">
            <DisputeStatusForm disputeId={dispute.id} status={dispute.status} />
          </div>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("admin.pages.disputes.closedAs", { status: statusLabel.toLowerCase() })}
          {dispute.resolutionNote ? ` ${dispute.resolutionNote}` : ""}
        </p>
      )}
    </PageShell>
  );
}
