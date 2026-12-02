import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { CompanyProfileForm } from "@/components/logistics/company-profile-form";
import { Skeleton } from "@/components/ui/skeleton";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import { getServerI18n } from "@/i18n/server";
import { requireLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export const metadata: Metadata = {
  title: "Company profile",
  robots: { index: false, follow: false },
};

export default function EditCompanyPage({ params }: { params: Promise<{ companyId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96" />}>
      <EditCompanyContent params={params} />
    </Suspense>
  );
}

async function EditCompanyContent({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params;
  if (!uuidSchema.safeParse(companyId).success) notFound();
  const [access, { t }] = await Promise.all([
    requireLogisticsAccess("logistics.company.read", companyId, `/logistics/${companyId}/edit`),
    getServerI18n(),
  ]);
  const company = await getLogisticsCompany(companyId);
  if (!company) notFound();

  const canManage =
    access.permissions.has("*") || access.permissions.has("logistics.company.update");

  return (
    <div className="space-y-6">
      <ConsolePageHeader
        title={t("logistics.pages.edit.title")}
        description={t("logistics.pages.edit.description")}
      />

      {canManage ? (
        <div className="max-w-2xl rounded-xl border border-border bg-surface p-6">
          <CompanyProfileForm
            company={{
              id: company.id,
              name: company.name,
              slug: company.slug,
              description: company.description,
              city: company.city,
              coverImageUrl: company.coverImageUrl,
            }}
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("logistics.pages.edit.noPermission")}</p>
      )}
    </div>
  );
}
