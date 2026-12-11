import Link from 'next/link';
import { Logo } from './logo';

const links = [
  { href: '/services', label: 'Services' },
  { href: '/#contact', label: 'Contact' },
];

export function SiteHeader() {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-9 sm:py-5">
        <Logo />
        <nav
          aria-label="Main"
          className="flex items-center gap-5 text-sm font-semibold sm:gap-7"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-primary motion-safe:transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
