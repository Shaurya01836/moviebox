import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { ScrollToTop } from '@/components/ui/scroll-to-top';
import { siteConfig } from '@/lib/config/site';
import { AuthProvider } from '@/features/auth/context/auth-context';

import { WatchlistProvider } from '@/features/watchlist/context/watchlist-context';
import { CollectionsProvider } from '@/features/collections/context/collections-context';

const displayFont = Bricolage_Grotesque({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
});

const sansFont = Inter({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const monoFont = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://cinefolio.tusharsharmabs05.workers.dev'
  ),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    'Cinefolio',
    'movies',
    'TV shows',
    'anime',
    'stream movies',
    'watch anime',
    'watchlist',
    'movie tracker',
  ],
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} — ${siteConfig.description}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
    images: ['/og-image.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#090B10',
  colorScheme: 'dark',
};

import { ProfileProvider } from '@/features/profile/context/profile-context';
import { ProfilePickerModal } from '@/features/profile/components/profile-picker-modal';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable} dark antialiased`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100 selection:bg-red-500 selection:text-white" suppressHydrationWarning>
        <AuthProvider>
          <ProfileProvider>
            <WatchlistProvider>
              <CollectionsProvider>
                <Navbar />
                <main className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 has-[[data-player]]:pb-0">{children}</main>
                <Footer />
                <ScrollToTop />
                <ProfilePickerModal />
              </CollectionsProvider>
            </WatchlistProvider>
          </ProfileProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
