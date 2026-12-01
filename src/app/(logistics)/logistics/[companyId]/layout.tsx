import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { CompanyConsole } from "@/components/logistics/console-shell";
import { Wordmark } from "@/components/storefront/wordmark";
import { Skeleton } from "@/components/ui/skeleton";
import { getLogisticsCompany } from "@/features/logistics-companies/queries";
import { LanguageSwitcher } from "@/i18n/language-switcher";
import { getServerI18n } from "@/i18n/server";
import { tryLogisticsAccess } from "@/server/logistics/access";

const uuidSchema = z.uuid();

export default function LogisticsCompanyLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ companyId: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-8 h-96 w-full max-w-[88rem]" />}>
      <CompanyChrome params={params}>{children}</CompanyChrome>
    </Suspense>
  );
}

/**
 * Members get the management console around every company page. Everyone else
 * (buyers, signed-out visitors, other companies) gets the public company
 * profile under a slim bar, because the same URL serves both audiences and
 * neither should wear the shop header, cart, or buyer bottom bar.
 */
async function CompanyChrome({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  if (!uuidSchema.safeParse(companyId).success) return <>{children}</>;

  const [company, access] = await Promise.all([
    getLogisticsCompany(companyId),
    tryLogisticsAccess(companyId),
  ]);
  if (!company) return <>{children}</>;

  if (access) return <CompanyConsole company={company}>{children}</CompanyConsole>;

  return <PublicCompanyChrome>{children}</PublicCompanyChrome>;
}

/** The bar above a public company profile: back to the network, and a locale. */
async function PublicCompanyChrome({ children }: { children: React.ReactNode }) {
  const { t } = await getServerI18n();

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-[1100px] items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            aria-label="SupplyHub home"
            className="inline-flex shrink-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
          >
            <Wordmark compact />
          </Link>

          <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:block" />

          <Link
            href="/logistics"
            className="inline-flex items-center gap-1 rounded text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            {t("logistics.public.back")}
          </Link>

          <div className="ml-auto">
            <LanguageSwitcher compact />
          </div>
        </div>
      </div>

      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
