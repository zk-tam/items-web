import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import type { AdminUser } from "@/lib/auth/admin";

function AdminNavigation() {
  return (
    <nav aria-label="Admin navigation" className="grid grid-cols-2 items-center gap-x-4 text-sm font-black [&_a]:py-2 lg:flex lg:gap-4">
      <Link href="/admin/artists">Artists</Link>
      <Link href="/admin/items">Items</Link>
      <Link href="/admin/orders">Orders</Link>
      <Link href="/admin/newsletter">Newsletter</Link>
      <Link href="/admin/analytics">Analytics</Link>
      <Link href="/admin/settings">Settings</Link>
      <Link href="/">View site</Link>
      <form action={logoutAction}><button className="border border-items-blue px-3 py-1.5">Log out</button></form>
    </nav>
  );
}

export function AdminHeader({ admin }: { admin: AdminUser }) {
  return (
    <header className="border-b border-items-blue px-4 py-3 sm:px-6 sm:py-5 lg:px-10">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="min-w-0">
          <Link href="/admin" className="text-xl font-black sm:text-2xl">ITEMS ADMIN</Link>
          <p className="break-all text-xs font-bold text-items-blue sm:mt-1">{admin.email}</p>
        </div>
        <details className="group lg:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-button border border-items-lineSoft px-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
            Menu <ChevronDown aria-hidden className="h-4 w-4 group-open:rotate-180" />
          </summary>
          <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-button border border-items-lineSoft bg-[var(--items-surface)] p-3 shadow-md">
            <AdminNavigation />
          </div>
        </details>
        <div className="hidden lg:block"><AdminNavigation /></div>
      </div>
    </header>
  );
}
