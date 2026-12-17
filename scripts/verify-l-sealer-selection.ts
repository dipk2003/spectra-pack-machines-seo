import assert from 'node:assert/strict';
import { PRODUCTS } from '../src/lib/data';
import { L_SEALER_PRODUCT_SLUG, L_SEALER_SELECTION_FAQS, L_SEALER_SELECTION_ROWS, L_SEALER_SELECTION_UPDATED_AT, lSealerQuoteHref } from '../src/lib/l-sealer-selection';
import { machineSearchFaqs } from '../src/lib/machine-search-faqs';
import { machinePriceGuidance, machinePriceOffers } from '../src/lib/machine-price-guidance';
import { machineProductTitle, machineProductDescription, machineProductModifiedAt } from '../src/lib/machine-product-seo';
import { MODEL_GUIDE_PROFILES, modelGuideHref } from '../src/lib/model-guides';
import { videosForProduct } from '../src/lib/product-videos';

const seed = PRODUCTS.find(product => product.slug === 'l-sealer-with-shrink-tunnel-machine-indian');
assert.ok(seed);
const product = { ...seed, slug: L_SEALER_PRODUCT_SLUG, title: 'L Sealer with Shrink Tunnel Machine' };
assert.equal(product.modelNo, 'SPLST-302');
assert.equal(L_SEALER_SELECTION_UPDATED_AT, '2026-12-17');
assert.ok(L_SEALER_SELECTION_ROWS.some(row => /operator/i.test(row.semi) && /feeding/i.test(row.automatic)));
assert.ok(L_SEALER_SELECTION_ROWS.some(row => /film/i.test(row.topic) && /height/.test(row.semi)));
assert.ok(L_SEALER_SELECTION_ROWS.some(row => /output/i.test(row.topic) && /operator count/.test(row.semi) && /rejects/.test(row.automatic)));

const pricing = machinePriceGuidance(product.slug);
assert.ok(pricing);
assert.equal(pricing.scope, 'components');
assert.deepEqual(pricing.items, [{ label: 'Manual L-sealing station', amount: 43500, unit: 'machine' }]);
assert.equal(machinePriceOffers(pricing, 'https://spectrapackmachines.com/products/' + product.slug), undefined, 'Never advertise a station price as a full-system Offer');

const faqs = machineSearchFaqs(product);
for (const faq of L_SEALER_SELECTION_FAQS) {
  assert.equal(faqs.filter(item => item.q === faq.q).length, 1, 'One visible/schema answer for each new buying question');
  assert.equal(faqs.find(item => item.q === faq.q)?.a, faq.a);
}
assert.ok(faqs.some(faq => /complete-system quotation/.test(faq.a) && /Manual L-sealing station/.test(faq.a)));
const other = PRODUCTS.find(item => item.slug === 'shrink-tunnel-machine')!;
const otherQuestions = new Set(machineSearchFaqs(other).map(faq => faq.q));
assert.ok(L_SEALER_SELECTION_FAQS.every(faq => !otherQuestions.has(faq.q)), 'L-sealer questions stay scoped to the published L-sealer');

const quote = new URL(lSealerQuoteHref({ ...product, categorySlug: 'shrink-wrapping-machines' }), 'https://spectrapackmachines.com');
assert.equal(quote.pathname, '/contact');
assert.equal(quote.searchParams.get('product'), L_SEALER_PRODUCT_SLUG, 'Select the existing published family in the CRM form');
assert.equal(quote.searchParams.get('category'), 'shrink-wrapping-machines');
assert.equal(quote.searchParams.get('source'), 'l-sealer-selection');
assert.equal(quote.searchParams.get('machine'), product.title, 'Keep the visible product selection and submitted machine interest consistent');
assert.ok(!quote.href.includes('fully-automatic-l-sealer-with-shrink-tunnel-machine'), 'No unpublished automatic product route');

assert.ok(MODEL_GUIDE_PROFILES[product.slug]);
assert.equal(modelGuideHref(product.slug, 'buying-guide'), '/products/l-sealer-with-shrink-tunnel-machine/buying-guide');
assert.equal(modelGuideHref(product.slug, 'trial-checklist'), '/products/l-sealer-with-shrink-tunnel-machine/trial-checklist');
assert.deepEqual(videosForProduct(product.slug).map(video => video.id), ['2yqCNxV5rpg', '3oNJkF_m9fc']);
assert.equal(videosForProduct('fully-automatic-l-sealer-with-shrink-tunnel-machine').length, 0, 'Do not relabel generic demos as a verified automatic model');
assert.equal(machineProductTitle(product), 'L Sealer with Shrink Tunnel Machine in Vasai');
assert.match(machineProductDescription(product), /SPLST-302 semi automatic/);
assert.match(machineProductDescription(product), /complete-system quotation scope/);
assert.equal(machineProductModifiedAt(product.slug, '2026-12-01').toISOString(), '2026-12-17T00:00:00.000Z');
assert.equal(machineProductModifiedAt(product.slug, '2026-12-20').toISOString(), '2026-12-20T00:00:00.000Z', 'Keep later CMS edits');
assert.equal(machineProductTitle({ slug: 'web-sealer-machine', title: 'Web Sealer Machine' }), 'Web Sealer Machine with Shrink Tunnel Options');

console.log('Passed: published L-sealer selection, component/full-system price separation, shared FAQ answers, genuine resources, scoped metadata/dates and contextual CRM quote links.');
