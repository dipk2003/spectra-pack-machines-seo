import Link from 'next/link';
import type { ProductRecord } from '@/lib/cms';
import { COMPANY_INFO } from '@/lib/data';
import { modelGuideHref } from '@/lib/model-guides';
import {
  WEB_SEALER_LOCAL_UPDATED_AT, WEB_SEALER_MARKETS, WEB_SEALER_MODEL_SLUGS,
  webSealerMarketHref, webSealerQuoteHref, type WebSealerMarket,
} from '@/lib/web-sealer-local';
import styles from './WebSealerMarketPage.module.css';
import ProductVideoLinks from '@/components/products/ProductVideoLinks';
import { videosForProduct } from '@/lib/product-videos';

type Props = { market: WebSealerMarket; products: ProductRecord[] };

function ModelComparison({ market, products }: Props) {
  if (!products.length) return <p>Published model details are being updated. <Link href={webSealerQuoteHref(market)}>Send your pack details for a model recommendation</Link>.</p>;
  return <>
    <div className={styles.comparisonWrap} role="region" aria-label="Web sealer model comparison" tabIndex={0}>
      <table className={styles.comparison}>
        <caption>Published automatic and semi-automatic models for bottle bundles and boxes</caption>
        <thead><tr><th scope="col">Model and application</th><th scope="col">Catalogue reference</th><th scope="col">Review this model</th></tr></thead>
        <tbody>{products.map(product => <tr key={product.slug}>
          <th scope="row"><Link className={styles.modelName} href={`/products/${product.slug}`}>{product.title}</Link><span className={styles.modelCode}>{product.modelNo || 'Confirm model in quotation'}</span><p>{product.shortDesc}</p></th>
          <td><dl className={styles.specs}>{['Capacity', 'Size'].filter(key => product.specs[key]).map(key => <div key={key}><dt>{key === 'Size' ? 'Listed machine size' : 'Listed capacity'}</dt><dd>{product.specs[key]}</dd></div>)}</dl><p className={styles.muted}>Confirm the selected configuration, utilities and final layout.</p></td>
          <td><div className={styles.modelLinks}>
            <Link href={modelGuideHref(product.slug, 'buying-guide')}>Buying and price guide</Link>
            <Link href={modelGuideHref(product.slug, 'trial-checklist')}>Sample trial checklist</Link>
            <Link className={styles.quoteLink} href={webSealerQuoteHref(market, product)}>Request this model for {market.name}</Link>
          </div></td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className={styles.tableNote}>Read capacity in the units shown: bottles per minute and boxes per minute measure different outputs. Bottle count per bundle, loading, rejects and stops affect accepted finished packs. Agree sustained good-pack output in a sample trial.</p>
  </>;
}

export default function WebSealerMarketPage({ market, products }: Props) {
  const models = WEB_SEALER_MODEL_SLUGS.flatMap(slug => {
    const product = products.find(item => item.slug === slug && item.published);
    return product ? [product] : [];
  });
  const path = webSealerMarketHref(market.slug);
  const url = COMPANY_INFO.website + path;
  const title = `Web Sealer Machine with Shrink Tunnel in ${market.name}`;
  const quoteHref = webSealerQuoteHref(market);
  const modelVideos = models.flatMap(product => videosForProduct(product.slug).slice(0, 1));
  const faqs = [
    { q: 'Does a web sealer quotation include the shrink tunnel?', a: 'Confirm the quoted scope. A web sealer forms and seals the film sleeve; the shrink tunnel applies controlled heat to shrink suitable film around the pack. A complete system also needs the agreed feeding, transfers, discharge handling and controls. A component price does not establish the price of that complete system.' },
    ...market.faqs,
    { q: 'How do I request a useful web sealer price comparison?', a: 'Provide your filled product or packed-box dimensions, bundle pattern, film, target accepted packs per shift, available layout and delivery PIN. Ask each quotation to identify the machine, tunnel, feeding scope, utilities, GST, freight, unloading, commissioning, training and warranty. Compare the same configuration and exclusions.' },
  ];
  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': url + '#webpage', url, name: title,
      description: market.summary, dateModified: WEB_SEALER_LOCAL_UPDATED_AT, inLanguage: 'en-IN',
      mainEntity: { '@id': url + '#models' }, breadcrumb: { '@id': url + '#breadcrumb' },
      about: { '@id': `${COMPANY_INFO.website}/products/web-sealer-machine#product` },
      mentions: { '@id': `${COMPANY_INFO.website}/#factory` },
      spatialCoverage: { '@type': 'City', name: market.name, containedInPlace: { '@type': 'AdministrativeArea', name: market.region } },
      publisher: { '@id': `${COMPANY_INFO.website}/#organization` },
    },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: COMPANY_INFO.website },
      { '@type': 'ListItem', position: 2, name: 'Web sealer machines', item: `${COMPANY_INFO.website}/products/web-sealer-machine` },
      { '@type': 'ListItem', position: 3, name: market.name, item: url },
    ] },
    { '@context': 'https://schema.org', '@type': 'ItemList', '@id': url + '#models', name: `Web sealer models for ${market.name} enquiries`,
      itemListElement: models.map((product, index) => ({ '@type': 'ListItem', position: index + 1,
        item: { '@id': `${COMPANY_INFO.website}/products/${product.slug}#product`, name: product.title, url: `${COMPANY_INFO.website}/products/${product.slug}` },
      })),
    },
    { '@context': 'https://schema.org', '@type': 'FAQPage', '@id': url + '#faq',
      mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ];
  return <article className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <header className={styles.hero}><div className="container">
      <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/products/web-sealer-machine">Web sealers</Link><span aria-hidden="true">/</span><span aria-current="page">{market.name}</span></nav>
      <div className={styles.heroLayout}><div>
        <p className={styles.eyebrow}>Bottle bundles · Boxes · {market.region}</p>
        <h1>{title}</h1><p className={styles.intro}>{market.summary}</p>
        <div className={styles.actions}><Link href={quoteHref} className="btn btn-accent">Request a configuration quote</Link><a href="#compare-models" className="btn btn-white">Compare models</a></div>
      </div><aside className={styles.factoryNote} aria-label="Manufacturing location">
        <p className={styles.eyebrow}>Manufactured in Chinchoti</p><h2>Start with your pack. Agree the complete system.</h2>
        <p>Factory trials and machine visits take place at our Vasai East facility. Confirm the model, materials and appointment before travelling.</p><Link href="/factory">Plan a factory trial</Link>
      </aside></div>
    </div></header>

    <section className={styles.section} aria-labelledby="system-scope"><div className="container">
      <div className={styles.sectionHead}><p className="section-label">Define the order</p><h2 id="system-scope">From a film sleeve to a finished shrink pack</h2><p>A sealer, a tunnel and a complete packing system have different quotation scopes. Define the whole process before comparing prices.</p></div>
      <ol className={styles.process}>
        <li><h3>Group and feed</h3><p>Define the bottle count, bundle pattern or box envelope. Agree who groups and loads the product and which infeed equipment is included.</p></li>
        <li><h3>Seal the film sleeve</h3><p>The web sealer wraps and seals suitable shrink film around the pack. Check pack support, film specification and the transfer to the tunnel.</p></li>
        <li><h3>Shrink, cool and handle</h3><p>The tunnel shrinks the film under controlled conditions. Check the cooled pack, discharge handling and accepted output using your actual materials.</p></li>
      </ol>
      <p>Automatic and semi-automatic options should be compared with their real operator work included. Confirm the utility drawing and nameplate requirements for the selected configuration before planning electrical connection.</p>
    </div></section>

    <section id="compare-models" className={`${styles.section} ${styles.alt}`} aria-labelledby="model-heading"><div className="container">
      <div className={styles.sectionHead}><p className="section-label">Compare the manufactured range</p><h2 id="model-heading">Bottle and box web sealer models for {market.name}</h2><p>Use the catalogue references to shortlist a format. Open each model for its specifications, price scope and application checks.</p></div>
      <ModelComparison market={market} products={models} />
      <p><Link className={styles.textLink} href="/products/web-sealer-machine">Read the main web sealer selection guide</Link></p>
    </div></section>

    <ProductVideoLinks videos={modelVideos} />

    <section className={styles.section} aria-labelledby="market-planning"><div className="container">
      <div className={styles.sectionHead}><p className="section-label">Your {market.name} project</p><h2 id="market-planning">{market.planningHeading}</h2><p>{market.planningIntro}</p></div>
      <dl className={styles.planningList}>{market.planningChecks.map(check => <div key={check.title}><dt>{check.title}</dt><dd>{check.detail}</dd></div>)}</dl>
      <div className={styles.trial}><h3>{market.trialHeading}</h3><ul>{market.trialChecks.map(check => <li key={check}>{check}</li>)}</ul><Link href={quoteHref} className="btn btn-primary">Discuss this {market.name} requirement</Link></div>
    </div></section>

    <section className={`${styles.section} ${styles.alt}`} aria-labelledby="factory-heading"><div className="container">
      <div className={styles.factoryLayout}><div><p className="section-label">Factory and sample trials</p><h2 id="factory-heading">Visit the Chinchoti, Vasai East factory</h2><p>Our manufacturing focus is web sealers with shrink tunnels and L-sealers. Discuss the actual pack, configuration and demonstration availability before arranging a visit.</p><p>The Vasai West office handles administration and correspondence. Use the factory address for an agreed machine trial.</p></div>
        <div className={styles.address}><address><strong>{COMPANY_INFO.name}</strong><br />{COMPANY_INFO.factory}</address><div className={styles.actions}><a href={COMPANY_INFO.factoryMapUrl} className="btn btn-primary" target="_blank" rel="noopener noreferrer">Exact factory Maps directions</a><Link href="/factory" className={styles.textLink}>Factory visit checklist</Link></div><a className={styles.textLink} href={`tel:${COMPANY_INFO.phone[0].replace(/\s/g, '')}`}>Call {COMPANY_INFO.phone[0]} to arrange a visit</a></div>
      </div>
    </div></section>

    <section className={styles.section} aria-labelledby="market-faq"><div className="container">
      <div className={styles.sectionHead}><h2 id="market-faq">Web sealer questions for {market.name} buyers</h2></div>
      <div className={styles.faq}>{faqs.map(({ q, a }) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      <nav className={styles.marketLinks} aria-label="Other web sealer markets"><span>Explore another market</span>{WEB_SEALER_MARKETS.filter(item => item.slug !== market.slug).map(item => <Link key={item.slug} href={webSealerMarketHref(item.slug)}>{item.name}</Link>)}</nav>
      <p className={styles.updated}>Buyer guide updated <time dateTime={WEB_SEALER_LOCAL_UPDATED_AT}>17 December 2026</time>. Configuration, trial, freight and service arrangements are confirmed for each order.</p>
    </div></section>
  </article>;
}
