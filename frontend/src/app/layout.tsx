
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Evently | Discover. Book. Experience.',
  description:
    'Discover exciting events, book tickets, and create unforgettable memories with Evently.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}