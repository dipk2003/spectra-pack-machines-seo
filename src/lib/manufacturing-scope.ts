/** Owner-confirmed manufacturing scope; other catalog families are supply enquiries. */
export const isManufacturedMachine = (slug:string) => /(?:^|-)(?:web-sealer|l-sealer)(?:-|$)/.test(slug);
export const MANUFACTURING_SUMMARY = 'Spectra Pack Machines manufactures automatic and semi-automatic web sealers with shrink tunnels and L-sealers in Chinchoti, Vasai East, near Mumbai. Other catalog machines are offered as supply enquiries.';
