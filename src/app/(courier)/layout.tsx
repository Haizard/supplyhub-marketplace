import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { SkipLink } from "@/components/storefront/skip-link";
import { Wordmark } from "@/components/storefront/wordmark";
import { ToasterProvider } from "@/components/ui/toaster";
import { LanguageSwitcher } from "@/i18n/language-switcher";
import { getServerI18n } from "@/i18n/server";

// The courier shell is per-request (session and locale), so it blocks instead of
// forcing a static prerender.
export const instant = false;

/**
 * The courier studio is a working screen for one person, so it gets a slim bar
 * with a real way back to the workspace instead of the shopping chrome.
 */
export default async function CourierLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getServerI18n();

  return (
    <ToasterProvider>
      <SkipLink />
      <div className="flex min-h-dvh flex-col bg-background">
        <div className="border-b border-border bg-surface">
          <div className="mx-auto flex w-full max-w-[1000px] items-center gap-3 px-4 py-3 sm:px-6">
            <Link
              href="/"
              aria-label="SupplyHub home"
              className="inline-flex shrink-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
            >
              <Wordmark compact />
            </Link>

            <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:block" />

            <Link
              href="/workspace"
              className="inline-flex items-center gap-1 rounded text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              {t("courier.backToWorkspace")}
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
    </ToasterProvider>
  );
}
