import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

const base = (process.argv[2] || 'http://127.0.0.1:3217').replace(/\/$/, '');
const canonicalBase = 'https://spectrapackmachines.com';
const markets = [['noida', 'Noida'], ['greater-noida', 'Greater Noida'], ['vasai', 'Vasai'], ['mumbai', 'Mumbai']];
const models = ['automatic-web-sealer-with-shrink-tunnel-bottles', 'semi-automatic-web-sealer-with-shrink-tunnel-bottles', 'automatic-web-sealer-with-shrink-tunnel-box', 'semi-automatic-web-sealer-with-shrink-tunnel'];
const decode = value => value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const plain = value => decode(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const results = [];
async function read(path, status = 200, init) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(45000), ...init });
  assert.equal(response.status, status, `${path}: HTTP status`);
  return { response, html: await response.text() };
}
function checkCanonical(html, path) {
  const tags = html.match(/<link\b[^>]*>/g) || [];
  assert(tags.some(tag => /rel="canonical"/.test(tag) && tag.includes(`href="${canonicalBase + path}"`)), `${path}: self canonical`);
}
for (const [slug, name] of markets) {
  const path = `/${slug}/web-sealer-machine`;
  const { html } = await read(path);
  checkCanonical(html, path);
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map(match => plain(match[1]));
  assert.deepEqual(headings, [`Web Sealer Machine with Shrink Tunnel in ${name}`], `${path}: one focused H1`);
  for (const model of models) assert(html.includes(`href="/products/${model}"`), `${path}: linked model ${model}`);
  for (const id of ['nMFK3LHtfgw', 'N0bWwvbK6xw', 'cF0gjLkhPp4', 'nwnB5cqE2Mc']) {
    assert(html.includes(`https://www.youtube.com/watch?v=${id}`), `${path}: reviewed model demonstration ${id}`);
  }
  for (const [other] of markets.filter(([other]) => other !== slug)) assert(html.includes(`href="/${other}/web-sealer-machine"`), `${path}: market crosslink ${other}`);
  assert(html.includes('3042397258996185785'), `${path}: exact factory Maps CID`);
  assert(html.includes('Chinchoti') && html.includes('Vasai East'), `${path}: real manufacturing location`);
  const scripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(match => {
    const value = JSON.parse(match[1]); return Array.isArray(value) ? value : [value];
  });
  const faq = scripts.find(item => item['@type'] === 'FAQPage');
  assert(faq?.mainEntity?.length >= 4, `${path}: useful FAQs`);
  const visible = plain(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, ''));
  for (const question of faq.mainEntity) {
    assert(visible.includes(plain(question.name)), `${path}: visible FAQ question`);
    assert(visible.includes(plain(question.acceptedAnswer.text)), `${path}: visible FAQ answer`);
  }
  const itemList = scripts.find(item => item['@id'] === canonicalBase + path + '#models');
  assert.equal(itemList?.itemListElement?.length, 4, `${path}: four canonical model references`);
  assert(itemList.itemListElement.every(item => item.item['@id'].endsWith('#product')), `${path}: product entity links`);
  const quoteLinks = [...html.matchAll(/href="(\/contact\?[^"<>]+)"/g)].map(match => new URL(decode(match[1]), canonicalBase));
  assert(quoteLinks.some(url => url.searchParams.get('city') === slug && url.searchParams.get('product') === 'web-sealer-machine' && url.searchParams.get('location') === `${name}, ${slug === 'noida' || slug === 'greater-noida' ? 'Uttar Pradesh' : 'Maharashtra'}`), `${path}: preselected quotation location`);
  results.push({ path, status: 200, title: headings[0], modelCount: 4, faqCount: faq.mainEntity.length, passed: true });
}
for (const slug of ['web-sealer-machine', ...models]) {
  const path = `/products/${slug}`;
  const { html } = await read(path);
  checkCanonical(html, path);
  for (const [market] of markets) assert(html.includes(`href="/${market}/web-sealer-machine"`), `${path}: market discovery links`);
  assert(html.includes('Catalogue configurations and indicative machine prices'), `${path}: model comparison visible`);
  results.push({ path, status: 200, passed: true });
}
const { response: alias } = await read('/web-sealer-with-shrink-tunnel', 308, { redirect: 'manual' });
assert.equal(new URL(alias.headers.get('location'), base).pathname, '/products/web-sealer-machine');
for (const path of ['/greater-noida/band-sealer-machine', '/vasai/not-a-machine']) await read(path, 404);
const { html: sitemap } = await read('/sitemap.xml');
for (const [market] of markets) assert.equal(sitemap.split(`<loc>${canonicalBase}/${market}/web-sealer-machine</loc>`).length - 1, 1, `${market}: single sitemap URL`);
const { html: factory } = await read('/factory');
for (const [market] of markets) assert(factory.includes(`href="/${market}/web-sealer-machine"`), 'Factory links to target markets');
assert(factory.includes('/catalog/spectra-pack-machines-catalog.pdf?v=20261217'), 'Versioned corrected catalogue download');
await read('/contact');
const { html: robots } = await read('/robots.txt');
assert(!/User-Agent:\s*Google-Extended\s+Disallow:\s*\//i.test(robots), 'No Google-Extended blanket block');
const report = { checkedAt: new Date().toISOString(), base, passed: true, checks: results, additional: ['factory links', 'focused route bounds', 'redirect', 'sitemap deduplication', 'public crawl access', 'contact availability'], limitation: 'HTTP/render verification; this is not a Google rank, Maps rank or Gemini recommendation measurement.' };
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
