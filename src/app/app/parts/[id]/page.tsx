"use client";
import { use } from "react";
import { PartPage } from "@/components/stock/PartPage";
export default function Part({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); return <PartPage id={id} />; }
