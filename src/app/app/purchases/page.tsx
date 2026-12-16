"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import BuyParts from "./new/page";
import Suppliers from "../suppliers/page";
import { Loading } from "@/components/ui";
import { useCan } from "@/hooks/useMe";

/** One page for buying (owner 2026-12-16): the supplier's bill on top, suppliers and what is owed under it. */
function Purchases() {
  const can = useCan(); const sp = useSearchParams();
  return (
    <>
      {/* keyed so "New bill" on a supplier below starts the form with that supplier */}
      <BuyParts key={`${sp.get("supplierId") ?? ""}-${sp.get("partId") ?? ""}`} />
      {can("suppliers.view") && <Suppliers />}
    </>
  );
}
export default function PurchasesPage() { return <Suspense fallback={<Loading />}><Purchases /></Suspense>; }
