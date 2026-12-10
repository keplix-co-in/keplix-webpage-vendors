"use client";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PartForm } from "@/components/PartForm";
import { Card, PageHeader } from "@/components/ui";

export default function NewPart() {
  const router = useRouter(); const qc = useQueryClient();
  const m = useMutation({ mutationFn: api.createPart, onSuccess: (p) => { void qc.invalidateQueries({ queryKey: ["parts"] }); router.push(`/app/parts/${p.id}`); } });
  return (<><PageHeader title="New part" /><Card><PartForm onSubmit={(b) => m.mutate(b)} pending={m.isPending} error={m.error} /></Card></>);
}
