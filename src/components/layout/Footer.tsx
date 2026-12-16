import Link from 'next/link';
import Image from 'next/image';
import { getCatalogPath, listProducts } from '@/lib/cms';
import { COMPANY_INFO, PRODUCTS, groupProductsByCategory } from '@/lib/data';
import { withTimeout } from '@/lib/async-timeout';
import { MapPin, Phone, Mail, Facebook, Instagram, Linkedin, Youtube, Twitter } from 'lucide-react';
import ConsentPreferencesButton from '@/components/analytics/ConsentPreferencesButton';
import styles from './Footer.module.css';

export default async function Footer() {
  let products = PRODUCTS;
  let catalogPath = COMPANY_INFO.catalogPath;

  try {
    const [resolvedProducts, resolvedCatalogPath] = await withTimeout(
      Promise.all([
        listProducts({ publishedOnly: true }),
        getCatalogPath(),
      ]),
      8000,
      'Footer CMS data',
    );

    if (resolvedProducts.length > 0) {
      products = resolvedProducts;
    }

    if (resolvedCatalogPath) {
      catalogPath = resolvedCatalogPath;
    }
  } catch {
    // Keep static catalog data in the footer when CMS data is unavailable.
  }

  const socialLinks = [
    { href: COMPANY_INFO.socialLinks.instagram, label: 'Instagram', icon: <Instagram size={16} /> },
    { href: COMPANY_INFO.socialLinks.x, label: 'X', icon: <Twitter size={16} /> },
    { href: COMPANY_INFO.socialLinks.youtube, label: 'YouTube', icon: <Youtube size={16} /> },
    { href: COMPANY_INFO.socialLinks.facebook, label: 'Facebook', icon: <Facebook size={16} /> },
    { href: COMPANY_INFO.socialLinks.linkedin, label: 'LinkedIn', icon: <Linkedin size={16} /> },
  ];
  const categoryLinks = groupProductsByCategory(products).slice(0, 6);
  const hasSingleFacilityAddress = COMPANY_INFO.headOffice === COMPANY_INFO.factory;

  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div className="container">
          <div className={styles.footerGrid}>
            {/* Company info */}
            <div className={styles.footerCol}>
              <div className={styles.footerLogo}>
                <span className={styles.logoImageWrap}>
                  <Image
                    src={COMPANY_INFO.displayLogoPath}
                    alt={COMPANY_INFO.name}
                    width={1632}
                    height={607}
                    className={styles.logoImage}
                    sizes="140px"
                  />
                </span>
              </div>
              <p className={styles.footerDesc}>
                Packaging machines for shrink wrapping, sealing, vacuum packing, conveyors, and dispatch lines.
              </p>
              <div className={styles.socials}>
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div className={styles.footerCol}>
              <p className={styles.footerHeading}>Quick Links</p>
              <ul className={styles.footerLinks}>
                <li><Link href="/">Home</Link></li>
                <li><Link href="/about">About Us</Link></li>
                <li><Link href="/factory">Visit Our Chinchoti Factory</Link></li>
                <li><Link href="/services">Services</Link></li>
                <li><Link href="/solutions">Packaging Solutions & Buying Advice</Link></li>
                <li><Link href="/packaging-machines">India Reach</Link></li>
                <li><Link href="/clients">Industries</Link></li>
                <li><Link href="/blog">Blog</Link></li>
                <li><Link href="/contact">Contact</Link></li>
                <li><Link href="/privacy-policy">Privacy Policy</Link></li>
                <li><ConsentPreferencesButton className={styles.preferenceButton} /></li>
                <li><a href={catalogPath} target="_blank" rel="noopener noreferrer">Download Catalog</a></li>
                <li><Link href="/schedule-meeting">Schedule Meeting</Link></li>
              </ul>
            </div>

            {/* Products */}
            <div className={styles.footerCol}>
              <p className={styles.footerHeading}>Machine Range</p>
              <ul className={styles.footerLinks}>
                <li><Link href="/machines">All Machine Models & Buying Guides</Link></li>
                <li><Link href="/locations">All India: State, District & Town Enquiries</Link></li>
                {categoryLinks.map((group) => (
                  <li key={group.slug}>
                    <Link href={`/products/category/${group.slug}`}>{group.category}</Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div className={styles.footerCol}>
              <p className={styles.footerHeading}>Contact Us</p>
              <div className={styles.contactItems}>
                <div className={styles.contactItem}>
                  <MapPin size={14} className={styles.contactIcon} />
                  <div>
                    <p className={styles.contactLabel}>
                      {hasSingleFacilityAddress ? 'Office & Factory' : 'Factory — Chinchoti, Vasai East'}
                    </p>
                    <p>{COMPANY_INFO.factory}</p>
                    <a href={COMPANY_INFO.factoryMapUrl} target="_blank" rel="noopener noreferrer">Factory directions on Google Maps</a>
                  </div>
                </div>
                {!hasSingleFacilityAddress && (
                  <div className={styles.contactItem}>
                    <MapPin size={14} className={styles.contactIcon} />
                    <div>
                      <p className={styles.contactLabel}>Head Office — Vasai West</p>
                      <p>{COMPANY_INFO.headOffice}</p>
                    </div>
                  </div>
                )}
                <div className={styles.contactItem}>
                  <Phone size={14} className={styles.contactIcon} />
                  <div className={styles.contactLinkStack}>
                    <a href={`tel:${COMPANY_INFO.phone[0].replace(/\s+/g, '')}`}>{COMPANY_INFO.phone[0]}</a>
                    <a href={`tel:${COMPANY_INFO.phone[1].replace(/\s+/g, '')}`}>{COMPANY_INFO.phone[1]}</a>
                  </div>
                </div>
                <div className={styles.contactItem}>
                  <Mail size={14} className={styles.contactIcon} />
                  <div className={styles.contactLinkStack}>
                    <a href={`mailto:${COMPANY_INFO.email[0]}`}>{COMPANY_INFO.email[0]}</a>
                    <a href={`mailto:${COMPANY_INFO.email[1]}`}>{COMPANY_INFO.email[1]}</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.footerBottom}>
        <div className="container">
          <div className={styles.footerBottomInner}>
            <p>&copy; {new Date().getFullYear()} Spectra Pack Machines. All rights reserved.</p>
            <p className={styles.madeWith}>{COMPANY_INFO.tagline}</p>
            <p className={styles.developerCredit}>
              Made by{' '}
              <a href="https://dipanshudev.com" target="_blank" rel="noopener noreferrer">
                dipanshudev.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
