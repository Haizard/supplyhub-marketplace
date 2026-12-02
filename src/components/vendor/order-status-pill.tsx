"use client";

import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_TONES } from "@/features/checkout/status";
import type { OrderStatus } from "@/generated/prisma/enums";
import { useT } from "@/i18n/client";

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const t = useT();

  return (
    <Badge
      tone={ORDER_STATUS_TONES[status]}
      className="rounded-full font-sans text-[0.625rem] font-medium tracking-normal normal-case"
    >
      {t(`account.enums.orderStatus.${status}`)}
    </Badge>
  );
}
