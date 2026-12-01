import Link from "next/link";
import { Suspense } from "react";

import { adminSectionGroups } from "@/components/admin/admin-sections";
import { ConsoleShell } from "@/components/console/console-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { LanguageSwitcher } from "@/i18n/language-switcher";
import { getServerI18n } from "@/i18n/server";
import { canPerformAdminAction } from "@/server/auth/policies";
import { getSessionActor } from "@/server/auth/session";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-8 h-96 w-full max-w-[88rem]" />}>
      <AdminChrome>{children}</AdminChrome>
    </Suspense>
  );
}

/**
 * The back office is its own workspace: same console chrome as the other role
 * consoles, grouped navigation instead of one long strip, and no storefront
 * header, cart, or buyer bottom bar around it.
 *
 * Visitors who cannot use the back office never see its navigation. They get a
 * gate instead of the page, because a redirect thrown by the page's own guard
 * is dropped once this layout has already streamed its shell.
 */
async function AdminChrome({ children }: { children: React.ReactNode }) {
  const [{ t }, actor] = await Promise.all([getServerI18n(), getSessionActor()]);
  const allowed = canPerformAdminAction(actor);

  if (!allowed) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 py-16">
        <div className="rounded-2xl border border-border bg-surface p-8 sm:p-10">
          <p className="eyebrow text-muted-foreground">{t("admin.backOffice")}</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-[-0.03em]">
            {actor ? t("admin.gateDeniedTitle") : t("admin.gateSignedOutTitle")}
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {actor ? t("admin.gateDeniedBody") : t("admin.gateSignedOutBody")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {actor ? (
              <Link
                href="/workspace"
                className="inline-flex h-10 items-center rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                {t("workspace.myDay")}
              </Link>
            ) : (
              <Link
                href="/sign-in?next=%2Fadmin"
                className="inline-flex h-10 items-center rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                {t("auth.signInTitle")}
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-lg border border-border px-5 text-sm font-medium transition-colors hover:bg-surface-muted"
            >
              {t("auth.backToShop")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const groups = adminSectionGroups.map((group) => ({
    key: group.key,
    label: t(`admin.groups.${group.key}`),
    items: group.items.map((item) => ({
      key: item.key,
      label: t(item.labelKey),
      href: item.href,
      iconName: item.iconName,
    })),
  }));

  return (
    <ConsoleShell
      name={actor?.name ?? t("admin.title")}
      meta={t("admin.backOffice")}
      badge={{ label: t("admin.title"), tone: "neutral" }}
      back={{ href: "/", label: t("admin.storefront") }}
      actions={<LanguageSwitcher compact />}
      groups={groups}
      sectionsLabel={t("admin.sections")}
      footnote={t("admin.nav")}
    >
      {children}
    </ConsoleShell>
  );
}
