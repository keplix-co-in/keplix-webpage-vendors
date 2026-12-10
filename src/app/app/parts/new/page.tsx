"use client";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PartForm } from "@/components/PartForm";

export default function NewPart() {
  const router = useRouter(); const qc = useQueryClient();
  const m = useMutation({ mutationFn: ({ b }: { b: Parameters<typeof api.createPart>[0]; then?: "bill" }) => api.createPart(b), onSuccess: (p, v) => { void qc.invalidateQueries({ queryKey: ["parts"] }); router.push(v.then === "bill" ? `/app/purchases/new?partId=${p.id}` : `/app/parts/${p.id}`); } });
  return <PartForm onSubmit={(b, then) => m.mutate({ b, then })} pending={m.isPending} error={m.error} />;
}
