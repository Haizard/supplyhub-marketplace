import type { Metadata } from "next";

import { InputPurchaseForm } from "@/components/agriculture/supplier-forms";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { isFeatureEnabled } from "@/features/flags/service";
import { listPublishedInputs } from "@/features/agriculture/supplier-queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Agricultural inputs",
  robots: { index: false, follow: false },
};

export default async function AgriculturalInputsPage() {
  await requireActor("/agriculture/inputs");
  const [enabled, { t }, inputs] = await Promise.all([
    isFeatureEnabled("phase11.agricultureNetwork"),
    getServerI18n(),
    listPublishedInputs(),
  ]);
  const copy = (key: string) => t(`agriculture.pages.inputs.${key}`);

  return (
    <div className="space-y-6">
      <ConsolePageHeader title={copy("title")} description={copy("description")} />
      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("agriculture.console.disabled")}
        </p>
      ) : null}
      {inputs.map((input) => (
        <article
          key={input.id}
          className="space-y-2 rounded-xl border border-border bg-surface p-5 text-sm"
        >
          <p className="font-medium">
            {input.name} · {input.category.replaceAll("_", " ")}
          </p>
          <p className="text-xs text-muted-foreground">
            {input.quantity} {input.unit} @ {input.pricePerUnit} {input.currency} ·{" "}
            {copy("minimum")
              .replace("{quantity}", String(input.minimumOrder))
              .replace("{unit}", input.unit)}
          </p>
          <p className="text-xs text-muted-foreground">
            {copy("seller")
              .replace("{name}", input.supplierName)
              .replace("{status}", input.verificationStatus)}
            {input.treatmentStatus ? ` · ${input.treatmentStatus}` : ""}
            {input.registrationRef
              ? ` · ${copy("registered").replace("{reference}", input.registrationRef)}`
              : ""}
            {input.organicClaim ? ` · ${copy("organic")}` : ""}
          </p>
          <InputPurchaseForm inputId={input.id} />
        </article>
      ))}
      {inputs.length === 0 ? (
        <p className="text-sm text-muted-foreground">{copy("empty")}</p>
      ) : null}
    </div>
  );
}
