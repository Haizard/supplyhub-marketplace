import type { Metadata } from "next";
import { Building2, Heart, KeyRound, MailCheck, PackageSearch, Store } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SubmitButton } from "@/components/forms/submit-button";
import { BuyerWelcomePanel } from "@/components/storefront/buyer-welcome-panel";
import { PageShell } from "@/components/storefront/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { VendorStatusBadge } from "@/components/vendors/vendor-status-badge";
import {
  resendVerificationAction,
  signOutAction,
  signOutEverywhereAction,
} from "@/features/identity/actions";
import { getAccountProfile } from "@/features/identity/queries";
import { countWishlistItems } from "@/features/wishlist/queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";
import { formatDate } from "@/lib/utils/format-date";
import { initialsFor } from "@/lib/utils/initials";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

function searchParamValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AccountContent({
  searchParams,
}: {
  searchParams: PageProps<"/account">["searchParams"];
}) {
  const actor = await requireActor("/account");
  const [params, profile, wishlistCount, { t }] = await Promise.all([
    searchParams,
    getAccountProfile(actor.id),
    countWishlistItems(actor.id),
    getServerI18n(),
  ]);

  if (!profile) {
    redirect("/sign-in?next=/account");
  }

  const welcome = searchParamValue(params.welcome) === "1";
  const verified = searchParamValue(params.verified) === "1";
  const verification = searchParamValue(params.verification);
  const denied = searchParamValue(params.denied);
  const firstName = profile.name.split(/\s+/)[0] || profile.name;
  const showWelcome = profile.role === "CUSTOMER" && (welcome || !profile.emailVerifiedAt);
  const roleLabel = t(`account.home.role.${profile.role}`);

  return (
    <PageShell className="pt-10 sm:pt-14">
      <div className="flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow text-muted-foreground">{t("account.home.eyebrow")}</p>
          <h1 className="mt-3 font-display text-4xl leading-none font-medium tracking-[-0.04em] text-balance sm:text-5xl">
            {t("account.home.greeting", { name: firstName })}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
            {profile.role === "VENDOR" && profile.vendor
              ? t("account.home.introVendor")
              : t("account.home.introDefault")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="accent">{roleLabel}</Badge>
          <Badge tone={profile.status === "ACTIVE" ? "success" : "danger"}>
            {profile.status === "ACTIVE"
              ? t("account.home.statusActive")
              : t("account.home.statusSuspended")}
          </Badge>
          {profile.emailVerifiedAt ? (
            <Badge tone="neutral">{t("account.home.emailVerifiedBadge")}</Badge>
          ) : null}
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {verified ? <Notice tone="success">{t("account.home.noticeVerified")}</Notice> : null}
        {verification === "sent" ? (
          <Notice tone="success">{t("account.home.noticeSent")}</Notice>
        ) : null}
        {verification === "slow-down" ? (
          <Notice tone="warning">{t("account.home.noticeSlow")}</Notice>
        ) : null}
        {verification === "invalid" ? (
          <Notice tone="warning">{t("account.home.noticeInvalid")}</Notice>
        ) : null}
        {denied === "admin" ? (
          <Notice tone="warning">{t("account.home.noticeDeniedAdmin")}</Notice>
        ) : null}
        {denied === "vendor" ? (
          <Notice tone="warning">{t("account.home.noticeDeniedVendor")}</Notice>
        ) : null}
        {denied === "checkout" ? (
          <Notice tone="warning">{t("account.home.noticeDeniedCheckout")}</Notice>
        ) : null}
        {denied === "studio" ? (
          <Notice tone="warning">{t("account.home.noticeDeniedStudio")}</Notice>
        ) : null}
      </div>

      {showWelcome ? (
        <BuyerWelcomePanel firstName={firstName} emailVerified={Boolean(profile.emailVerifiedAt)} />
      ) : null}

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10">
        <div className="space-y-6">
          <section
            aria-labelledby="account-identity"
            className="rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <h2 id="account-identity" className="eyebrow text-muted-foreground">
              {t("account.home.identityTitle")}
            </h2>
            <div className="mt-5 flex items-center gap-4">
              <span
                aria-hidden="true"
                className="grid size-14 place-items-center rounded-[5px] border border-clay/30 bg-paper font-display text-lg font-semibold text-clay"
              >
                {initialsFor(profile.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-medium tracking-[-0.02em]">
                  {profile.name}
                </p>
                <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
              </div>
            </div>

            <dl className="mt-7 space-y-3.5 border-t border-border pt-6 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">{t("account.home.accountType")}</dt>
                <dd className="font-medium">{roleLabel}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">{t("account.home.phone")}</dt>
                <dd className="font-medium">{profile.phone || t("account.home.phoneEmpty")}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">{t("account.home.memberSince")}</dt>
                <dd className="font-medium">{formatDate(profile.createdAt)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">{t("account.home.emailStatus")}</dt>
                <dd className="font-medium">
                  {profile.emailVerifiedAt
                    ? t("account.home.verified")
                    : t("account.home.unverified")}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="account-orders"
            className="rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="account-orders" className="eyebrow text-muted-foreground">
                  {t("account.home.ordersTitle")}
                </h2>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  {t("account.home.ordersBody")}
                </p>
              </div>
              <PackageSearch
                className="mt-1 size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link href="/account/orders">{t("account.home.viewOrders")}</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/account/installments">{t("account.home.installments")}</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/provider/verification">{t("providers.title")}</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/recommendations">{t("insights.recommendationsNav")}</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/cart">{t("account.home.openCart")}</Link>
              </Button>
            </div>
          </section>

          <section
            aria-labelledby="account-wishlist"
            className="rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="account-wishlist" className="eyebrow text-muted-foreground">
                  {t("wishlist.eyebrow")}
                </h2>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  {t("wishlist.description")}
                </p>
              </div>
              <Heart className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild variant="secondary" size="sm">
                <Link href="/account/wishlist">{t("wishlist.title")}</Link>
              </Button>
              <span className="text-xs text-muted-foreground">
                {wishlistCount === 1
                  ? t("wishlist.countOne")
                  : t("wishlist.count", { count: wishlistCount })}
              </span>
            </div>
          </section>

          <section
            aria-labelledby="account-businesses"
            className="rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="account-businesses" className="eyebrow text-muted-foreground">
                  {t("account.home.businessesTitle")}
                </h2>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  {t("account.home.businessesBody")}
                </p>
              </div>
              <Building2
                className="mt-1 size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link href="/business">{t("account.home.yourBusinesses")}</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/business/new">{t("account.home.registerBusiness")}</Link>
              </Button>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section
            aria-labelledby="account-email"
            className="rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="account-email"
                  className="font-display text-xl font-medium tracking-[-0.02em]"
                >
                  {t("account.home.emailTitle")}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {t("account.home.emailBody")}
                </p>
              </div>
              <MailCheck
                className="mt-1 size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </div>

            {profile.emailVerifiedAt ? (
              <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Badge tone="success">{t("account.home.verified")}</Badge>
                <span>
                  {t("account.home.confirmedAt", { date: formatDate(profile.emailVerifiedAt) })}
                </span>
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                <Notice tone="warning">{t("account.home.emailPendingNotice")}</Notice>
                <form action={resendVerificationAction}>
                  <SubmitButton
                    pendingLabel={t("account.home.sending")}
                    variant="secondary"
                    size="sm"
                    className="w-auto"
                  >
                    {t("account.home.sendVerification")}
                  </SubmitButton>
                </form>
              </div>
            )}
          </section>

          {profile.role === "VENDOR" && profile.vendor ? (
            <section
              aria-labelledby="account-studio"
              className="rounded-xl border border-border bg-surface p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="account-studio"
                    className="font-display text-xl font-medium tracking-[-0.02em]"
                  >
                    {t("account.home.studioTitle")}
                  </h2>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {t("account.home.studioBody")}
                  </p>
                </div>
                <Store className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{profile.vendor.name}</p>
                  <VendorStatusBadge status={profile.vendor.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("account.home.appliedAt", { date: formatDate(profile.vendor.createdAt) })}
                </p>
                <Button asChild variant="secondary" size="sm" className="w-fit">
                  <Link href="/vendor">{t("account.home.openStudio")}</Link>
                </Button>
              </div>
            </section>
          ) : null}

          <section
            aria-labelledby="account-security"
            className="rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="account-security"
                  className="font-display text-xl font-medium tracking-[-0.02em]"
                >
                  {t("account.home.securityTitle")}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {t("account.home.securityBody")}
                </p>
              </div>
              <KeyRound className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link href="/account/security">{t("securitySettings.title")}</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/forgot-password">{t("account.home.resetLink")}</Link>
              </Button>
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-medium">{t("account.home.sessionsTitle")}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {t("account.home.sessionsBody")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={signOutAction}>
                  <SubmitButton
                    pendingLabel={t("account.home.signingOut")}
                    variant="secondary"
                    size="sm"
                    className="w-auto"
                  >
                    {t("account.signOut")}
                  </SubmitButton>
                </form>
                <form action={signOutEverywhereAction}>
                  <SubmitButton
                    pendingLabel={t("account.home.endingSessions")}
                    variant="ghost"
                    size="sm"
                    className="w-auto"
                  >
                    {t("account.home.signOutEverywhere")}
                  </SubmitButton>
                </form>
              </div>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}

// The Suspense fallback cannot await, so it carries no copy: the status role
// plus aria-busy is what a screen reader announces while the page streams in.
function AccountSkeleton() {
  return (
    <PageShell className="pt-10 sm:pt-14">
      <div role="status" aria-busy="true">
        <div className="border-b border-border pb-8">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-4 h-12 w-72 max-w-full" />
          <Skeleton className="mt-4 h-4 w-full max-w-lg" />
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10">
          <Skeleton className="h-72 w-full rounded-xl" />
          <div className="space-y-6">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-52 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </PageShell>
  );
}
