import type { Metadata } from 'next';
import { Montserrat, Oswald, Teko, Inter } from 'next/font/google';
import './globals.css';
import { getCachedSiteSettings } from '@/lib/site-settings';

const montserrat = Montserrat({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-montserrat',
});

const oswald = Oswald({
  subsets: ['latin', 'cyrillic'],
  weight: ['600', '700'],
  variable: '--font-oswald',
});

const teko = Teko({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-teko',
});

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    'http://localhost:3000'
).replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: '/',
  },
  title: {
    default: 'Max Marharit Store — 3D Portfolio & Store',
    template: '%s | Max Marharit Store',
  },
  description:
      'Hard-surface 3D concept design, models, kitbashes, addons & courses by Max Marharit.',
  openGraph: {
    type: 'website',
    siteName: 'Max Marharit Store',
    locale: 'en_US',
  },
};

function resolveFontStack(preset: string, fallbackVar: string): string {
  if (preset.includes('Oswald')) return `var(--font-oswald), ${fallbackVar}, sans-serif`;
  if (preset.includes('Teko')) return `var(--font-teko), var(--font-oswald), sans-serif`;
  if (preset.includes('Inter')) return `var(--font-inter), ${fallbackVar}, sans-serif`; if (preset.includes('Montserrat')) return `var(--font-montserrat), sans-serif`; return `${fallbackVar}, sans-serif`;
}

function resolveFontWeight(preset: string, defaultWeight: string): string {
  if (preset.includes('Bold')) return '700';
  if (preset.includes('SemiBold')) return '600';
  if (preset.includes('Medium')) return '500';
  if (preset.includes('Regular')) return '400';
  return defaultWeight;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings = {
    buttonColor: '#3B9EE8',
    buttonTextColor: '#FFFFFF',
    accentColor: '#121215',
    headingFont: 'Oswald Bold',
    largeTextFont: 'Montserrat SemiBold',
    navFont: 'Montserrat Medium',
    bodyFont: 'Montserrat Regular',
  };

  try {
    const dbSettings = await getCachedSiteSettings();
    if (dbSettings) {
      settings = {
        buttonColor: dbSettings.buttonColor,
        buttonTextColor: dbSettings.buttonTextColor,
        accentColor: dbSettings.accentColor || '#121215',
        headingFont: dbSettings.headingFont,
        largeTextFont: dbSettings.largeTextFont,
        navFont: dbSettings.navFont,
        bodyFont: dbSettings.bodyFont,
      };
    }
  } catch {
  }

  const cssVars = {
    '--btn-color': settings.buttonColor,
    '--btn-text-color': settings.buttonTextColor,
    '--accent-color': settings.buttonColor,
    '--bg-color': settings.accentColor || '#121215',
    '--font-heading': resolveFontStack(settings.headingFont, 'var(--font-oswald)'),
    '--weight-heading': resolveFontWeight(settings.headingFont, '700'),
    '--font-large': resolveFontStack(settings.largeTextFont, 'var(--font-montserrat)'),
    '--weight-large': resolveFontWeight(settings.largeTextFont, '600'),
    '--font-nav': resolveFontStack(settings.navFont, 'var(--font-montserrat)'),
    '--weight-nav': resolveFontWeight(settings.navFont, '500'),
    '--font-body': resolveFontStack(settings.bodyFont, 'var(--font-montserrat)'),
    '--weight-body': resolveFontWeight(settings.bodyFont, '400'),
  } as React.CSSProperties;

  return (
      <html
          lang="en"
          style={cssVars}
          className={`${montserrat.variable}${oswald.variable} ${teko.variable}${inter.variable} h-full antialiased`}
      >
      <body
          style={{ backgroundColor: 'var(--bg-color, #121215)' }}
          className="min-h-full flex flex-col text-white font-body"
      >
      {children}
      </body>
      </html>
  );
}
