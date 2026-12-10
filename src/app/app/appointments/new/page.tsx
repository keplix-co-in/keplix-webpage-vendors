"use client";
import { useRouter } from "next/navigation";
import { useCan, useMe } from "@/hooks/useMe";
import { ALink, FormSection, NoAccess, Page, TitleBlock } from "@/components/work";
import { ApptForm } from "@/components/work/ApptForm";
import { todayIST } from "@/lib/dates";

export default function NewAppointmentPage() {
  const can = useCan(); const router = useRouter(); const { data: me } = useMe();
  if (!can("appointments.manage")) return <Page><NoAccess need="Book appointments" role={me?.role.name} person={me?.user.name} /></Page>;
  return (
    <Page>
      <TitleBlock title="New appointment" subtitle="Book a slot for a customer.">
        <ALink href="/app/appointments">Back to appointments</ALink>
      </TitleBlock>
      <FormSection title="Customer, service and time" className="max-w-2xl"><ApptForm date={todayIST()} idp="an" onDone={() => router.push("/app/appointments")} /></FormSection>
      <p className="m-0 text-[13px] text-muted">Owner and Manager can book. Mechanics and Accountants do not book appointments.</p>
    </Page>
  );
}
