"use client";

import { Badge } from "@/components/ui/badge";
import type { ProductStatus } from "@/generated/prisma/enums";
import { useT } from "@/i18n/client";

const statusTones: Record<ProductStatus, "neutral" | "accent" | "clay" | "success" | "danger"> = {
  DRAFT: "neutral",
  PENDING_REVIEW: "clay",
  PUBLISHED: "success",
  REJECTED: "danger",
  ARCHIVED: "neutral",
};

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const t = useT();

  return <Badge tone={statusTones[status]}>{t(`account.enums.productStatus.${status}`)}</Badge>;
}
