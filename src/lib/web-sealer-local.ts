export const WEB_SEALER_LOCAL_UPDATED_AT = '2026-12-17';

export const WEB_SEALER_MODEL_SLUGS = [
  'automatic-web-sealer-with-shrink-tunnel-bottles',
  'semi-automatic-web-sealer-with-shrink-tunnel-bottles',
  'automatic-web-sealer-with-shrink-tunnel-box',
  'semi-automatic-web-sealer-with-shrink-tunnel',
] as const;

export type WebSealerMarket = {
  slug: string;
  name: string;
  region: string;
  summary: string;
  planningHeading: string;
  planningIntro: string;
  planningChecks: Array<{ title: string; detail: string }>;
  trialHeading: string;
  trialChecks: string[];
  faqs: Array<{ q: string; a: string }>;
};

export const WEB_SEALER_MARKETS: readonly WebSealerMarket[] = [
  {
    slug: 'noida', name: 'Noida', region: 'Uttar Pradesh',
    summary: 'Compare automatic and semi-automatic web sealer systems for bottle bundles and boxes at your Noida production site. Start with the existing line, actual pack and available space; manufacturing and sample-trial coordination take place at our Chinchoti, Vasai East factory.',
    planningHeading: 'Fitting a web sealer into an existing Noida line',
    planningIntro: 'For a Noida or Noida Phase II delivery, connect machine selection to the production layout before arranging dispatch. A machine footprint alone leaves out the loading, discharge and access space needed to operate it.',
    planningChecks: [
      { title: 'Record both conveyor interfaces', detail: 'Share infeed and discharge heights, product travel direction and any accumulation between the filler, sealer, tunnel and next station. Identify who supplies the connecting conveyors and stop signals.' },
      { title: 'Check the installation route', detail: 'Send the delivery PIN, gate and unloading arrangements, doorway clearances and the route to the packing floor. Confirm the selected machine dimensions and electrical requirements against the site survey.' },
      { title: 'Plan the changeover window', detail: 'List the pack formats that must run after installation and the time available to connect the equipment. Agree responsibility for unloading, positioning, commissioning and operator training in the quotation.' },
    ],
    trialHeading: 'Trial the pack and the line interface together',
    trialChecks: [
      'Send representative filled bottles or packed boxes, their dimensions and the production film specification for an agreed factory trial.',
      'Request a continuous trial record that includes feeding, sealing, tunnel transfer, cooling and normal discharge, using the planned staffing.',
      'Record accepted finished packs, rejects and recovery after a normal stop; agree which checks will be repeated at the Noida site.',
    ],
    faqs: [
      { q: 'Where is a web sealer for Noida manufactured?', a: 'Spectra Pack Machines manufactures web sealers with shrink tunnels at Chinchoti, Vasai East, Maharashtra. This Noida page covers machine selection, dispatch and installation planning for your destination. Factory visits are arranged at the Chinchoti address.' },
      { q: 'What is needed to connect the machine to our Noida packing line?', a: 'Share the line layout, infeed and discharge heights, travel direction, pack spacing and upstream/downstream stop requirements. Confirm connecting conveyors, controls, unloading and commissioning responsibilities before accepting the quotation.' },
      { q: 'Can we compare a system before arranging travel from Noida?', a: 'Ask the team to agree a sample submission and a recorded or attended factory trial. Confirm the model, materials, acceptance checks and machine availability before booking travel. Trial and remote-review arrangements are agreed for each enquiry.' },
    ],
  },
  {
    slug: 'greater-noida', name: 'Greater Noida', region: 'Uttar Pradesh',
    summary: 'Plan a web sealer and shrink tunnel for a Greater Noida production project by defining the bottle bundle or box, feeding arrangement and finished-pack target. Compare the four model formats below before requesting a complete-system quotation from our Vasai factory.',
    planningHeading: 'Preparing a Greater Noida site for delivery and commissioning',
    planningIntro: 'For an Ecotech, Surajpur or other Greater Noida destination, identify the exact site and project stage. A new line needs an agreed installation sequence as well as a machine selection.',
    planningChecks: [
      { title: 'Separate project phases', detail: 'State whether the packing hall is operating, under fit-out or awaiting upstream equipment. Share target readiness dates and confirm when access, utilities and operators will be available for commissioning.' },
      { title: 'Freeze the pack and line boundary', detail: 'Define bottle count and grouping pattern or the packed-box envelope. Decide whether grouping, product feeding, transfers and discharge handling belong in this order or another supplier’s scope.' },
      { title: 'Prepare a receiving checklist', detail: 'Provide the delivery PIN and site contact, unloading equipment, storage conditions and placement route. Agree how the machine will be received and positioned if the rest of the production line is not ready.' },
    ],
    trialHeading: 'Agree factory acceptance before the project dispatch',
    trialChecks: [
      'Choose the first production format and the smallest and largest planned packs before the factory acceptance trial.',
      'Trial the agreed film and representative products through the whole sealing-and-shrinking sequence; include a format change and planned restart.',
      'Record unresolved items and agree the difference between factory acceptance, dispatch readiness and commissioning at the Greater Noida site.',
    ],
    faqs: [
      { q: 'Which location details are needed for a Greater Noida quotation?', a: 'Give the exact delivery address and PIN, including the Ecotech area, Surajpur address or other site location where applicable. Share the project stage, access route, unloading plan and expected utility readiness so freight and installation scope can be reviewed.' },
      { q: 'Can a new Greater Noida line be quoted before all equipment is installed?', a: 'Send the proposed layout and available interface drawings. Identify dimensions and utilities still to be confirmed, along with who owns product grouping, conveyors and line controls. A final configuration requires those open points to be agreed.' },
      { q: 'Does this page describe a Greater Noida factory or branch?', a: 'Manufacturing and factory trials are based at Chinchoti, Vasai East, Maharashtra. This page is for Greater Noida supply and site-planning enquiries. Dispatch, commissioning and service arrangements are confirmed in the written project scope.' },
    ],
  },
  {
    slug: 'vasai', name: 'Vasai', region: 'Maharashtra',
    summary: 'Discuss a web sealer with shrink tunnel directly with Spectra Pack Machines at Chinchoti, Vasai East. Compare bottle and box systems, then arrange a model-specific factory visit with your products, film and acceptance questions prepared.',
    planningHeading: 'Making a Vasai factory visit useful',
    planningIntro: 'Machine discussions and sample trials are coordinated at the Chinchoti manufacturing facility. The Vasai West head office handles administration and correspondence; use the exact factory directions below for an agreed machine appointment.',
    planningChecks: [
      { title: 'Confirm the demonstration scope', detail: 'Call before travelling and agree which model, configuration and sample quantity can be reviewed. Catalogue inclusion does not establish that every model is assembled and available on the day.' },
      { title: 'Bring representative production materials', detail: 'Agree the filled bottle sizes, grouping pattern or packed boxes and the intended shrink film. Include a difficult pack, such as the least stable bundle or the largest carton, in the review.' },
      { title: 'Plan collection or local delivery', detail: 'Even for a Vasai destination, share the exact PIN, vehicle access, unloading equipment and placement route. Agree who handles loading, transport, installation and training; proximity does not define the quotation scope.' },
    ],
    trialHeading: 'Observe the complete process at Chinchoti',
    trialChecks: [
      'Watch the pack being grouped or loaded, the film sleeve being sealed and the transfer into the shrink tunnel.',
      'Inspect the cooled pack for seal continuity, film punctures, bundle movement and product condition using agreed acceptance criteria.',
      'Count accepted finished packs with the planned operator work included, then discuss changeover, cleaning, access and the written quotation.',
    ],
    faqs: [
      { q: 'Should I visit the Vasai East factory or the Vasai West office?', a: 'Arrange machine demonstrations and sample trials at the Chinchoti, Vasai East factory. The Vasai West office is the administrative and correspondence location. Confirm the appointment and use the exact factory Maps link before travelling.' },
      { q: 'Are automatic and semi-automatic web sealers available to view in Vasai?', a: 'These are part of the manufactured range, but demonstration availability depends on the machines and configurations ready at the time. Call with your application and agree the model, date and trial materials before making a visit.' },
      { q: 'What should be agreed before collecting a machine from Vasai?', a: 'Confirm the accepted configuration and trial record, machine dimensions, loading arrangement, transport responsibility and safe unloading plan at your destination. Record commissioning, training, warranty and service scope in the written order.' },
    ],
  },
  {
    slug: 'mumbai', name: 'Mumbai', region: 'Maharashtra',
    summary: 'Compare web sealer machines with shrink tunnels for Mumbai bottle-bundling and box-packing requirements. Match automatic or operator-assisted feeding to your packs, then review delivery access and installation space with our Chinchoti, Vasai East manufacturing team.',
    planningHeading: 'Checking access and working space for a Mumbai installation',
    planningIntro: 'Specify the actual receiving location, whether it is in Mumbai or a nearby industrial destination such as Navi Mumbai or Taloja. A regional enquiry still needs an exact address, access survey and unloading plan.',
    planningChecks: [
      { title: 'Measure the complete access route', detail: 'Provide gate, doorway, turning and packing-floor clearances. If goods-lift or upper-floor access is involved, share the relevant dimensions and permitted loads for an engineering review before dispatch.' },
      { title: 'Allow operating and maintenance space', detail: 'Show the sealer, tunnel, film loading position, operator station and discharge area on the layout. Include room for the agreed maintenance access and material movement around the complete system.' },
      { title: 'Agree the delivery appointment', detail: 'Confirm any receiving hours, vehicle restrictions, loading-bay booking and unloading responsibilities with your site. Ask the quotation to separate freight, positioning, electrical connection and commissioning.' },
    ],
    trialHeading: 'Validate packing output within the proposed layout',
    trialChecks: [
      'Compare the available floor plan with the selected model and the room needed for feeding, discharge and normal operator movement.',
      'Trial the actual bottle bundle or box with the intended film, then inspect the cooled pack under its expected dispatch handling.',
      'Include operator loading and finished-pack removal in the output record; agree the site acceptance checks for your Mumbai destination.',
    ],
    faqs: [
      { q: 'Where can Mumbai buyers arrange a web sealer factory trial?', a: 'Factory visits and sample trials are coordinated at Chinchoti, Vasai East, in the Mumbai region. Use the factory address and exact Maps link on this page, and confirm the machine, appointment and trial materials with the team before travelling.' },
      { q: 'What if the Mumbai packing floor has limited access or a goods lift?', a: 'Share the full movement route, doorway and turning clearances, lift dimensions and permitted loads where applicable. The team needs to review the selected machine and handling arrangement before agreeing delivery or installation suitability.' },
      { q: 'Does a Mumbai quotation automatically include delivery and installation?', a: 'Confirm those items explicitly. Ask for freight, unloading, positioning, electrical connection, commissioning, training and any exclusions to be set out in the written quotation for the exact delivery address.' },
    ],
  },
];

export const getWebSealerMarket = (slug: string) => WEB_SEALER_MARKETS.find(market => market.slug === slug);
export const webSealerMarketHref = (slug: string) => `/${slug}/web-sealer-machine`;

export function webSealerQuoteHref(market: Pick<WebSealerMarket, 'slug' | 'name' | 'region'>, product?: { slug: string; title: string; categorySlug?: string }) {
  return '/contact?' + new URLSearchParams({
    machine: product?.title || 'Web Sealer Machine with Shrink Tunnel',
    product: product?.slug || 'web-sealer-machine',
    ...(product?.categorySlug ? { category: product.categorySlug } : {}),
    location: `${market.name}, ${market.region}`,
    city: market.slug,
    source: 'seo-landing',
    landing: webSealerMarketHref(market.slug),
  }).toString();
}
