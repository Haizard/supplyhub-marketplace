export interface AdminSection {
  key: string;
  /** Dictionary key for the destination label. */
  labelKey: string;
  href: string;
  /** Name in `consoleIcons`; components cannot cross the RSC boundary. */
  iconName: string;
}

export interface AdminSectionGroup {
  key: string;
  items: AdminSection[];
}

/**
 * The back office follows the work: run the marketplace, keep the money
 * straight, hold the trust checks, curate the catalog, and operate the platform.
 * Twenty-one destinations are readable only when they are grouped like this.
 */
export const adminSectionGroups: AdminSectionGroup[] = [
  {
    key: "operations",
    items: [
      {
        key: "overview",
        labelKey: "admin.overview",
        href: "/admin",
        iconName: "layoutDashboard",
      },
      { key: "orders", labelKey: "admin.orders", href: "/admin/orders", iconName: "receiptText" },
      { key: "delivery", labelKey: "admin.delivery", href: "/admin/delivery", iconName: "truck" },
      {
        key: "logistics",
        labelKey: "admin.logistics",
        href: "/admin/logistics",
        iconName: "route",
      },
      {
        key: "logistics-marketplace",
        labelKey: "admin.logisticsMarketplace",
        href: "/admin/logistics-marketplace",
        iconName: "packageCheck",
      },
    ],
  },
  {
    key: "money",
    items: [
      { key: "payments", labelKey: "admin.payments", href: "/admin/payments", iconName: "wallet" },
      {
        key: "payouts",
        labelKey: "admin.payouts",
        href: "/admin/payouts",
        iconName: "receiptText",
      },
      {
        key: "reconciliation",
        labelKey: "admin.reconciliation",
        href: "/admin/reconciliation",
        iconName: "activity",
      },
      {
        key: "promotions",
        labelKey: "admin.promotions",
        href: "/admin/promotions",
        iconName: "gauge",
      },
      {
        key: "coupons",
        labelKey: "admin.discountCodes",
        href: "/admin/coupons",
        iconName: "store",
      },
      {
        key: "subscriptions",
        labelKey: "subscriptions.navLabel",
        href: "/admin/subscriptions",
        iconName: "fileText",
      },
    ],
  },
  {
    key: "trust",
    items: [
      { key: "vendors", labelKey: "admin.vendors", href: "/admin/vendors", iconName: "store" },
      {
        key: "verification",
        labelKey: "admin.verification",
        href: "/admin/verification",
        iconName: "shieldCheck",
      },
      {
        key: "providers",
        labelKey: "admin.providers",
        href: "/admin/providers",
        iconName: "users",
      },
      {
        key: "disputes",
        labelKey: "admin.disputes",
        href: "/admin/disputes",
        iconName: "handshake",
      },
      { key: "users", labelKey: "admin.users", href: "/admin/users", iconName: "userRound" },
      { key: "audit", labelKey: "admin.audit", href: "/admin/audit", iconName: "clipboardList" },
    ],
  },
  {
    key: "catalog",
    items: [
      { key: "products", labelKey: "admin.catalog", href: "/admin/products", iconName: "package" },
      {
        key: "categories",
        labelKey: "admin.departments",
        href: "/admin/categories",
        iconName: "layers",
      },
    ],
  },
  {
    key: "platform",
    items: [
      {
        key: "feature-flags",
        labelKey: "admin.featureFlags",
        href: "/admin/feature-flags",
        iconName: "settings",
      },
      { key: "outbox", labelKey: "admin.outbox", href: "/admin/outbox", iconName: "plug" },
      {
        key: "analytics",
        labelKey: "admin.analytics",
        href: "/admin/analytics",
        iconName: "gauge",
      },
    ],
  },
];
