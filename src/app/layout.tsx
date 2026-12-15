import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Script from 'next/script';
import { headers } from 'next/headers';
import { Manrope, Sora } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import WhatsAppButton from '@/components/ui/WhatsAppButton';
import { Toaster } from 'react-hot-toast';
import { COMPANY_INFO, SEO_CITY_MARKETS } from '@/lib/data';
import AnalyticsProvider from '@/components/analytics/AnalyticsProvider';

const socialProfiles = Object.values(COMPANY_INFO.socialLinks);
const manrope = Manrope({ subsets: ['latin'], display: 'swap', variable: '--font-manrope' });
const sora = Sora({ subsets: ['latin'], display: 'swap', variable: '--font-sora' });
const ChatWidget = dynamic(() => import('@/components/chatbot/ChatWidget'), {
  ssr: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(COMPANY_INFO.website),
  applicationName: COMPANY_INFO.name,
  title: {
    default: `${COMPANY_INFO.name} | ${COMPANY_INFO.tagline}`,
    template: '%s | Spectra Pack Machines'
  },
  description: 'Web sealer with shrink tunnel and L-sealer manufacturer in Vasai near Mumbai. Automatic and semi-automatic systems for bottle bundles and boxes, supplied across India.',
  keywords: ['packaging machine manufacturer in India', 'packing machine', 'Spectra Pack Machine', 'spectrapackmachine', 'shrink wrapping machine', 'sealing machine', 'band sealer machine', 'vacuum packaging machine', 'web sealer with shrink tunnel', 'conveyor systems', 'pallet stretch wrap machine'],
  authors: [{ name: 'Spectra Pack Machines' }],
  creator: COMPANY_INFO.name,
  publisher: COMPANY_INFO.name,
  category: 'Industrial packaging machinery',
  manifest: '/manifest.webmanifest',
  formatDetection: { email: false, address: false, telephone: false },
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon', sizes: '256x256' },
      { url: '/favicon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: '/favicon.png', type: 'image/png', sizes: '512x512' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: COMPANY_INFO.website,
    siteName: COMPANY_INFO.name,
    title: `${COMPANY_INFO.name} | ${COMPANY_INFO.tagline}`,
    description: 'Shrink wrapping, sealing, vacuum packaging, conveyors, and end-of-line packaging solutions from Spectra Pack Machines.',
    images: [
      {
        url: COMPANY_INFO.logoPath,
        width: 1632,
        height: 607,
        alt: COMPANY_INFO.name,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: COMPANY_INFO.name,
    description: COMPANY_INFO.tagline,
    images: [COMPANY_INFO.logoPath],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '432KpBNFuun1WeWgmjmdf2HTzKYEI_tGb2dQxv2hEuM',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isAdminRoute = headers().get('x-admin-route') === '1';

  return (
    <html lang="en-IN">
      <head>
        <link rel="describedby" href="/llms.txt" type="text/plain" />
        <Script
          id="sa-dynamic-optimization"
          type="text/javascript"
          data-uuid="a8e94658-2172-47cd-a3cc-bb0026d27886"
          src="https://dashboard.searchatlas.com/scripts/dynamic_optimization.js"
          strategy="afterInteractive"
          {...({ nowprocket: '', 'nitro-exclude': '' } as React.ScriptHTMLAttributes<HTMLScriptElement>)}
        />
        <script
          id="organization-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              '@id': `${COMPANY_INFO.website}/#organization`,
              name: COMPANY_INFO.name,
              legalName: COMPANY_INFO.legalName,
              disambiguatingDescription: 'Industrial packaging machinery manufacturer and supplier in Vasai, Maharashtra, India, serving factory, bottling and warehouse applications.',
              url: COMPANY_INFO.website,
              logo: {
                '@type': 'ImageObject',
                url: `${COMPANY_INFO.website}${COMPANY_INFO.logoPath}`,
                width: 1632,
                height: 607,
              },
              image: `${COMPANY_INFO.website}${COMPANY_INFO.logoPath}`,
              description: 'Web sealer with shrink tunnel and L-sealer manufacturer in Chinchoti, Vasai East, near Mumbai. Established in 2025; the team brings packaging-industry experience dating to 2001. Other catalog machines are offered for supply.',
              address: [
                {
                  '@type': 'PostalAddress',
                  streetAddress: 'Ground Floor, Gala No-11, Royal I.T. Industrial Estate, Saaghpada, Chinchoti, Kaman',
                  addressLocality: 'Vasai East',
                  addressRegion: 'Maharashtra',
                  postalCode: '401208',
                  addressCountry: 'IN',
                },
                {
                  '@type': 'PostalAddress',
                  streetAddress: '505, Dattani Prism 1, Above Janseva Hospital, Behind Dattani Mall',
                  addressLocality: 'Vasai West',
                  addressRegion: 'Maharashtra',
                  postalCode: '401207',
                  addressCountry: 'IN',
                },
              ],
              location: [
                {
                  '@type': 'LocalBusiness',
                  '@id': `${COMPANY_INFO.website}/#factory`,
                  name: COMPANY_INFO.name,
                  url: `${COMPANY_INFO.website}/contact`,
                  hasMap: COMPANY_INFO.factoryMapUrl,
                  sameAs: [COMPANY_INFO.factoryMapUrl],
                  telephone: COMPANY_INFO.phone[0],
                  address: {
                    '@type': 'PostalAddress',
                    streetAddress: 'Ground Floor, Gala No-11, Royal I.T. Industrial Estate, Saaghpada, Chinchoti, Kaman',
                    addressLocality: 'Vasai East',
                    addressRegion: 'Maharashtra',
                    postalCode: '401208',
                    addressCountry: 'IN',
                  },
                  parentOrganization: { '@id': `${COMPANY_INFO.website}/#organization` },
                },
                {
                  '@type': 'LocalBusiness',
                  '@id': `${COMPANY_INFO.website}/#head-office`,
                  name: `${COMPANY_INFO.name} - Head Office`,
                  url: `${COMPANY_INFO.website}/contact`,
                  telephone: COMPANY_INFO.phone[0],
                  address: {
                    '@type': 'PostalAddress',
                    streetAddress: '505, Dattani Prism 1, Above Janseva Hospital, Behind Dattani Mall',
                    addressLocality: 'Vasai West',
                    addressRegion: 'Maharashtra',
                    postalCode: '401207',
                    addressCountry: 'IN',
                  },
                  parentOrganization: { '@id': `${COMPANY_INFO.website}/#organization` },
                },
              ],
              telephone: COMPANY_INFO.phone[0],
              email: COMPANY_INFO.email[0],
              foundingDate: String(COMPANY_INFO.foundedYear),
              areaServed: SEO_CITY_MARKETS.map((city) => ({
                '@type': 'City',
                name: city.name,
                containedInPlace: city.region,
              })),
              knowsAbout: ['Packaging machines', 'Automatic liquid filling lines', 'Bottle capping and labelling', 'Shrink wrapping machines', 'Sealing machines', 'Vacuum packaging machines', 'Conveyor systems', 'Pallet stretch wrapping machines'],
              sameAs: socialProfiles,
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: COMPANY_INFO.phone[0],
                contactType: 'sales',
                areaServed: 'IN',
                availableLanguage: ['English', 'Hindi'],
              },
            }).replace(/</g, '\\u003c')
          }}
        />
        <script
          id="website-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              '@id': `${COMPANY_INFO.website}/#website`,
              url: COMPANY_INFO.website,
              name: COMPANY_INFO.name,
              alternateName: 'Spectra Pack',
              inLanguage: 'en-IN',
              publisher: { '@id': `${COMPANY_INFO.website}/#organization` },
            }).replace(/</g, '\\u003c')
          }}
        />
      </head>
      <body className={`${manrope.variable} ${sora.variable}`}>
        {!isAdminRoute ? <AnalyticsProvider /> : null}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              borderRadius: '12px',
              background: '#0f172a',
              color: '#fff',
              fontFamily: 'var(--font-body)',
            },
          }}
        />
        {!isAdminRoute ? (
          <div id="site-navbar">
            <Navbar />
          </div>
        ) : null}
        <main>{children}</main>
        {!isAdminRoute ? (
          <>
            <div id="site-footer">
              <Footer />
            </div>
            <div id="site-whatsapp">
              <WhatsAppButton />
            </div>
            <div id="site-chat-widget">
              <ChatWidget />
            </div>
          </>
        ) : null}
      </body>
    </html>
  );
}
