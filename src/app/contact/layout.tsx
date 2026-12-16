import { completePageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';

export const metadata: Metadata = completePageMetadata({
  title: 'Factory Directions in Chinchoti, Vasai & Machine Quotes',
  description:
    'Get directions to the Spectra Pack Machines factory in Chinchoti, Vasai East, near Mumbai. Arrange a machine trial, discuss your application or request a quote.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact Spectra Pack Machines',
    url: '/contact',
  },
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
