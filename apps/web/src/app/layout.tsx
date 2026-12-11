import type { Metadata } from 'next';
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
      className={`${plusJakartaSans.variable} ${instrumentSerif.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
