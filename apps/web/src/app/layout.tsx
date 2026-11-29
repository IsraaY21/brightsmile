import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BrightSmile',
  description: 'Appointment booking for a dental clinic.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
