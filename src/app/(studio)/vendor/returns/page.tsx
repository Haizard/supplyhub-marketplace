import type { Metadata } from "next";
import { RotateCcw } from "lucide-react";
import { Suspense } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ReturnDecisionForm } from "@/components/vendor/return-decision-form";
import { StudioPageHead } from "@/components/vendor/studio-page-head";
import { listVendorReturns } from "@/features/returns/queries";
import { RETURN_STATUS_TONES } from "@/features/returns/status";
import { getServerI18n } from "@/i18n/server";
import { formatDate } from "@/lib/utils/format-date";
import { requireStudioAccess } from "@/server/business/studio-access";

export const metadata: Metadata = {
  title: "Studio returns",
  robots: { index: false, follow: false },
};

export default function VendorReturnsPage() {
  return (
    <Suspense fallback={<ReturnsSkeleton />}>
      <VendorReturnsContent />
    </Suspense>
  );
}

async function VendorReturnsContent() {
  const [{ vendorId }, { t }] = await Promise.all([
    requireStudioAccess("orders.read", "/vendor/returns"),
    getServerI18n(),
  ]);
  const returns = await listVendorReturns(vendorId);

  return (
    <>
      <StudioPageHead
        title={t("studio.returns")}
        description={t("studio.pages.returns.description")}
      />

      {returns.length === 0 ? (
        <EmptyState
          icon={<RotateCcw className="size-5" aria-hidden="true" />}
          title={t("studio.pages.returns.emptyTitle")}
          description={t("studio.pages.returns.emptyBody")}
        />
      ) : (
        <ul className="space-y-3">
          {returns.map((entry) => (
            <li key={entry.id} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-mono text-sm font-medium">{entry.returnNumber}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {entry.orderNumber} · {entry.customerName} · {formatDate(entry.requestedAt)}
                  </p>
                </div>
                <Badge tone={RETURN_STATUS_TONES[entry.status]}>
                  {t(`returns.status.${entry.status}`)}
                </Badge>
              </div>

              <ul className="mt-4 space-y-1 text-sm">
                {entry.items.map((item) => (
                  <li key={item.id} className="flex flex-wrap justify-between gap-2">
                    <span>
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="text-muted-foreground">
                      {t(`returns.reasons.${item.reason}`)}
                    </span>
                  </li>
                ))}
              </ul>

              {entry.note ? (
                <p className="mt-3 rounded-md bg-surface-muted/60 p-3 text-sm text-muted-foreground">
                  “{entry.note}”
                </p>
              ) : null}

              {entry.vendorNote ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("studio.pages.returns.yourNote", { note: entry.vendorNote })}
                </p>
              ) : null}

              <ReturnDecisionForm returnId={entry.id} status={entry.status} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ReturnsSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
