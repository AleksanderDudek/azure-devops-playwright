"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Home" },
  { href: "/calculator", label: "Calculator" },
  { href: "/contact", label: "Contact" },
  { href: "/about", label: "About" },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav className="bg-white border-b shadow-sm" data-testid="navigation">
      <div className="container mx-auto px-4 max-w-4xl flex items-center justify-between h-16">
        <Link href="/" className="font-bold text-xl text-blue-600" data-testid="nav-logo">
          DemoApp
        </Link>
        <ul className="flex gap-6">
          {links.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                data-testid={`nav-${label.toLowerCase()}`}
                className={`text-sm font-medium transition-colors ${
                  pathname === href
                    ? "text-blue-600 border-b-2 border-blue-600 pb-1"
                    : "text-gray-600 hover:text-blue-600"
                }`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
