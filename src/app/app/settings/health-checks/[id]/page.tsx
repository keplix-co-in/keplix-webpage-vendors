"use client";
import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorNote, Loading } from "@/components/ui";
import { useCan } from "@/hooks/useMe";
import { NoAccess, Page } from "@/components/work";
import { steps } from "@/lib/steps";
import { TemplateEditor } from "../editor";

export default function EditTemplate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const can = useCan();
  const q = useQuery({ queryKey: ["health-template", id], queryFn: () => steps.template(id), enabled: can("garage.edit") });
  if (!can("garage.edit")) return <Page><NoAccess need="Edit health check templates" /></Page>;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorNote error={q.error} />;
  return <TemplateEditor initial={q.data.template} />;
}
