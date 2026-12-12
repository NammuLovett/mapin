"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/mapa", label: "Mapa", icon: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" },
  { href: "/cartilla", label: "Cartilla", icon: "M12 2l3 6.5 7 .8-5.2 4.7 1.5 7L12 17.5 5.7 21l1.5-7L2 9.3l7-.8z" },
  { href: "/planes", label: "Planes", icon: "M4 5h16v15H4zM4 9h16M8 3v4m8-4v4" },
  { href: "/consejos", label: "Consejos", icon: "M4 5h16v11H9l-5 4z" },
];

export function BottomNav() {
  const path = usePathname();
  if (path.startsWith("/q/")) return null;
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 bg-papel pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgb(20_44_134/0.12)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 py-1.5">
        {items.map((it) => {
          const active = path === it.href || path.startsWith(it.href + "/");
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[13px] font-bold transition-colors duration-150 ${active ? "bg-estrecho text-papel" : "text-tinta"}`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={it.icon} />
                </svg>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
