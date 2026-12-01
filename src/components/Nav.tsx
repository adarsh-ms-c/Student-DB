"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/students/", label: "Students" },
  { href: "/analytics/", label: "Analytics" },
];

export function Nav() {
  const pathname = usePathname() || "/";
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-700 text-sm font-bold text-white shadow-sm">SD</div>
          <div>
            <div className="text-lg font-semibold tracking-tight text-slate-900">Students Database</div>
            <div className="text-xs text-slate-500">Records, performance, and analytics</div>
          </div>
        </div>
        <nav className="flex flex-wrap gap-2">
          {links.map((l) => {
            const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href));
            return (
              <Link key={l.href} href={l.href} className={cn("rounded-lg px-3 py-2 text-sm font-medium transition", active ? "bg-teal-700 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")}>
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
