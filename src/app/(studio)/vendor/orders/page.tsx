import type { Metadata } from "next";
import { PackageCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusForm } from "@/components/vendor/order-status-form";
import { OrderStatusPill } from "@/components/vendor/order-status-pill";
import { StudioPageHead } from "@/components/vendor/studio-page-head";
import { decimalToCents, formatMoney } from "@/features/catalog/money";
import { listVendorOrders } from "@/features/checkout/vendor-operations";
import { getServerI18n } from "@/i18n/server";
import { formatDate } from "@/lib/utils/format-date";
import { requireStudioAccess } from "@/server/business/studio-access";

export const metadata: Metadata = {
  title: "Studio orders",
  robots: { index: false, follow: false },
};

export default function VendorOrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <VendorOrdersContent />
    </Suspense>
  );
}

async function VendorOrdersContent() {
  const [{ vendorId }, { t }] = await Promise.all([
    requireStudioAccess("orders.read", "/vendor/orders"),
    getServerI18n(),
  ]);
  const orders = await listVendorOrders(vendorId);

  return (
    <>
      <StudioPageHead
        title={t("studio.orders")}
        description={t("studio.pages.orders.description")}
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/api/vendor/orders/export">{t("studio.pages.orders.exportCsv")}</Link>
          </Button>
        }
      />

      {orders.length === 0 ? (
        <EmptyState
          icon={<PackageCheck className="size-5" aria-hidden="true" />}
          title={t("studio.pages.orders.emptyTitle")}
          description={t("studio.pages.orders.emptyBody")}
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-mono text-sm font-medium">{order.order.orderNumber}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("studio.pages.orders.forBuyer", {
                      name: order.order.recipientName,
                      date: formatDate(order.createdAt),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <OrderStatusPill status={order.status} />
                  <p className="font-mono text-sm font-medium tabular-nums">
                    {formatMoney(decimalToCents(order.subtotal), order.currency)}
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                {order.items.map((item, index) => (
                  <li key={`${order.id}-${index}`} className="flex flex-wrap justify-between gap-2">
                    <span>
                      {item.productName}{" "}
                      <span className="text-muted-foreground">× {item.quantity}</span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{item.sku}</span>
                  </li>
                ))}
              </ul>
              {order.shipment ? (
                <div className="mt-4 rounded-md bg-surface-muted/60 px-3 py-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{order.shipment.carrier}</span>
                  {" · "}
                  <span className="font-mono">{order.shipment.trackingNumber}</span>
                  {" · "}
                  {t("studio.pages.orders.shippedOn", {
                    date: formatDate(order.shipment.shippedAt),
                  })}
                  {order.shipment.deliveredAt
                    ? ` · ${t("studio.pages.orders.deliveredOn", {
                        date: formatDate(order.shipment.deliveredAt),
                      })}`
                    : ""}
                  {order.shipment.trackingUrl ? (
                    <a
                      href={order.shipment.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-1 font-medium text-accent underline-offset-4 hover:underline"
                    >
                      {t("studio.pages.orders.openTracking")}
                    </a>
                  ) : null}
                </div>
              ) : null}
              <div className="mt-4 border-t border-border pt-4">
                <OrderStatusForm orderId={order.id} status={order.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function OrdersSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <div className="mb-5">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="mt-2 h-3.5 w-80 max-w-full" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-48 w-full rounded-xl" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
