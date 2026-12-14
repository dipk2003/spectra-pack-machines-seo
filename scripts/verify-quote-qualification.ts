import assert from 'node:assert/strict';
import { assessQuoteQualification, createQuoteQualification, qualifyQuoteLeadInput, QuoteQualificationError } from '../src/lib/quote-qualification';

const ready = {
  ...createQuoteQualification(), businessStage: 'operating', purchaseTimeline: 'within-14-days',
  budgetStatus: 'approved', budgetAmount: '500000', budgetCurrency: 'INR', purchaseRole: 'owner',
};
assert.equal(assessQuoteQualification(ready).status, 'ready');
assert.equal(assessQuoteQualification({ ...ready, businessStage: 'expansion', budgetCurrency: 'usd', budgetAmount: '7500.50' }).qualification.budgetCurrency, 'USD');
assert.equal(assessQuoteQualification({ ...ready, businessStage: 'confirmed-customer', purchaseRole: 'dealer', purchaseTimeline: 'within-30-days' }).status, 'ready');
for (const [key, value] of [
  ['businessStage', 'planning'], ['purchaseTimeline', 'later'], ['purchaseTimeline', 'researching'],
  ['budgetStatus', 'pending'], ['budgetStatus', 'not-set'], ['purchaseRole', 'research'],
]) {
  assert.equal(assessQuoteQualification({ ...ready, [key]: value }).status, 'not-ready', `${key}: ${value}`);
}
for (const input of [null, {}, [], { ...ready, budgetAmount: '0' }, { ...ready, budgetAmount: '-1' },
  { ...ready, budgetAmount: 'NaN' }, { ...ready, budgetAmount: 'Infinity' }, { ...ready, budgetAmount: '1000000000001' },
  { ...ready, budgetCurrency: '<x>' }, { ...ready, businessStage: 'unknown' }, { ...ready, purchaseRole: 123 }]) {
  assert.equal(assessQuoteQualification(input).status, 'incomplete');
}
const input = { source: 'product-web-sealer-machine', qualification: ready, company: ' Example Factory ', message: 'Pack bottles; 20 packs/minute.', attribution: { gclid: 'fixture' } };
const qualified = qualifyQuoteLeadInput(input);
assert.equal(qualified.company, 'Example Factory');
assert.match(String(qualified.message), /Approved budget: INR 500000/);
assert.match(String(qualified.message), /sales team to verify/);
assert.match(String(qualified.message), /Pack bottles; 20 packs\/minute\./);
assert.deepEqual(qualified.attribution, input.attribution);
assert.equal(input.company, ' Example Factory ', 'Input must not be mutated');
for (const source of ['contact', 'contact-contextual', 'seo-location-page', 'header-quotation-modal', 'product-l-sealer', 'blog-guide', 'export-guide', 'category-page', 'homepage-lead-magnet']) {
  assert.throws(() => qualifyQuoteLeadInput({ source, company: 'Factory', message: 'Request' }), QuoteQualificationError, source);
  assert.throws(() => qualifyQuoteLeadInput({ source, company: 'Factory', qualification: { ...ready, businessStage: 'planning' } }), (e: unknown) => e instanceof QuoteQualificationError && e.status === 'not-ready', source);
}
assert.throws(() => qualifyQuoteLeadInput({ ...input, company: ' ' }), /company name is required/);
assert.throws(() => qualifyQuoteLeadInput({ ...input, message: '' }), /machine or packaging requirement/);
assert.throws(() => qualifyQuoteLeadInput({ source: ' ' }), QuoteQualificationError);
for (const source of ['contact-service']) {
  const other = { source, message: 'Existing service or catalog request' };
  assert.equal(qualifyQuoteLeadInput(other), other, `${source} must remain a separate request flow`);
}
console.log('Purchase qualification: urgent buyers accepted; planning/unapproved/missing details rejected; CRM notes and separate service route verified.');
