"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/practice", label: "Practice" },
  { href: "/quiz", label: "Pattern quiz" },
  { href: "/patterns", label: "Patterns" },
  { href: "/desk", label: "Desk list" },
  { href: "/settings", label: "Settings" },
];

export function BottomNav() {
  const path = usePathname() ?? "";
  const active = (href: string) =>
    path === href || path.startsWith(`${href}/`) || (href === "/patterns" && path.startsWith("/cards/"));
  return (
    <nav className="bottom-nav" aria-label="Main menu">
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
