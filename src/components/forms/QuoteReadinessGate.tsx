'use client';

import { useId, type ReactNode } from 'react';
import Link from 'next/link';
import {
  assessQuoteQualification, QUOTE_BUDGET_STATES, QUOTE_BUSINESS_STAGES,
  QUOTE_ROLES, QUOTE_TIMELINES, type QuoteQualification,
} from '@/lib/quote-qualification';
import styles from './QuoteReadinessGate.module.css';

type Props = { value: QuoteQualification; onChange: (value: QuoteQualification) => void; children: ReactNode; enabled?: boolean };

export default function QuoteReadinessGate({ value, onChange, children, enabled = true }: Props) {
  const id = useId();
  if (!enabled) return <>{children}</>;
  const assessment = assessQuoteQualification(value);
  const update = (key: keyof QuoteQualification, next: string) => onChange({ ...value, [key]: next });
  const choice = (key: keyof QuoteQualification, title: string, options: readonly (readonly [string, string])[]) => (
    <label htmlFor={`${id}-${key}`}>{title} *
      <select id={`${id}-${key}`} className="form-input" required value={value[key]} onChange={(event) => update(key, event.target.value)}>
        <option value="" disabled>Select an option</option>
        {options.map(([option, text]) => <option value={option} key={option}>{text}</option>)}
      </select>
    </label>
  );
  return <>
    <section className={styles.panel} aria-labelledby={`${id}-heading`}>
      <h3 id={`${id}-heading`}>Plan your machine purchase</h3>
      <p>For an operating business or confirmed expansion with an order planned within 30 days. Share your approved budget before adding your quotation details.</p>
      <div className={styles.grid}>
        {choice('businessStage', 'Business stage', QUOTE_BUSINESS_STAGES)}
        {choice('purchaseTimeline', 'Planned order date', QUOTE_TIMELINES)}
        {choice('budgetStatus', 'Budget approval', QUOTE_BUDGET_STATES)}
        {choice('purchaseRole', 'Your purchase role', QUOTE_ROLES)}
        <label htmlFor={`${id}-amount`}>Approved machine budget *
          <input id={`${id}-amount`} className="form-input" type="number" min="0.01" max="1000000000000" step="0.01" inputMode="decimal" required value={value.budgetAmount} onChange={(event) => update('budgetAmount', event.target.value)} placeholder="e.g. 500000" />
        </label>
        <label htmlFor={`${id}-currency`}>Budget currency *
          <input id={`${id}-currency`} className="form-input" required maxLength={3} pattern="[A-Za-z]{3}" value={value.budgetCurrency} onChange={(event) => update('budgetCurrency', event.target.value.toUpperCase())} placeholder="INR, USD, EUR…" autoCapitalize="characters" />
        </label>
      </div>
      <div aria-live="polite">
        {assessment.status === 'not-ready' ? <div className={styles.guidance}>
          <p>{assessment.message}</p><Link href="/products">Explore machines and buying guides</Link>
        </div> : assessment.status === 'ready' ? <p className={styles.ready}>Add your machine requirement and company contact details below. Configuration, final price and dispatch time will be confirmed in your quotation.</p> : null}
      </div>
      <small>For an existing machine or service request, use the service option on our <Link href="/contact?service=Machine%20support">contact page</Link>.</small>
    </section>
    {assessment.status === 'ready' ? children : null}
  </>;
}
