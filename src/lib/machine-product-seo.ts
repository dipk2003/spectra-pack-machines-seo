import type { ProductData } from './data';
import { buildMetaDescription } from './seo';
import { machineDetailsModifiedAt } from './machine-purchase-details';
import { WEB_SEALER_LOCAL_UPDATED_AT, WEB_SEALER_MODEL_SLUGS } from './web-sealer-local';
import { L_SEALER_PRODUCT_SLUG, L_SEALER_SELECTION_UPDATED_AT } from './l-sealer-selection';

export const MACHINE_PRODUCT_SEO_UPDATED_AT = '2026-12-16';

// Distinguish the official model pages for the report's primary buyer searches.
const LOCAL_BUYER_TITLES: Readonly<Record<string, string>> = {
  [L_SEALER_PRODUCT_SLUG]: 'L Sealer with Shrink Tunnel Machine in Vasai',
  'web-sealer-machine': 'Web Sealer Machine with Shrink Tunnel Options',
  'shrink-tunnel-machine': 'SPST-101 Shrink Tunnel Machine in Vasai',
  'portable-shrink-tunnel': 'Portable Shrink Tunnel Machine in Vasai near Mumbai',
  'automatic-liquid-filling-line-setup': 'Automatic Liquid Filling Line Supplier in Vasai',
  '6-head-liquid-filling-machine': '6 Head Liquid Filling Machine Supplier in Vasai',
  'pallet-stretch-wrapping': 'Pallet Stretch Wrapping Machine Supplier in Vasai',
  'pvc-belt-conveyor': 'PVC Belt Conveyor for Packaging Lines in Vasai',
  'double-door-chamber-vacuum-machine-with-conveyor': 'Double Chamber Vacuum Packaging Machine in Vasai',
  'band-sealer-machine': 'Continuous Band Sealer Machine Supplier in Vasai',
};

export function machineProductTitle(product: Pick<ProductData, 'slug' | 'title'> & { seoTitle?: string }) {
  return LOCAL_BUYER_TITLES[product.slug] || product.seoTitle || product.title;
}

// Local buyer intents from the owner's keyword report; scope remains truthful.
const LOCAL_BUYER_DESCRIPTIONS: Readonly<Record<string, string>> = {
  [L_SEALER_PRODUCT_SLUG]: 'Compare the SPLST-302 semi automatic L-sealer and shrink tunnel from our Vasai factory. Review pack fit, film, trials and complete-system quotation scope.',
  'web-sealer-machine': 'Web sealer machines with shrink tunnel options from our Vasai factory near Mumbai. Compare four bottle and box models, demonstrations and quotation scope.',
  'shrink-tunnel-machine': 'SPST-101 shrink tunnel machine in Vasai near Mumbai. Compare heat-shrink clearance, film, conveyor options and indicative prices. Request a quote.',
  'portable-shrink-tunnel': 'Portable shrink tunnel machine supply from Vasai near Mumbai. Review pack clearance, film, power supply and the indicative price before requesting a quote.',
  'automatic-web-sealer-with-shrink-tunnel-bottles': 'Automatic bottle web sealer with shrink tunnel, manufactured in Chinchoti, Vasai near Mumbai. Review bundle patterns, film and line integration. Get a quote.',
  'automatic-web-sealer-with-shrink-tunnel-box': 'Automatic web sealer with shrink tunnel for boxes, manufactured in Chinchoti, Vasai. Review carton sizes, film and output. Request a configuration quote.',
  'semi-automatic-web-sealer-with-shrink-tunnel-bottles': 'Semi automatic bottle web sealer with shrink tunnel from our Chinchoti, Vasai factory. Compare operator loading, bundle patterns and price scope.',
  'semi-automatic-web-sealer-with-shrink-tunnel': 'Semi automatic web sealer with shrink tunnel for boxes from our Chinchoti, Vasai factory. Review loading, pack dimensions and indicative pricing.',
  'automatic-liquid-filling-line-setup': 'Automatic liquid filling line supply from Vasai near Mumbai. Plan bottle filling, capping, labelling, trials and a complete-system quotation.',
  '6-head-liquid-filling-machine': '6 head liquid filling machine supply from Vasai near Mumbai. Review liquid properties, fill volumes, per-head trials and the selected configuration price.',
  'pallet-stretch-wrapping': 'Pallet stretch wrapping machine supply from Vasai near Mumbai. Compare pallet loads, wrap patterns, film and indicative pricing for your warehouse.',
  'pvc-belt-conveyor': 'PVC belt conveyor supply from Vasai near Mumbai for packaging lines. Review belt width, load, layout and the guide rate per metre. Get a complete quote.',
  'double-door-chamber-vacuum-machine-with-conveyor': 'Double chamber vacuum packaging machine supply from Vasai near Mumbai. Review bags, chamber fit, conveyors and base-unit versus complete-system pricing.',
  'band-sealer-machine': 'Continuous band sealer machine supply from Vasai near Mumbai. Review pouch material, filled weight, sealing trials and indicative model prices.',
};

