import type { Metadata } from "next";

import { VerifyFarmerForm } from "@/components/agriculture/forms";
import { VerifySupplierForm } from "@/components/agriculture/supplier-forms";
import { PageShell } from "@/components/storefront/page-shell";
import { listPendingFarmers } from "@/features/agriculture/queries";
import { listPendingSuppliers } from "@/features/agriculture/supplier-queries";
import { isFeatureEnabled } from "@/features/flags/service";
import { getServerI18n } from "@/i18n/server";
import { requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Agriculture verification",
  robots: { index: false, follow: false },
};

export default async function AdminAgriculturePage() {
  const [, enabled, farmers, suppliers, { t }] = await Promise.all([
    requireAdmin(),
    isFeatureEnabled("phase11.agricultureNetwork"),
    listPendingFarmers(),
    listPendingSuppliers(),
    getServerI18n(),
  ]);

  return (
    <PageShell className="space-y-6 py-8">
      <header>
        <h1 className="font-display text-3xl tracking-tight">
          {t("admin.pages.agriculture.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("admin.pages.agriculture.intro")}</p>
      </header>
      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("admin.pages.agriculture.disabled")}
        </p>
      ) : null}
      {farmers.map((farmer) => (
        <article
          key={farmer.id}
          className="space-y-2 rounded-xl border border-border bg-surface p-5 text-sm"
        >
          <p className="font-medium">
            {farmer.name} · {farmer.email}
          </p>
          <p className="text-xs text-muted-foreground">
            {[farmer.region, farmer.district].filter(Boolean).join(", ") ||
              t("admin.pages.agriculture.locationMissing")}
          </p>
          <VerifyFarmerForm farmerId={farmer.id} />
        </article>
      ))}
      {farmers.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("admin.pages.agriculture.noFarmers")}</p>
      ) : null}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">
          {t("admin.pages.agriculture.suppliersTitle")}
        </h2>
        {suppliers.map((supplier) => (
          <article
            key={supplier.id}
            className="space-y-2 rounded-xl border border-border bg-surface p-5 text-sm"
          >
            <p className="font-medium">
              {supplier.businessName} · {supplier.type}
            </p>
            <p className="text-xs text-muted-foreground">
              {supplier.name} · {supplier.email}
            </p>
            <VerifySupplierForm supplierId={supplier.id} />
          </article>
        ))}
        {suppliers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("admin.pages.agriculture.noSuppliers")}
          </p>
        ) : null}
      </section>
    </PageShell>
  );
}
