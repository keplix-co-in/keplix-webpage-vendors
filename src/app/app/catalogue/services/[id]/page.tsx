"use client";
import { use } from "react";
import { ServiceEditor } from "@/components/ServiceEditor";
export default function EditService({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); return <ServiceEditor id={id} />; }
