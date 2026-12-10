"use client";
import { use } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PartForm } from "@/components/PartForm";
import { Card, ErrorNote, Loading, PageHeader } from "@/components/ui";

export default function EditPart({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["part", id], queryFn: () => api.part(id) });
  const m = useMutation({ mutationFn: (b: Parameters<typeof api.updatePart>[1]) => api.updatePart(id, b), onSuccess: () => { void qc.invalidateQueries({ queryKey: ["part", id] }); void qc.invalidateQueries({ queryKey: ["parts"] }); router.push(`/app/parts/${id}`); } });
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorNote error={q.error ?? new Error("Part not found")} />;
  return (<><PageHeader title={`Edit ${q.data.part.name}`} /><Card><PartForm part={q.data.part} onSubmit={(b) => m.mutate(b)} pending={m.isPending} error={m.error} /></Card></>);
}
