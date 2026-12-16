import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { COMPANY_INFO, PRODUCTS } from '../src/lib/data';
import { machineSearchFaqs } from '../src/lib/machine-search-faqs';
import { machinePriceGuidance } from '../src/lib/machine-price-guidance';
import { machineProductDescription } from '../src/lib/machine-product-seo';
import { buildCatalogSystemInstruction, buildFallbackChatReply } from '../src/lib/chatbot';

async function main() {
  const products = process.env.MACHINE_AUDIT_SNAPSHOT
    ? JSON.parse(await readFile(process.env.MACHINE_AUDIT_SNAPSHOT, 'utf8')) as typeof PRODUCTS
    : PRODUCTS;
  assert.equal(COMPANY_INFO.factoryMapUrl, 'https://www.google.com/maps?cid=3042397258996185785');
  assert.equal(COMPANY_INFO.factoryAddress.postalCode, '401208');
  for (const product of products) {
    const description = machineProductDescription(product);
    assert(description.length <= 160, product.slug + ': concise complete search description');
    const answers = machineSearchFaqs(product);
    assert(answers.length >= 4, product.slug + ': buyer answers');
    assert.equal(new Set(answers.map(answer => answer.q)).size, answers.length);
    assert(answers.some(answer => answer.q.includes(product.title.replace(/\*\*/g, '').trim())));
    assert(answers.some(answer => answer.a.includes('Chinchoti') && answer.a.includes('401208')));
    const price = answers.find(answer => answer.q.startsWith('What is the price'))!;
    if (machinePriceGuidance(product.slug)?.scope === 'components') assert.match(price.a, /complete-system quotation/);
    if (!machinePriceGuidance(product.slug)) assert.match(price.a, /No complete-machine price is published/);
    assert(!answers.some(answer => /guaranteed.*rank|first page guaranteed|five.star rated/i.test(answer.a)));
  }
  for (const text of ['factory address', 'Google Maps directions', 'where is your location', 'about Spectra Pack', 'factory visit']) {
    const answer = buildFallbackChatReply([{ role: 'user', text }], products).reply;
    assert(answer.includes(COMPANY_INFO.factoryMapUrl), text + ': factory map supplied');
    assert(answer.includes('Chinchoti'), text + ': correct visit location');
    assert(!answer.includes('maps/search'), text + ': no ambiguous address search');
  }
  assert(buildCatalogSystemInstruction(products, []).includes(COMPANY_INFO.factoryMapUrl));
  const contact = await readFile('src/app/contact/page.tsx', 'utf8');
  assert(!contact.includes('headOfficeMap'));
  assert(contact.includes('COMPANY_INFO.factoryMapUrl'));
  const layout = await readFile('src/app/layout.tsx', 'utf8');
  assert(layout.includes('address: COMPANY_INFO.factoryAddress'));
  assert(!layout.includes('/#head-office'));
  const productPage = await readFile('src/app/products/[slug]/page.tsx', 'utf8');
  assert(productPage.includes('product={productWithAnswers}') && productPage.includes('productWithAnswers.faqs.map'));
  console.log(`PASS: ${products.length} catalog models have visible/schema buyer-answer parity, honest price scope, exact factory directions, factory-first chatbot replies and one factory location entity.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
