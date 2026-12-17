import Link from 'next/link';
import { COMPANY_INFO } from '@/lib/data';
import { completePageMetadata } from '@/lib/seo';
import { isManufacturedMachine } from '@/lib/manufacturing-scope';
import { listProducts } from '@/lib/cms';
import { WEB_SEALER_MARKETS, webSealerMarketHref } from '@/lib/web-sealer-local';

export const metadata = completePageMetadata({
  title: 'Web Sealer & L-Sealer Factory in Chinchoti, Vasai East',
  description: 'Visit the Spectra Pack Machines web sealer and L-sealer factory in Chinchoti, Vasai East, near Mumbai. Get exact Maps directions and prepare a sample trial.',
  alternates: { canonical: '/factory' },
});
export const dynamic = 'force-dynamic';
const questions = [
  { q: 'Where is the Spectra Pack Machines factory?', a: `Our factory is at ${COMPANY_INFO.factory}. Use the factory Google Maps listing linked on this page. The Vasai West head office is an administrative address, not the machine demonstration destination.` },
  { q: 'Which machines are manufactured at the Chinchoti factory?', a: 'Our manufacturing focus is automatic and semi-automatic web sealers with shrink tunnels and L-sealers for bottle bundles, cartons and boxes. Other catalog families are offered for supply; confirm the original manufacturer and support scope in the quotation.' },
  { q: 'Can I visit for a machine demonstration?', a: `Call ${COMPANY_INFO.phone[0]} before travelling. Agree the appointment, machine configuration and trial materials with the team. A product page does not establish that a particular machine is assembled and available for a demonstration that day.` },
  { q: 'What should I bring for a shrink wrapping sample trial?', a: 'Agree the representative products, bundle pattern, dimensions, filled weights and production film with the team. Include difficult or heat-sensitive packs. Define accepted pack appearance, seal quality, handling and sustained good-pack output before the trial.' },
  { q: 'Do pages for other cities mean there is a factory in each city?', a: 'No. Manufacturing is based in Chinchoti, Vasai East, in the Mumbai region. Other city pages describe supply enquiries, delivery and installation planning, with arrangements confirmed for each project.' },
];

export default async function FactoryPage() {
  const machines = (await listProducts({ publishedOnly: true })).filter(product => isManufacturedMachine(product.slug));
  const url = `${COMPANY_INFO.website}/factory`;
  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${url}#webpage`, url, name: 'Spectra Pack Machines Chinchoti factory', mainEntity: { '@id': `${COMPANY_INFO.website}/#factory` }, publisher: { '@id': `${COMPANY_INFO.website}/#organization` } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: COMPANY_INFO.website }, { '@type': 'ListItem', position: 2, name: 'Chinchoti factory', item: url }] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <section className="section"><div className="container">
      <p><Link href="/">Home</Link> / Factory visit</p>
      <h1>Web sealer and L-sealer factory in Chinchoti, Vasai East</h1>
      <p>Spectra Pack Machines manufactures web sealers with shrink tunnels and L-sealers at its Chinchoti facility near Mumbai. Arrange a machine discussion or sample trial with the team before travelling.</p>
      <address style={{ fontStyle: 'normal', margin: '1.5rem 0' }}><strong>Factory and machine visits</strong><br />{COMPANY_INFO.factory}</address>
      <p><a className="btn btn-primary" href={COMPANY_INFO.factoryMapUrl} target="_blank" rel="noopener noreferrer">Open the exact factory on Google Maps</a></p>
      <p><a href={`tel:${COMPANY_INFO.phone[0].replace(/\s/g, '')}`}>Call {COMPANY_INFO.phone[0]}</a> · <Link href="/schedule-meeting">Arrange a factory appointment</Link></p>
      <p>The Vasai West head office handles administration and correspondence. For machine demonstrations and trials, follow the Chinchoti factory directions above.</p>
    </div></section>
    <section className="section section-alt"><div className="container">
      <h2>Prepare a useful machine trial</h2>
      <div className="seo-guide-grid">
        <article className="seo-guide-card"><h3>Before the visit</h3><ul><li>Confirm the machine, date, time and sample quantities.</li><li>Share product and finished-pack length, width, height and weight.</li><li>Agree film specification, bundle count, orientation and required output.</li><li>Send the proposed line layout, utility supply and delivery location.</li></ul></article>
        <article className="seo-guide-card"><h3>During the trial</h3><ul><li>Run representative filled products with the agreed film.</li><li>Count accepted finished packs, rejects, stops and operator work.</li><li>Check seal position, shrink finish and product condition after cooling.</li><li>Include a normal stop, restart and format change using the approved procedure.</li></ul></article>
        <article className="seo-guide-card"><h3>Before ordering</h3><ul><li>Record the demonstrated model, options and agreed trial results.</li><li>Obtain the layout, utilities and complete quotation scope.</li><li>Separate GST, freight, installation, training and optional equipment.</li><li>Confirm delivery, warranty, service scope and unresolved items in writing.</li></ul></article>
      </div>
    </div></section>
    <section className="section"><div className="container"><h2>Compare our manufactured machine families</h2><div className="seo-guide-grid">{machines.map(machine => <Link className="seo-guide-card" href={`/products/${machine.slug}`} key={machine.slug}><h3>{machine.title}</h3><p>{machine.shortDesc}</p><span>Specifications, price scope and trial guidance →</span></Link>)}</div><p><Link href="/machines">All catalog machines and supply enquiries</Link> · <Link href="/services/manufacturing">Manufacturing scope</Link></p></div></section>
    <section className="section"><div className="container"><h2>Web sealer and shrink tunnel enquiries by location</h2><p>Review the bottle and box model comparison, factory trial and delivery planning for your production site.</p><nav aria-label="Web sealer service markets" className="seo-guide-grid">{WEB_SEALER_MARKETS.map(market => <Link className="seo-guide-card" key={market.slug} href={webSealerMarketHref(market.slug)}>Web sealer machine with shrink tunnel in {market.name}</Link>)}</nav></div></section>
    <section className="section section-alt"><div className="container"><h2>Factory visit questions</h2>{questions.map(({ q, a }) => <details className="seo-guide-card" key={q}><summary><strong>{q}</strong></summary><p>{a}</p></details>)}</div></section>
  </>;
}
