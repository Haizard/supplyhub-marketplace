import type { Metadata } from "next";

import { AgricultureAssistantForm } from "@/components/agriculture/assistant-form";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { Badge } from "@/components/ui/badge";
import { isFeatureEnabled } from "@/features/flags/service";
import { listAgricultureAdvice } from "@/features/agriculture/assistant-queries";
import { getFarmerSummary } from "@/features/agriculture/queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Agriculture assistant",
  robots: { index: false, follow: false },
};

export default async function AgricultureAssistantPage() {
  const actor = await requireActor("/agriculture/assistant");
  const [{ t, formatDate }, enabled, farmer, advice] = await Promise.all([
    getServerI18n(),
    isFeatureEnabled("phase11.agricultureNetwork"),
    getFarmerSummary(actor.id),
    listAgricultureAdvice(actor.id),
  ]);
  const copy = (key: string) => t(`agriculture.pages.assistant.${key}`);

  return (
    <div className="space-y-6">
      <ConsolePageHeader title={copy("title")} description={copy("description")} />
      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("agriculture.console.disabled")}
        </p>
      ) : null}

      {farmer ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-medium">{copy("askTitle")}</h2>
          <div className="mt-4">
            <AgricultureAssistantForm />
          </div>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">{copy("registerFirst")}</p>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-medium">{copy("savedTitle")}</h2>
        {advice.map((item) => (
          <article
            key={item.id}
            className="space-y-2 rounded-xl border border-border bg-surface p-5 text-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{item.question}</p>
                <p className="text-xs text-muted-foreground">
                  {item.language.toUpperCase()} ·{" "}
                  {formatDate(item.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </div>
              <Badge tone={item.source === "AI" ? "success" : "neutral"}>{item.source}</Badge>
            </div>
            <p>{item.summary}</p>
            <ul className="space-y-1 text-xs">
              {item.recommendations.map((recommendation, index) => (
                <li key={`${recommendation.topic}-${index}`}>
                  <span className="font-medium">{recommendation.topic}</span> (
                  {recommendation.confidence}%) {recommendation.advice}
                  <span className="text-muted-foreground">
                    {" "}
                    ·{" "}
                    {copy("evidence").replace(
                      "{list}",
                      recommendation.evidence.join(", ") || copy("evidenceNone"),
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {item.caveats.map((caveat, index) => (
              <p key={`${index}-${caveat}`} className="text-xs text-muted-foreground">
                {caveat}
              </p>
            ))}
            {item.note ? <p className="text-xs text-muted-foreground">{item.note}</p> : null}
          </article>
        ))}
        {advice.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("savedEmpty")}</p>
        ) : null}
      </section>
    </div>
  );
}
