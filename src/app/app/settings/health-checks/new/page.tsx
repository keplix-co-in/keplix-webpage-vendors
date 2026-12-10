"use client";
import { useCan } from "@/hooks/useMe";
import { NoAccess, Page } from "@/components/work";
import { TemplateEditor } from "../editor";

export default function NewTemplate() {
  const can = useCan();
  if (!can("garage.edit")) return <Page><NoAccess need="Edit health check templates" /></Page>;
  return <TemplateEditor />;
}
