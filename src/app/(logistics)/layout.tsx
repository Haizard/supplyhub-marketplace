import { SkipLink } from "@/components/storefront/skip-link";
import { ToasterProvider } from "@/components/ui/toaster";

/**
 * A logistics company page is either a working console for its members or a
 * public company profile, never a shopping surface. The company layout decides
 * which chrome to draw, so this group only supplies the shared plumbing the
 * storefront used to provide: skip link and a toast host.
 */
export default function LogisticsLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToasterProvider>
      <SkipLink />
      {children}
    </ToasterProvider>
  );
}
