import type { Metadata, Viewport } from 'next';
import { Toaster } from 'react-hot-toast';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'AnchorOS — Global Financial OS',
  description:
    'The financial operating system for the unbanked — instant cross-border payments, programmable savings, and micro-lending built on Stellar.',
  keywords: ['stellar', 'payments', 'remittance', 'financial inclusion', 'blockchain', 'soroban'],
  authors: [{ name: 'AnchorOS' }],
  openGraph: {
    title: 'AnchorOS',
    description: 'Global Financial OS for the Unbanked — built on Stellar',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#060d0a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-soft)',
              borderRadius: 'var(--radius-md)',
              fontFamily: 'var(--font-body)',
              fontSize: '0.875rem',
            },
            success: {
              iconTheme: { primary: 'var(--green-500)', secondary: 'var(--bg-base)' },
            },
            error: {
              iconTheme: { primary: 'var(--red-400)', secondary: 'var(--bg-base)' },
            },
          }}
        />
      </body>
    </html>
  );
}
