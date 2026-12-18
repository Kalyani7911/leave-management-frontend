"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Session, clearSession, getSession } from "@/lib/api";
import { Avatar } from "@/components/ui";

type NavItem = { href: string; label: string };
type NavGroup = { label: string; items: NavItem[] };
type Entry = NavItem | NavGroup;

function isGroup(entry: Entry): entry is NavGroup {
  return "items" in entry;
}

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if (!current && pathname !== "/login" && pathname !== "/forgot-password") {
      router.replace("/login");
    }
  }, [pathname, router]);

  // close the dropdown when the page changes
  useEffect(() => {
    setOpenGroup(null);
  }, [pathname]);

  // close the dropdown when clicking anywhere else
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function signOut() {
    clearSession();
    setSession(null);
    router.push("/login");
  }

  const role = session?.role;
  const entries: Entry[] = [];

  if (role === "ADMIN") {
    entries.push({ href: "/admin", label: "Admin Dashboard" });
    entries.push({ href: "/", label: "My Dashboard" });
    entries.push({
      label: "Organization",
      items: [
        { href: "/admin/hr-users", label: "HR users" },
        { href: "/settings", label: "Dropdown list details" },
        { href: "/import", label: "Import organizational data" },
      ],
    });
  } else
  if (role === "HR") {
    entries.push({ href: "/hr", label: "HR Dashboard" });
    entries.push({ href: "/", label: "My Dashboard" });
    entries.push({
      label: "Organizational Master Data",
      items: [
        { href: "/settings", label: "Dropdown list details" },
        { href: "/import", label: "Import organizational data" },
      ],
    });
  } else if (role === "MANAGER") {
    entries.push({ href: "/manager", label: "Manager Dashboard" });
    entries.push({ href: "/", label: "My Dashboard" });
    entries.push({ href: "/manager/approvals", label: "Approvals" });
  } else {
    entries.push({ href: "/", label: "Employee Dashboard" });
    
  }

  const headerColor =
    role === "ADMIN" ? "bg-slate-800" : role === "HR" ? "bg-sky-700" : role === "MANAGER" ? "bg-violet-700" : "bg-brand";

  const home = role === "ADMIN" ? "/admin" : role === "HR" ? "/hr" : role === "MANAGER" ? "/manager" : "/";

  return (
    <header className={`${headerColor} text-white`}>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
        <Link href={home} className="flex items-center gap-3 text-lg font-semibold tracking-tight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Visdin logo" className="h-9 w-auto rounded-md bg-white p-1" />
          Visdin Time Off Management
        </Link>

        {session && (
          <div className="flex flex-wrap items-center gap-4">
            <nav ref={navRef} className="flex flex-wrap items-center gap-1 text-sm font-medium">
              {entries.map((entry) => {
                if (!isGroup(entry)) {
                  return (
                    <Link
                      key={entry.href}
                      href={entry.href}
                      className={`rounded-full px-4 py-2 hover:bg-white/15 ${
                        pathname === entry.href ? "bg-white/20" : ""
                      }`}
                    >
                      {entry.label}
                    </Link>
                  );
                }

                const active = entry.items.some((i) => i.href === pathname);
                const open = openGroup === entry.label;
                return (
                  <div key={entry.label} className="relative">
                    <button
                      onClick={() => setOpenGroup(open ? null : entry.label)}
                      aria-expanded={open}
                      className={`flex items-center gap-2 rounded-full px-4 py-2 hover:bg-white/15 ${
                        active || open ? "bg-white/20" : ""
                      }`}
                    >
                      {entry.label}
                      <span aria-hidden="true" className="text-xs">
                        {open ? "▲" : "▼"}
                      </span>
                    </button>
                    {open && (
                      <div className="absolute right-0 top-full z-20 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-surface py-1 text-ink shadow-lg">
                        {entry.items.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`block px-4 py-2.5 text-sm hover:bg-bg ${
                              pathname === item.href ? "font-semibold text-sky-700" : ""
                            }`}
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="flex items-center gap-3 border-l border-white/25 pl-4">
              <Avatar name={session.name} />
              <div className="hidden text-sm leading-tight sm:block">
                <div className="font-semibold">{session.name}</div>
                <div className="text-white/75">
                                    {session.role === "HR" || session.role === "ADMIN"
                    ? session.role === "HR" ? "HR" : "Admin"
                    : session.role.charAt(0) + session.role.slice(1).toLowerCase()}{" "}
                  · {session.employeeCode}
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