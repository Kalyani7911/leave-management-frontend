"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Session, clearSession, getSession } from "@/lib/api";
import { Avatar } from "@/components/ui";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if (!current && pathname !== "/login") {
      router.replace("/login");
    }
  }, [pathname, router]);

  function signOut() {
    clearSession();
    setSession(null);
    router.push("/login");
  }

  const role = session?.role;
  const links: { href: string; label: string }[] = [];
  if (role === "HR") links.push({ href: "/hr", label: "HR Dashboard" });
  links.push({ href: "/", label: role === "HR" ? "My Dashboard" : "Dashboard" });
  links.push({ href: "/my-leave", label: "Holiday Off" });
  if (role === "MANAGER") links.push({ href: "/manager", label: "Approvals" });
  if (role === "HR") links.push({ href: "/import", label: "Import" });

  const headerColor =
    role === "HR" ? "bg-rose-700" : role === "MANAGER" ? "bg-violet-700" : "bg-brand";

  return (
    <header className={`${headerColor} text-white`}>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
        <Link
          href={role === "HR" ? "/hr" : role === "MANAGER" ? "/manager" : "/"}
          className="flex items-center gap-3 text-lg font-semibold tracking-tight"
        >
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-3.5 w-3.5 rounded-sm bg-sky-300" />
            <span className="h-3.5 w-3.5 rounded-sm bg-violet-300" />
            <span className="h-3.5 w-3.5 rounded-sm bg-rose-300" />
          </span>
          Visdin Time Off Management
        </Link>

        {session && (
          <div className="flex flex-wrap items-center gap-4">
            <nav className="flex flex-wrap gap-1 text-sm font-medium">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-full px-4 py-2 hover:bg-white/15 ${
                    pathname === l.href ? "bg-white/20" : ""
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-3 border-l border-white/25 pl-4">
              <Avatar name={session.name} />
              <div className="hidden text-sm leading-tight sm:block">
                <div className="font-semibold">{session.name}</div>
                <div className="text-white/75">
                  {session.role.charAt(0) + session.role.slice(1).toLowerCase()} ·{" "}
                  {session.employeeCode}
                </div>
              </div>
              <button
                onClick={signOut}
                className="rounded-full border border-white/40 px-4 py-2 text-sm font-medium hover:bg-white/15"
              >
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}