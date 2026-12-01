import { SkipLink } from "@/components/storefront/skip-link";
import { ToasterProvider } from "@/components/ui/toaster";

/**
 * The back office is an operating console, not a shopping surface: it gets the
 * skip link and toast host, but no storefront header, cart, or buyer bottom bar.
 */
export default function BackOfficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToasterProvider>
      <SkipLink />
      {children}
    </ToasterProvider>
  );
}
