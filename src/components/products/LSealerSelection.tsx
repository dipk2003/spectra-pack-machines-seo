import Link from 'next/link';
import type { ProductRecord } from '@/lib/cms';
import { modelGuideHref } from '@/lib/model-guides';
import { formatMachinePrice, machinePriceGuidance } from '@/lib/machine-price-guidance';
import { L_SEALER_PRODUCT_SLUG, L_SEALER_SELECTION_ROWS, lSealerQuoteHref } from '@/lib/l-sealer-selection';
import styles from './LSealerSelection.module.css';

export default function LSealerSelection({ product }: { product: ProductRecord }) {
  if (product.slug !== L_SEALER_PRODUCT_SLUG) return null;
  const pricing = machinePriceGuidance(product.slug);
  const componentPricing = pricing?.scope === 'components' ? pricing : undefined;
  const specifications = ['Machine Type', 'Sealing Size', 'Maximum Product Height', 'Shrink Film']
    .filter(key => product.specs[key]);
  return <section id="l-sealer-selection" className={`section section-alt ${styles.section}`} aria-labelledby="l-sealer-selection-heading"><div className="container">
    <header className={styles.heading}>
      <p className="section-label">L-sealer buying decisions</p>
      <h2 id="l-sealer-selection-heading">Semi-automatic or automatic L-sealer: compare the whole packing cycle</h2>
      <p>An L-sealer makes an L-shaped seam in compatible film around the product before it passes through a matching shrink tunnel. Start with your actual carton, book bundle, stationery kit or other proposed pack and agree the finished-wrap requirements in a sample trial.</p>
    </header>
    <div className={styles.modelReference}>
      <h3>Published model reference{product.modelNo ? `: ${product.modelNo}` : ''}</h3>
      <p><Link href={`/products/${product.slug}`}>{product.title}</Link> is the published semi-automatic product. The automatic column below is a configuration enquiry for review; its price, availability and supplied equipment need confirmation.</p>
      {specifications.length > 0 && <dl className={styles.specifications}>{specifications.map(key => <div key={key}><dt>{key}</dt><dd>{product.specs[key]}</dd></div>)}</dl>}
      <p className={styles.note}>Listed sealing area and height need a pack-fit review together. Confirm film allowance, tunnel clearance, working access and the selected machine drawing before ordering.</p>
    </div>
    <div className={styles.tableWrap} role="region" aria-label="L-sealer operation and quotation comparison" tabIndex={0}>
      <table className={styles.table}>
        <caption>Compare operator-loaded equipment with a proposed automatic configuration</caption>
        <thead><tr><th scope="col">Decision</th><th scope="col">Published semi-automatic system</th><th scope="col">Automatic configuration to discuss</th></tr></thead>
        <tbody>{L_SEALER_SELECTION_ROWS.map(row => <tr key={row.topic}><th scope="row">{row.topic}</th><td>{row.semi}</td><td>{row.automatic}</td></tr>)}</tbody>
      </table>
    </div>
    <div className={styles.scope}>
      <h3>Keep the manual-station price separate from the complete system</h3>
      {componentPricing && <ul>{componentPricing.items.map(item => <li key={item.label}><strong>{item.label}: {formatMachinePrice(item.amount)} per {item.unit}</strong> — component guide price.</li>)}</ul>}
      <p>The complete semi-automatic L-sealer and shrink tunnel requires a separate quotation. List the sealer, tunnel, film handling, transfer, controls and discharge equipment included, then confirm GST, freight, unloading, installation, training and warranty.</p>
      <p>For an automatic arrangement, ask the team to review your pack and line before confirming the configuration or availability. A demonstration of an L-sealing process does not establish the complete supply scope or accepted output of that proposed line.</p>
    </div>
    <div className={styles.actions}>
      <Link href={lSealerQuoteHref(product)} className="btn btn-primary">Request a complete-system quotation</Link>
    </div>
    <nav className={styles.resources} aria-label="L-sealer selection resources">
      <Link href={modelGuideHref(product.slug, 'buying-guide')}>Model buying and price guide</Link>
      <Link href={modelGuideHref(product.slug, 'trial-checklist')}>Sample-trial acceptance checklist</Link>
      <a href="#machine-videos">Watch the company L-sealer demonstrations</a>
      <Link href="/factory">Arrange a Chinchoti factory trial</Link>
    </nav>
    <p className={styles.note}>For a bottle bundle or another grouped pack, <Link href="/products/web-sealer-machine">compare the web-sealer film-sleeve process</Link> with the L-sealed pack you need. Confirm the required film coverage and pack handling using samples.</p>
  </div></section>;
}
