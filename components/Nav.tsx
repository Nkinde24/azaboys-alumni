"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/lib/actions";
import type { SessionUser } from "@/lib/types";

function active(path: string, href: string) {
  if (href === "/admin/members") return path.startsWith("/admin/members");
  return path === href;
}

export function Nav({ user }: { user: SessionUser | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.matchMedia("(min-width: 992px)").matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = "";
    };
  }, [open]);

  const links = user
    ? user.role === "admin"
      ? [
          { href: "/dashboard", label: "Dashboard" },
          { href: "/directory", label: "Directory" },
          { href: "/admin/members", label: "Approvals" },
          { href: "/admin/users", label: "Accounts" },
          { href: "/admin/backup", label: "Backup" },
        ]
      : [
          { href: "/dashboard", label: "Dashboard" },
          { href: "/directory", label: "Directory" },
          { href: "/profile", label: "My Profile" },
        ]
    : [];

  return (
    <header className="navbar">
      <div className="container-main nav-inner">
        <Link className="brand" href={user ? "/dashboard" : "/login"}>
          <span className="brand-mark">AZA</span>
          <span className="brand-name">
            Azaboys Alumni
            <small>Class of 1998–2001</small>
          </span>
        </Link>
        {user && (
          <>
            <button
              type="button"
              className="nav-toggle"
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((value) => !value)}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                {open ? (
                  <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                ) : (
                  <path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                )}
              </svg>
            </button>
            <div className={open ? "nav-panel open" : "nav-panel"}>
              <nav className="nav-links" aria-label="Primary">
                {links.map((link) => (
                  <Link key={link.href} className={active(path, link.href) ? "nav-link active" : "nav-link"} href={link.href}>
                    {link.label}
                  </Link>
                ))}
              </nav>
              <div className="user-menu">
                <div className="user-chip">
                  <span className="avatar">{user.username.slice(0, 1).toUpperCase()}</span>
                  <span>
                    <strong>{user.username}</strong>
                    <small>{user.role}</small>
                  </span>
                </div>
                <Link className="btn btn-sm btn-outline" href="/password">
                  Password
                </Link>
                <form action={logoutAction}>
                  <button className="btn btn-sm btn-primary" type="submit">
                    Log out
                  </button>
                </form>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
