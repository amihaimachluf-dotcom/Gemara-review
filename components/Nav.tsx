"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "בית" },
  { href: "/choose", label: "בחירת חומר" },
  { href: "/session", label: "חזרה" },
  { href: "/progress", label: "התקדמות" },
  { href: "/settings", label: "מקורות והגדרות" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <header className="cover-band no-print">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <span className="medallion font-display" style={{ width: 34, height: 34, fontSize: 17 }} aria-hidden="true">ח</span>
          <span className="font-display">חזרה יומית</span>
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
              className={pathname === l.href ? "nav-active" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
