import Link from 'next/link';
import type { ProductRecord } from '@/lib/cms';
import { COMPANY_INFO } from '@/lib/data';
import { machinePriceGuidance, machinePriceSummary } from '@/lib/machine-price-guidance';
import { WEB_SEALER_MARKETS, WEB_SEALER_MODEL_SLUGS, webSealerMarketHref } from '@/lib/web-sealer-local';
import styles from './WebSealerComparison.module.css';

export default function WebSealerComparison({ products }: { products: ProductRecord[] }) {
  const models = WEB_SEALER_MODEL_SLUGS.map(slug => products.find(product => product.slug === slug))
    .filter((product): product is ProductRecord => Boolean(product));
  if (!models.length) return null;
  const schema = {
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: 'Automatic and semi automatic web sealers with shrink tunnel',
    itemListElement: models.map((product, index) => ({
      '@type': 'ListItem', position: index + 1,
      item: { '@id': `${COMPANY_INFO.website}/products/${product.slug}#product`, name: product.title, url: `${COMPANY_INFO.website}/products/${product.slug}` },
    })),
  };
  return <section className="section section-alt" aria-labelledby="web-sealer-comparison-heading"><div className="container">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <h2 id="web-sealer-comparison-heading">Compare web sealer machines with shrink tunnel</h2>
    <p>Spectra Pack Machines manufactures automatic and semi automatic web sealers with shrink tunnels at its Chinchoti, Vasai East factory near Mumbai. Choose a bottle-bundle or box model around your pack format and loading method.</p>
    <p>The web sealer applies and seals the shrink film; the tunnel uses controlled heat to shrink it around the pack. A sealer, a standalone tunnel and a complete integrated system have different quotation scopes. Confirm the feeding arrangement, tunnel, conveyors and controls included in your selected model.</p>
    <div className={styles.tableWrap} role="region" aria-label="Web sealer model comparison" tabIndex={0}>
      <table className={styles.table}>
        <caption>Catalogue configurations and indicative machine prices</caption>
        <thead><tr><th scope="col">Model and configuration</th><th scope="col">Catalogue output</th><th scope="col">Listed machine size</th><th scope="col">Indicative price</th></tr></thead>
        <tbody>{models.map(product => {
          const pricing = machinePriceGuidance(product.slug);
          return <tr key={product.slug}>
            <th scope="row"><Link href={`/products/${product.slug}`}>{product.modelNo || product.title}</Link><span>{product.title}</span></th>
            <td>{product.specs.Capacity || 'Confirm for the selected pack'}</td>
            <td>{product.specs.Size || 'Request the layout drawing'}</td>
            <td>{pricing ? machinePriceSummary(pricing) : 'Request a model quotation'}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <p>Bottles per minute and finished packs per minute are different measures. Compare the accepted finished-pack output for your bundle count, film and operator arrangement in a sample trial. Listed dimensions need working, maintenance and line-access clearances; confirm utilities from the selected machine drawing and nameplate.</p>
    <p>Prices are indicative, configuration-dependent guide prices. Confirm the complete supply scope, GST, freight, installation, training, delivery and warranty in the written quotation.</p>
    <nav aria-label="Web sealer buying guides by location" className={styles.markets}>
      {WEB_SEALER_MARKETS.map(market => <Link key={market.slug} href={webSealerMarketHref(market.slug)}>Web sealer with shrink tunnel in {market.name}</Link>)}
    </nav>
    <p><Link href="/factory">Factory location and sample-trial checklist</Link> · <Link href="/products/web-sealer-machine">Web sealer family specifications</Link> · <Link href="/contact?product=web-sealer-machine&machine=Web+sealer+with+shrink+tunnel&source=web-sealer-comparison">Discuss a web-sealer requirement</Link></p>
  </div></section>;
}
