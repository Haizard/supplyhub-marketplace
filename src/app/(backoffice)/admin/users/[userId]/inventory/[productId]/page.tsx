import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageShell } from "@/components/storefront/page-shell";
import { InventoryPanel } from "@/components/vendor/inventory-panel";
import { ProductImagesPanel } from "@/components/vendor/product-images-panel";
import { ProductLifecycleActions } from "@/components/vendor/product-lifecycle-actions";
import { ProductStatusBadge } from "@/components/vendor/product-status-badge";
import { StudioProductForm } from "@/components/vendor/studio-product-form";
import { MAX_PRODUCT_IMAGES } from "@/features/catalog/constants";
import { centsToDecimalString } from "@/features/catalog/money";
import { getVendorProduct, listStudioCategoryOptions } from "@/features/catalog/vendor-queries";
import {
  getProductWarehouseBalances,
  listProductTransfers,
  listVendorWarehouses,
} from "@/features/inventory/warehouses";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";
import { getDatabase } from "@/server/db/client";

export const metadata: Metadata = {
  title: "Manage product",
  robots: { index: false, follow: false },
};

const uuidSchema = z.uuid();

export default async function AdminManagedProductPage({
  params,
}: PageProps<"/admin/users/[userId]/inventory/[productId]">) {
  await requireAdmin();
  const [{ userId, productId }, { t }] = await Promise.all([params, getServerI18n()]);
  if (!uuidSchema.safeParse(userId).success || !uuidSchema.safeParse(productId).success) notFound();

  const user = await getDatabase().user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, vendor: { select: { id: true, name: true } } },
  });
  if (!user?.vendor) notFound();

  const [product, categories] = await Promise.all([
    getVendorProduct(user.vendor.id, productId),
    listStudioCategoryOptions(),
  ]);
  if (!product) notFound();

  const [balances, warehouses, transfers] = await Promise.all([
    getProductWarehouseBalances(user.vendor.id, product.id),
    listVendorWarehouses(user.vendor.id),
    listProductTransfers(user.vendor.id, product.id),
  ]);
  const canEdit =
    product.status === "DRAFT" || product.status === "REJECTED" || product.status === "PUBLISHED";

  return (
    <PageShell className="pt-10 sm:pt-14">
      <Link
        href={`/admin/users/${user.id}/inventory`}
        className="text-sm text-accent underline underline-offset-4"
      >
        {t("admin.pages.userStore.backToInventory", { name: user.vendor.name })}
      </Link>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-b border-border pb-6">
        <h1 className="font-display text-4xl font-medium tracking-[-0.04em]">{product.name}</h1>
        <ProductStatusBadge status={product.status} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {t("admin.pages.userStore.managedFor", { name: user.name, email: user.email })}
      </p>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="space-y-8">
          {canEdit ? (
            <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
              <h2 className="font-display text-2xl font-medium">
                {t("admin.pages.userStore.detailsTitle")}
              </h2>
              <div className="mt-6">
                <StudioProductForm
                  categories={categories}
                  adminVendorId={user.vendor.id}
                  product={{
                    id: product.id,
                    name: product.name,
                    slug: product.slug,
                    categoryId: product.categoryId,
                    price: centsToDecimalString(product.priceCents),
                    description: product.description,
                    makerNote: product.makerNote,
                    materials: product.materials,
                    variants: product.variants.map((variant) => ({
                      id: variant.id,
                      name: variant.name,
                      sku: variant.sku,
                      price: centsToDecimalString(variant.priceCents),
                      stock: variant.stock,
                    })),
                  }}
                />
              </div>
            </section>
          ) : null}
          <section className="rounded-xl border border-border bg-surface p-6 sm:p-8">
            <InventoryPanel
              productId={product.id}
              stock={product.stock}
              movements={product.movements}
              canAdjust={product.status !== "ARCHIVED"}
              balances={balances}
              transfers={transfers}
              warehouses={warehouses.map((warehouse) => ({
                id: warehouse.id,
                name: warehouse.name,
                isDefault: warehouse.isDefault,
              }))}
              adminVendorId={user.vendor.id}
            />
          </section>
        </div>
        <aside className="space-y-6">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl font-medium">
              {t("admin.pages.userStore.publishingTitle")}
            </h2>
            <div className="mt-4">
              <ProductLifecycleActions
                productId={product.id}
                status={product.status}
                publicHref={`/products/${product.slug}`}
                imageCount={product.images.length}
                adminVendorId={user.vendor.id}
              />
            </div>
          </section>
          <section className="rounded-xl border border-border bg-surface p-6">
            <ProductImagesPanel
              productId={product.id}
              images={product.images}
              canEdit={canEdit}
              limitReached={product.images.length >= MAX_PRODUCT_IMAGES}
              adminVendorId={user.vendor.id}
            />
          </section>
        </aside>
      </div>
    </PageShell>
  );
}
