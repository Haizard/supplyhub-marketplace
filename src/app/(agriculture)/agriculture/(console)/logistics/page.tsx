import type { Metadata } from "next";

import {
  AgriculturalDeliveryForm,
  CentreForm,
  IntakeDecisionForm,
  IntakeForm,
  StorageBookingForm,
  StorageDecisionForm,
  StorageFacilityForm,
} from "@/components/agriculture/logistics-forms";
import { ConsolePageHeader } from "@/components/console/console-ui";
import { isFeatureEnabled } from "@/features/flags/service";
import { getFarmerSummary } from "@/features/agriculture/queries";
import { getSupplierProfile } from "@/features/agriculture/supplier-queries";
import {
  listAgriculturalDeliveries,
  listCollectionCentres,
  listEligibleLogisticsCompanies,
  listIntakes,
  listOperatorIntakes,
  listStorageBookings,
  listStorageFacilities,
} from "@/features/agriculture/logistics-queries";
import { getServerI18n } from "@/i18n/server";
import { requireActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Agricultural logistics",
  robots: { index: false, follow: false },
};

export default async function AgriculturalLogisticsPage() {
  const actor = await requireActor("/agriculture/logistics");
  const [enabled, { t }, farmer, supplier] = await Promise.all([
    isFeatureEnabled("phase11.agricultureNetwork"),
    getServerI18n(),
    getFarmerSummary(actor.id),
    getSupplierProfile(actor.id),
  ]);
  const [companies, centres, facilities] = await Promise.all([
    listEligibleLogisticsCompanies(),
    listCollectionCentres(),
    listStorageFacilities(),
  ]);
  const deliveries = farmer ? await listAgriculturalDeliveries(farmer.id) : [];
  const farmerIntakes = farmer ? await listIntakes({ farmerId: farmer.id }) : [];
  const operatorIntakes = farmer ? await listOperatorIntakes(farmer.id) : [];
  const bookings = farmer ? await listStorageBookings({ farmerId: farmer.id }) : [];
  const supplierBookings = supplier
    ? await listStorageBookings({ facilitySupplierId: supplier.id })
    : [];
  const copy = (key: string) => t(`agriculture.pages.logistics.${key}`);

  return (
    <div className="space-y-6">
      <ConsolePageHeader title={copy("title")} description={copy("description")} />
      {!enabled ? (
        <p className="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
          {t("agriculture.console.disabled")}
        </p>
      ) : null}

      {farmer ? <CentreForm /> : null}
      {supplier && supplier.verificationStatus === "VERIFIED" ? <StorageFacilityForm /> : null}

      {farmer && companies.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-medium">{copy("collectionTitle")}</h2>
          <div className="mt-4">
            <AgriculturalDeliveryForm
              companies={companies}
              centres={centres.map((centre) => ({ id: centre.id, name: centre.name }))}
              facilities={facilities.map((facility) => ({ id: facility.id, name: facility.name }))}
            />
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="font-display text-lg font-medium">{copy("deliveriesTitle")}</h2>
        {deliveries.map((delivery) => (
          <p key={delivery.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            {delivery.requestNumber} · {delivery.cargoType} · {delivery.direction} ·{" "}
            {delivery.quantity} {delivery.unit}
            <span className="block text-xs text-muted-foreground">
              {copy("requestLine")
                .replace("{status}", delivery.requestStatus)
                .replace("{job}", delivery.jobStatus ?? copy("notAssigned"))}
              {delivery.driverName
                ? ` · ${copy("driverLine").replace("{name}", delivery.driverName)}`
                : ""}
            </span>
          </p>
        ))}
        {deliveries.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("deliveriesEmpty")}</p>
        ) : null}
      </section>

      {farmer && centres.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-medium">{copy("intakeTitle")}</h2>
          <div className="mt-4">
            <IntakeForm centres={centres.map((centre) => ({ id: centre.id, name: centre.name }))} />
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="font-display text-lg font-medium">{copy("intakesTitle")}</h2>
        {[...farmerIntakes, ...operatorIntakes].map((intake) => (
          <div key={intake.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <p>
              {intake.centreName} · {intake.farmerName} ·{" "}
              {copy("weighed").replace("{kg}", String(intake.weighedKg))} ·{" "}
              {copy("rejected").replace("{kg}", String(intake.rejectedKg))} · {intake.status}
            </p>
            <IntakeDecisionForm intakeId={intake.id} status={intake.status} />
          </div>
        ))}
        {farmerIntakes.length === 0 && operatorIntakes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("intakesEmpty")}</p>
        ) : null}
      </section>

      {farmer && facilities.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-medium">{copy("storageTitle")}</h2>
          <div className="mt-4">
            <StorageBookingForm
              facilities={facilities.map((facility) => ({ id: facility.id, name: facility.name }))}
            />
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="font-display text-lg font-medium">{copy("bookingsTitle")}</h2>
        {[...bookings, ...supplierBookings].map((booking) => (
          <div key={booking.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <p>
              {copy("bookingLine")
                .replace("{facility}", booking.facilityName)
                .replace("{kg}", String(booking.quantityKg))
                .replace("{status}", booking.status)}
            </p>
            <StorageDecisionForm bookingId={booking.id} status={booking.status} />
          </div>
        ))}
        {bookings.length === 0 && supplierBookings.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy("bookingsEmpty")}</p>
        ) : null}
      </section>
    </div>
  );
}
