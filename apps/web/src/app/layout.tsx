import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site/site-footer';
import { SiteHeader } from '@/components/site/site-header';
import { TopBar } from '@/components/site/top-bar';
import { instrumentSerif, plusJakartaSans } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'BrightSmile',
    template: '%s · BrightSmile',
  },
  description: 'Gentle, modern dentistry for the whole family.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <TopBar />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
