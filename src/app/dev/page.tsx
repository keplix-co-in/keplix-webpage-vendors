import Link from 'next/link';
import { notFound } from 'next/navigation';

// Dev-only index of every page, so the owner can click through them all.
// Returns 404 in production builds. Pages with [id] need a real id from the DB,
// so they are listed with a hint instead of a link.
const groups: { title: string; pages: string[] }[] = [
  { title: 'Public', pages: ['/', '/pricing', '/login', '/signup', '/join/[token]', '/pay/[billId]'] },
  { title: 'Daily work', pages: ['/app', '/app/today', '/app/jobs', '/app/jobs/new', '/app/jobs/[id]', '/app/appointments', '/app/more', '/app/search', '/app/notifications', '/app/help'] },
  { title: 'Money', pages: ['/app/bills', '/app/bills/[id]', '/app/payments', '/app/cash', '/app/udhaar', '/app/daybook', '/app/expenses'] },
  { title: 'Customers', pages: ['/app/customers', '/app/customers/[id]'] },
  { title: 'Stock', pages: ['/app/parts', '/app/parts/new', '/app/parts/[id]', '/app/parts/[id]/edit', '/app/valuation', '/app/suppliers', '/app/suppliers/[id]', '/app/purchases', '/app/purchases/new', '/app/purchases/[id]'] },
  { title: 'Reports', pages: ['/app/reports', '/app/reports/sales', '/app/reports/parts', '/app/reports/expenses', '/app/reports/udhaar'] },
  { title: 'Team & settings', pages: ['/app/staff', '/app/attendance', '/app/settings/garage', '/app/settings/roles', '/app/audit'] },
];

export default function DevPages() {
  if (process.env.NODE_ENV === 'production') notFound();
  const total = groups.reduce((n, g) => n + g.pages.length, 0);
  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>All pages ({total})</h1>
      <p style={{ color: '#666', marginBottom: 16 }}>
        Dev only. Pages under /app need you to be signed in. Pages with [id] need a real id — open them from their list page.
      </p>
      {groups.map((g) => (
        <section key={g.title} style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, borderBottom: '1px solid #ddd', paddingBottom: 4 }}>{g.title}</h2>
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 6, marginTop: 8 }}>
            {g.pages.map((p) => (
              <li key={p}>
                {p.includes('[') ? (
                  <span style={{ color: '#999' }}>{p} <small>(needs id)</small></span>
                ) : (
                  <Link href={p} style={{ color: '#6d28d9' }}>{p}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
