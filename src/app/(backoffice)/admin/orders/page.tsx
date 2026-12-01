import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageShell } from "@/components/storefront/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PagedNav } from "@/components/ui/paged-nav";
import { Select } from "@/components/ui/select";
import { parseEnumParam, parseSearchTerm, searchParamValue } from "@/features/admin/filters";
import { listAdminOrders } from "@/features/admin/queries";
import { decimalToCents, formatMoney } from "@/features/catalog/money";
import { ORDER_STATUS_LABELS } from "@/features/checkout/status";
import type { OrderStatus } from "@/generated/prisma/enums";
import { getServerI18n } from "@/i18n/server";
import { formatDate } from "@/lib/utils/format-date";
import { pageCount, parsePage } from "@/lib/utils/pagination";
import { requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Orders", robots: { index: false, follow: false } };

const statuses = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

function statusKey(status: OrderStatus): string {
  return `admin.pages.orders.status.${status.toLowerCase()}`;
}

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense
      fallback={
        <PageShell className="pt-12" role="status" aria-busy="true">
          <div className="h-10 w-64 animate-pulse rounded-md bg-surface-muted" />
        </PageShell>
      }
    >
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OrdersContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/orders">["searchParams"];
}) {
  const [, params, { t }] = await Promise.all([requireAdmin(), searchParams, getServerI18n()]);
  const status = parseEnumParam(params.status, statuses);
  const search = parseSearchTerm(params.q);
  const page = parsePage(searchParamValue(params.page));
  const { total, orders, page: currentPage } = await listAdminOrders({ page, status, search });
  const pages = pageCount(total);
  const filterParams = { status, q: search };

  return (
    <PageShell className="pt-10 sm:pt-14">
      <p className="eyebrow text-muted-foreground">{t("admin.eyebrow")}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-[-0.04em]">
            {t("admin.ordersTitle")}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {t("admin.ordersIntro", { count: total.toLocaleString() })}
          </p>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link
            href={`/api/admin/orders/export?${new URLSearchParams({ ...(status ? { status } : {}), ...(search ? { q: search } : {}) }).toString()}`}
          >
            {t("admin.pages.orders.export")}
          </Link>
        </Button>
      </div>
      <form
        action="/admin/orders"
        className="mt-7 grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-[minmax(0,1fr)_14rem_auto] md:items-end"
      >
        <label className="grid gap-2 text-sm">
          {t("admin.pages.orders.searchLabel")}
          <Input name="q" defaultValue={search} maxLength={80} />
        </label>
        <label className="grid gap-2 text-sm">
          {t("admin.pages.orders.statusLabel")}
          <Select name="status" defaultValue={status ?? ""}>
            <option value="">{t("admin.pages.orders.allStatuses")}</option>
            {statuses.map((value) => (
              <option key={value} value={value}>
                {t(statusKey(value))}
              </option>
            ))}
          </Select>
        </label>
        <Button type="submit" size="sm">
          {t("admin.pages.common.filter")}
        </Button>
      </form>
      <ul className="mt-6 space-y-3">
        {orders.map((order) => (
          <li key={order.id} className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-mono text-sm font-medium">{order.orderNumber}</h2>
                <p className="mt-1 text-xs break-all text-muted-foreground">
                  {order.customer.name} · {order.customer.email}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium">
                  {formatMoney(decimalToCents(order.total), order.currency)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t(statusKey(order.status))} · {formatDate(order.placedAt)}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {order.vendorOrders.map((vendor, index) => (
                <span
                  key={`${order.id}-${index}`}
                  className="rounded-full bg-surface-muted px-3 py-1 text-xs"
                >
                  {vendor.vendor.name}: {t(statusKey(vendor.status))}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {orders.length === 0 ? (
        <p className="mt-6 rounded-xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          {t("admin.pages.orders.empty")}
        </p>
      ) : null}
      <PagedNav
        pathname="/admin/orders"
        params={filterParams}
        page={currentPage}
        pageCount={pages}
      />
    </PageShell>
  );
}
