import assert from 'node:assert/strict';
import { PRODUCTS, COMPANY_INFO } from '../src/lib/data';
import { MODEL_GUIDE_PROFILES, modelGuideHref } from '../src/lib/model-guides';
import {
  WEB_SEALER_LOCAL_UPDATED_AT, WEB_SEALER_MARKETS, WEB_SEALER_MODEL_SLUGS,
  getWebSealerMarket, webSealerMarketHref, webSealerQuoteHref,
} from '../src/lib/web-sealer-local';

assert.equal(WEB_SEALER_LOCAL_UPDATED_AT, '2026-12-17');
assert.deepEqual(WEB_SEALER_MARKETS.map(market => market.slug), ['noida', 'greater-noida', 'vasai', 'mumbai']);
assert.equal(getWebSealerMarket('unknown-market'), undefined);
assert.equal(getWebSealerMarket('noida')?.name, 'Noida');
assert.equal(new Set(WEB_SEALER_MODEL_SLUGS).size, 4);
assert.deepEqual(new Set(WEB_SEALER_MODEL_SLUGS), new Set([
  'automatic-web-sealer-with-shrink-tunnel-bottles',
  'semi-automatic-web-sealer-with-shrink-tunnel-bottles',
  'automatic-web-sealer-with-shrink-tunnel-box',
  'semi-automatic-web-sealer-with-shrink-tunnel',
]));

for (const slug of WEB_SEALER_MODEL_SLUGS) {
  const model = PRODUCTS.find(product => product.slug === slug);
  assert.ok(model, `Existing catalogue model: ${slug}`);
  assert.ok(MODEL_GUIDE_PROFILES[slug], `Reviewed model guide profile: ${slug}`);
  assert.equal(modelGuideHref(slug, 'buying-guide'), `/products/${slug}/buying-guide`);
  assert.equal(modelGuideHref(slug, 'trial-checklist'), `/products/${slug}/trial-checklist`);
}

const unique = (values: string[], label: string) => assert.equal(new Set(values).size, WEB_SEALER_MARKETS.length, label);
unique(WEB_SEALER_MARKETS.map(market => market.summary), 'Distinct market summaries');
unique(WEB_SEALER_MARKETS.map(market => market.planningHeading), 'Distinct planning topics');
unique(WEB_SEALER_MARKETS.map(market => market.planningIntro), 'Distinct delivery planning');
unique(WEB_SEALER_MARKETS.map(market => market.trialChecks.join('\n')), 'Distinct trial preparation');
unique(WEB_SEALER_MARKETS.map(market => market.faqs.map(faq => faq.q).join('\n')), 'Distinct buyer questions');

for (const market of WEB_SEALER_MARKETS) {
  const path = webSealerMarketHref(market.slug);
  assert.equal(path, `/${market.slug}/web-sealer-machine`);
  assert.ok(market.summary.includes(market.name));
  assert.ok(market.planningChecks.length >= 3);
  assert.ok(market.trialChecks.length >= 3);
  assert.ok(market.faqs.length >= 3);
  const buyerCopy = [market.summary, market.planningIntro, ...market.planningChecks.map(item => item.detail), ...market.trialChecks, ...market.faqs.map(item => item.a)].join(' ');
  assert.ok(buyerCopy.includes('Chinchoti'), 'Identify the real manufacturing location');
  assert.doesNotMatch(buyerCopy, /(?:guaranteed|same[- ]day) delivery|(?:our|visit our) (?:Noida|Greater Noida|Mumbai) (?:branch|office|factory)|installed (?:at|for)\b/i, 'No invented branch, delivery or customer evidence');
  assert.ok(market.planningChecks.every(item => item.title && item.detail.length > 80));
  const quote = new URL(webSealerQuoteHref(market), COMPANY_INFO.website);
  assert.equal(quote.pathname, '/contact');
  assert.equal(quote.searchParams.get('machine'), 'Web Sealer Machine with Shrink Tunnel');
  assert.equal(quote.searchParams.get('product'), 'web-sealer-machine');
  assert.equal(quote.searchParams.get('location'), `${market.name}, ${market.region}`);
  assert.equal(quote.searchParams.get('city'), market.slug);
  assert.equal(quote.searchParams.get('source'), 'seo-landing');
  assert.equal(quote.searchParams.get('landing'), path);
  for (const slug of WEB_SEALER_MODEL_SLUGS) {
    const model = PRODUCTS.find(product => product.slug === slug)!;
    const modelQuote = new URL(webSealerQuoteHref(market, { ...model, categorySlug: 'shrink-wrapping-machines' }), COMPANY_INFO.website);
    assert.equal(modelQuote.searchParams.get('product'), slug);
    assert.equal(modelQuote.searchParams.get('machine'), model.title);
    assert.equal(modelQuote.searchParams.get('category'), 'shrink-wrapping-machines');
    assert.equal(modelQuote.searchParams.get('location'), `${market.name}, ${market.region}`);
  }
}

assert.match(getWebSealerMarket('noida')!.planningChecks.map(check => check.detail).join(' '), /infeed and discharge heights/);
assert.match(getWebSealerMarket('greater-noida')!.planningChecks.map(check => check.detail).join(' '), /under fit-out/);
assert.match(getWebSealerMarket('vasai')!.planningIntro, /Vasai West head office handles administration/);
assert.match(getWebSealerMarket('mumbai')!.planningChecks.map(check => check.detail).join(' '), /goods-lift or upper-floor/);
assert.equal(new URL(COMPANY_INFO.factoryMapUrl).searchParams.get('cid'), '3042397258996185785');
assert.equal(COMPANY_INFO.factoryAddress.addressLocality, 'Vasai East');

console.log('Passed: four distinct market guides, four existing models and reviewed guide links, exact factory, no fabricated branches, all market/model quote parameters.');
