"use client";

import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { VendorStatus } from "@/generated/prisma/enums";
import { useT } from "@/i18n/client";

const statusTones: Record<VendorStatus, NonNullable<BadgeProps["tone"]>> = {
  PENDING: "clay",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "neutral",
};

export function VendorStatusBadge({
  status,
  className,
}: {
  status: VendorStatus;
  className?: string;
}) {
  const t = useT();

  return (
    <Badge tone={statusTones[status]} className={className}>
      {t(`account.enums.vendorStatus.${status}`)}
    </Badge>
  );
}
