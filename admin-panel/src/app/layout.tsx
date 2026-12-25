import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ManMilan Matrimony • Admin Panel',
  description: 'Moderation, verification, and matchmaking management console for ManMilan Matrimony',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-slate-50 text-slate-900 antialiased dark:bg-[#0B0F19] dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
