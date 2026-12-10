"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMe } from "@/hooks/useMe";
import { groupedNav } from "@/lib/permissions";
import { signOut } from "@/lib/session";
import { Button, Card, PageHeader } from "@/components/ui";

export default function More() {
  const { data } = useMe();
  const router = useRouter();
  return (
    <>
      <PageHeader title="More" />
      {groupedNav(data?.permissions).map((g) => (
        <section key={g.group} aria-label={g.group} className="mb-3">
          <h2 className="mb-1 px-1 text-xs font-semibold uppercase tracking-wider text-muted">{g.group}</h2>
          <Card className="flex flex-col divide-y divide-line p-0">
            {g.items.map((n) => <Link key={n.href} href={n.href} className="px-4 py-3">{n.label}</Link>)}
          </Card>
        </section>
      ))}
      <Button variant="ghost" className="mt-4" onClick={async () => { await signOut(); router.replace("/login"); }}>Log out</Button>
    </>
  );
}
