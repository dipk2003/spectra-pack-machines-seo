export const L_SEALER_SELECTION_UPDATED_AT = '2026-12-17';
export const L_SEALER_PRODUCT_SLUG = 'l-sealer-with-shrink-tunnel-machine';

// Compare work and quotation scope, without creating an unpublished automatic SKU.
export const L_SEALER_SELECTION_ROWS = [
  { topic: 'Product feeding', semi: 'Agree how the operator places the pack, positions the film and starts the cycle.', automatic: 'Define the product infeed, spacing and film-feeding arrangement. Confirm which upstream handling is included.' },
  { topic: 'Pack fit and film', semi: 'Check the loaded product height as well as its length and width, with room for the film and sealing operation.', automatic: 'Review the same pack envelope plus how products are detected, spaced and transferred. Confirm the selected film and change parts.' },
  { topic: 'Accepted output', semi: 'Time loading, sealing, transfer, shrinking and removal with the planned operator count.', automatic: 'Measure good finished packs through the complete proposed line, including feeding interruptions, rejects and restart.' },
  { topic: 'Format changes', semi: 'Trial the adjustments for the smallest and largest products, film replacement and first-pack inspection.', automatic: 'Ask which feed, film and sealing adjustments are required, who makes them and how the first new-format pack is approved.' },
  { topic: 'System quotation', semi: 'Specify the sealer, matching shrink tunnel, transfer, controls and operator work in the written offer.', automatic: 'Request a reviewed configuration and availability confirmation. Agree feeding, controls, tunnel and discharge scope before ordering.' },
] as const;

export const L_SEALER_SELECTION_FAQS = [
  { q: 'How do I choose between a semi-automatic and an automatic L-sealer?', a: 'Compare the actual product envelope, film, available operators, format changes and accepted finished packs per shift. For the published semi-automatic model, include operator loading and pack removal in the trial. For an automatic configuration enquiry, agree product feeding, spacing, film handling, controls and discharge with the team; confirm configuration and availability in the quotation.' },
  { q: 'Does a manual L-sealer price include the complete system and shrink tunnel?', a: 'A manual L-sealing station and a complete semi-automatic sealer-and-tunnel system have different supply scopes. The published manual-station guide price covers that component only. Ask for a complete-system quotation listing the sealer, matching tunnel, transfer, controls, taxes, freight, installation and training before comparing offers.' },
  { q: 'Why does product height matter when selecting an L-sealer?', a: 'The film must pass around the product before the L-shaped seam is made. Product height and film allowance affect fit even when the footprint appears smaller than the listed sealing area. Check the largest loaded pack, the required film and transfer into the tunnel with representative samples and the selected layout drawing.' },
] as const;

export function lSealerQuoteHref(product: { slug: string; title: string; categorySlug?: string }) {
  return '/contact?' + new URLSearchParams({
    product: product.slug,
    machine: product.title,
    ...(product.categorySlug ? { category: product.categorySlug } : {}),
    source: 'l-sealer-selection',
  }).toString();
}
