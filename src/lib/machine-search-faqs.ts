import { COMPANY_INFO, type ProductData } from './data';
import { machineBuyingGuide } from './machine-buying-guide';
import { machinePriceGuidance, machinePriceSummary, formatMachinePrice } from './machine-price-guidance';
import { isManufacturedMachine } from './manufacturing-scope';

/** The same answers are rendered visibly and used in the Product FAQ markup. */
export function machineSearchFaqs(product: ProductData) {
  const guide = machineBuyingGuide(product);
  const pricing = machinePriceGuidance(product.slug);
  const name = product.title.replace(/\*\*/g, '').trim();
  const price = !pricing
    ? `Request a configuration-specific quotation for ${name}. No complete-machine price is published for this model. ${guide.price}`
    : pricing.scope === 'components'
      ? `${name} requires a complete-system quotation. Published component guides are ${pricing.items.map(item => `${item.label}: ${formatMachinePrice(item.amount)} per ${item.unit}`).join('; ')}. ${pricing.note}`
      : `${machinePriceSummary(pricing)} is the published indicative guide for ${name}. ${pricing.note} Confirm GST, freight, installation, training, delivery and warranty in the written quotation.`;
  const answers = [
    { q: `What should I check before buying ${name}?`, a: `${guide.overview || product.shortDesc} Selection checks: ${guide.checks.join('; ')}.` },
    { q: `What is the price of ${name} in India?`, a: price },
    { q: `How should I test ${name} before ordering?`, a: guide.trial },
    { q: `Where can I arrange a ${name} discussion or sample trial near Mumbai?`,
      a: `${isManufacturedMachine(product.slug) ? 'This machine family is manufactured at our Chinchoti factory.' : 'This machine is offered for supply; confirm its original manufacturer and the demonstration arrangement with our team.'} Our factory is at ${COMPANY_INFO.factory}. Call ${COMPANY_INFO.phone[0]} to confirm the appointment, machine availability and trial material before travelling. Use the factory visit page for the exact Google Maps listing.` },
  ];
  if (product.slug === 'shrink-tunnel-machine') answers.unshift(
    { q: 'What is a shrink tunnel machine, also called a heat shrink tunnel?', a: 'A shrink tunnel applies controlled heat to a product already wrapped in compatible shrink film. The film contracts around the pack as it travels through the tunnel. The tunnel is the shrinking stage; a separate sealer or wrapper prepares the film around the product.' },
    { q: 'How is a shrink tunnel different from a web sealer or L-sealer?', a: 'A web sealer forms a sleeve around a suitable bottle bundle or grouped pack. An L-sealer makes an L-shaped seal around a suitable film-enclosed product. Both can feed a shrink tunnel, which then shrinks the film. Match the sealing method, pack dimensions, film and tunnel clearance as one system.' },
  );
  if (product.slug === 'pallet-stretch-wrapping') answers.unshift(
    { q: 'Is a pallet stretch wrapping machine the same as a shrink wrapping machine?', a: 'No. Pallet stretch wrapping tensions stretch film around a unit load to help contain it. Shrink wrapping uses suitable shrink film and heat. Select the wrapping process around the pallet, load stability, handling method and transport requirements rather than treating the films or machines as interchangeable.' },
  );
  const keys = new Set(answers.map(item => item.q.toLowerCase()));
  return [...answers, ...product.faqs.filter(item => !keys.has(item.q.trim().toLowerCase()))];
}
