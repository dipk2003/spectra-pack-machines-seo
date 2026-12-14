export const QUOTE_BUSINESS_STAGES = [
  ['operating', 'Business is already operating'],
  ['expansion', 'Expanding an operating business'],
  ['confirmed-customer', 'Dealer with a confirmed customer requirement'],
  ['planning', 'Business has not started / researching'],
] as const;
export const QUOTE_TIMELINES = [
  ['within-14-days', 'Order planned within 7–14 days'],
  ['within-30-days', 'Order planned within 30 days'],
  ['later', 'More than 30 days away'],
  ['researching', 'Researching options; no order date'],
] as const;
export const QUOTE_BUDGET_STATES = [
  ['approved', 'Budget approved for this purchase'],
  ['pending', 'Budget approval is pending'],
  ['not-set', 'Budget has not been decided'],
] as const;
export const QUOTE_ROLES = [
  ['owner', 'Owner / purchase decision-maker'],
  ['purchase-team', 'Authorised purchase / production team'],
  ['dealer', 'Dealer buying for a confirmed customer'],
  ['research', 'Researching for a possible future purchase'],
] as const;

export type QuoteQualification = {
  businessStage: string;
  purchaseTimeline: string;
  budgetStatus: string;
  budgetAmount: string;
  budgetCurrency: string;
  purchaseRole: string;
};

export const createQuoteQualification = (): QuoteQualification => ({
  businessStage: '', purchaseTimeline: '', budgetStatus: '',
  budgetAmount: '', budgetCurrency: 'INR', purchaseRole: '',
});

export const QUOTE_PLANNING_MESSAGE = 'Purchase quotations are for operating businesses or confirmed expansion, with an approved budget and an order planned within 30 days. Explore the machine guides while you plan, then return when these details are confirmed.';

type Assessment = {
  status: 'ready' | 'incomplete' | 'not-ready';
  message: string;
  qualification: QuoteQualification;
};

export function assessQuoteQualification(input: unknown): Assessment {
  const raw = input && typeof input === 'object' && !Array.isArray(input)
    ? input as Record<string, unknown> : {};
  const read = (key: keyof QuoteQualification) => typeof raw[key] === 'string' ? raw[key].trim().slice(0, 80) : '';
  const qualification: QuoteQualification = {
    businessStage: read('businessStage'), purchaseTimeline: read('purchaseTimeline'),
    budgetStatus: read('budgetStatus'), budgetAmount: read('budgetAmount'),
    budgetCurrency: read('budgetCurrency').toUpperCase(), purchaseRole: read('purchaseRole'),
  };
  const { businessStage, purchaseTimeline, budgetStatus, budgetAmount, budgetCurrency, purchaseRole } = qualification;
  if (businessStage === 'planning' || ['later', 'researching'].includes(purchaseTimeline)
    || ['pending', 'not-set'].includes(budgetStatus) || purchaseRole === 'research') {
    return { status: 'not-ready', message: QUOTE_PLANNING_MESSAGE, qualification };
  }
  const known = (options: readonly (readonly [string, string])[], value: string) => options.some(([key]) => key === value);
  const amount = Number(budgetAmount);
  if (!known(QUOTE_BUSINESS_STAGES, businessStage) || !known(QUOTE_TIMELINES, purchaseTimeline)
    || budgetStatus !== 'approved' || !known(QUOTE_ROLES, purchaseRole)
    || !/^\d+(?:\.\d{1,2})?$/.test(budgetAmount) || !Number.isFinite(amount) || amount <= 0 || amount > 1e12
    || !/^[A-Z]{3}$/.test(budgetCurrency)) {
    return { status: 'incomplete', message: 'Confirm your business stage, order timeline, approved budget, currency and purchase role to continue.', qualification };
  }
  return { status: 'ready', message: '', qualification };
}

export class QuoteQualificationError extends Error {
  constructor(public readonly status: 'incomplete' | 'not-ready', message: string) {
    super(message);
    this.name = 'QuoteQualificationError';
  }
}

const label = (options: readonly (readonly [string, string])[], key: string) => options.find(([value]) => value === key)?.[1] || key;

/** Validate public purchase forms before creating a CRM lead or sending notifications. */
export function qualifyQuoteLeadInput(body: Record<string, unknown>): Record<string, unknown> {
  const source = (typeof body.source === 'string' ? body.source.trim() : '') || 'contact';
  const purchaseSource = source.startsWith('product-') || [
    'contact', 'contact-contextual', 'seo-location-page', 'header-quotation-modal',
    'blog-guide', 'export-guide', 'category-page', 'homepage-lead-magnet',
  ].includes(source);
  if (!purchaseSource) return body;
  if (!body.qualification) {
    throw new QuoteQualificationError('incomplete', 'Please reload this quotation form and confirm your business, order date, approved budget and purchase role.');
  }
  const assessment = assessQuoteQualification(body.qualification);
  if (assessment.status !== 'ready') throw new QuoteQualificationError(assessment.status, assessment.message);
  if (typeof body.company !== 'string' || !body.company.trim()) {
    throw new QuoteQualificationError('incomplete', 'Your operating company name is required for a purchase quotation.');
  }
  if (typeof body.message !== 'string' || !body.message.trim()) {
    throw new QuoteQualificationError('incomplete', 'Share your machine or packaging requirement for a purchase quotation.');
  }
  const q = assessment.qualification;
  const summary = [
    'Purchase readiness (customer-provided; sales team to verify):',
    `Business stage: ${label(QUOTE_BUSINESS_STAGES, q.businessStage)}`,
    `Planned order: ${label(QUOTE_TIMELINES, q.purchaseTimeline)}`,
    `Approved budget: ${q.budgetCurrency} ${q.budgetAmount}`,
    `Purchase role: ${label(QUOTE_ROLES, q.purchaseRole)}`,
  ].join('\n');
  return { ...body, company: body.company.trim(), message: `${summary}\n\n${typeof body.message === 'string' ? body.message : ''}` };
}