// Selection topics describe what to review, without adding unverified ratings.
const SELECTION_SUMMARIES: Readonly<Record<string, string>> = {
  'automatic-carton-taping-with-box-strapping': 'Compare carton sizes, tape and strap options for your packing line.',
  'semi-automatic-web-sealer-with-shrink-tunnel-bottles': 'Review bottle grouping, film and finished bundle output.',
  'web-sealer-machine': 'Compare shrink film sealing, feeding options and tunnel integration.',
  'automatic-turntable-machine': 'Review bottle accumulation, transfer height and conveyor integration.',
  'automatic-capping-machine': 'Compare bottle closures, cap feeding and torque requirements.',
  'automatic-bottle-labeling-machine': 'Review label placement, bottle formats and roll specifications.',
  'automatic-liquid-filling-line-setup': 'Compare filling, capping, labeling and conveyor integration.',
  'auger-filler-machine': 'Review powder dosing, fill weights, auger tooling and cleaning.',
  '6-head-liquid-filling-machine': 'Review fill volumes, nozzle options and per-head accuracy trials.',
  'automatic-web-sealer-with-shrink-tunnel-bottles': 'Review bottle grouping, shrink film and line integration.',
  'portable-shrink-tunnel': 'Review pack clearance, shrink film and installation requirements.',
  'shrink-tunnel-machine': 'Review heat shrink wrapping, tunnel clearance, film and conveyor options.',
  'l-sealer-with-shrink-tunnel-machine': 'Review pack sizes, shrink film and sealing station options.',
  'sleeve-shrink-wrapping-machine': 'Review container sizes, sleeve placement and shrink trials.',
  'semi-automatic-web-sealer-with-shrink-tunnel': 'Review carton dimensions, operator loading and shrink film.',
  'pallet-stretch-wrapping': 'Compare pallet sizes, load weights, film options and wrap patterns.',
  'double-door-chamber-vacuum-machine-with-conveyor': 'Review chamber fit, bag seals and product trials.',
  'heavy-duty-roller-conveyor': 'Review carton loads, roller spacing, transfer heights and layout.',
  'flexible-roller-conveyor': 'Review adjustable layouts, carton handling and loading access.',
  'heavy-duty-slat-chain-conveyor': 'Review product loads, slat layout and packing line transfers.',
  'u-type-slat-conveyor': 'Review return layouts, product transfers and working heights.',
  'pvc-belt-conveyor': 'Compare belt widths, product handling and line integration.',
  'modular-belt-conveyor': 'Review belt layout, product support and cleaning access.',
  'horizontal-band-sealer-machine': 'Review pouch materials, filled weights and conveyor support.',
  'horizontal-band-sealer-master-model': 'Review pouch sizes, seal quality and handling options.',
  'vertical-band-sealer-machine-indian-model': 'Review upright pouch support, materials and seal trials.',
  'automatic-web-sealer-with-shrink-tunnel-box': 'Review carton sizes, shrink film and conveyor integration.',
  'band-sealer-machine': 'Compare pouch materials, seal settings and continuous feeding.',
  'tube-sealing-machine': 'Review tube materials, dimensions, coding options and closure trials.',
  'impulse-sealing-machine': 'Review bag materials, seal lengths and operator handling.',
  'dh-sealing-machine': 'Review bag sizes, seal requirements and working height.',
  'pneumatic-vertical-sealing-machine-flame-proof': 'Review bag sizes, air supply and model documentation.',
  'mobile-sealer-machine': 'Review bag positioning, seal lengths and movable stand access.',
};

export function plainProductText(value: string) {
  return value.replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/\s+/g, ' ').trim();
}

export function machineProductDescription(product: Pick<ProductData, 'slug' | 'title' | 'shortDesc'> & { seoDesc?: string }) {
  if (LOCAL_BUYER_DESCRIPTIONS[product.slug]) return LOCAL_BUYER_DESCRIPTIONS[product.slug];
  const summary = SELECTION_SUMMARIES[product.slug];
  if (!summary) return buildMetaDescription(plainProductText(product.seoDesc || ''), plainProductText(product.shortDesc));
  const description = `${plainProductText(product.title)}. ${summary}`;
  const branded = `${description} Get a quote from Spectra Pack Machines.`;
  return buildMetaDescription(branded.length <= 160 ? branded : `${description} Request a quote.`, product.shortDesc);
}

export function machineProductModifiedAt(slug: string, storedDate: string) {
  const detailsDate = machineDetailsModifiedAt(slug, storedDate);
  const familyUpdated = slug === 'web-sealer-machine' || WEB_SEALER_MODEL_SLUGS.some(model => model === slug)
    ? Date.parse(WEB_SEALER_LOCAL_UPDATED_AT) : 0;
  const lSealerUpdated = slug === L_SEALER_PRODUCT_SLUG ? Date.parse(L_SEALER_SELECTION_UPDATED_AT) : 0;
  return new Date(Math.max(detailsDate?.getTime() || 0, Date.parse(MACHINE_PRODUCT_SEO_UPDATED_AT), familyUpdated, lSealerUpdated));
}
