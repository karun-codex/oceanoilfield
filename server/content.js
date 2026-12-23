// Site copy that rarely changes. Everything that changes often lives in the database and is edited at /admin.
export const DIVISIONS = [
  { key: 'drilling', name: 'Drilling', color: '#26bcec', ink: '#1f2648', photo: 'drilling', focus: .32, alt: 'Jack-up rig at sunset with two support vessels alongside',
    line: 'Jack-up rigs and well intervention, onshore and offshore.',
    lede: 'We drill production and exploration wells and work over existing ones, with our own rigs, our own crews and one point of contact.',
    groups: [
      ['Drilling and well intervention', ['Production and exploration drilling', 'MODU rental', 'Advanced hydraulic workover', 'Snubbing', 'Plug and abandonment']],
      ['Project management', ['Rig management', 'Manning and manpower management', 'Engineering and consulting']]
    ], external: ['Ocean Oilfield Drilling site', 'https://oceanoilfielddrilling.com/'], photos: [['rig', 'Jack-up rig standing on its legs in calm water'], ['dusk', 'Jack-up rig with helideck at dusk']] },
  { key: 'services', name: 'Services', color: '#e31e24', ink: '#ffffff', photo: 'dock', focus: .55, alt: 'Jack-up rig alongside the quay, seen from above, with a mobile crane working',
    line: 'Three shipyards that repair, upgrade and return rigs to work.',
    lede: 'Rigs, barges and offshore vessels come alongside at Hamriyah and Mussafah for maintenance, repair, refurbishment and upgrade.',
    groups: [
      ['Rigs and vessels', ['MODU and offshore vessel repair and upgrade', 'Land rig repair and refurbishment', 'Accommodation manufacturing', 'Spud can repair', 'Helideck services', 'Drilling equipment refurbishment']],
      ['Steel, paint and power', ['Steel replacement', 'Blasting and painting', 'Industrial cleaning and high-pressure washing', 'Electrical engineering']],
      ['Inspection', ['Underwater inspection in lieu of dry-docking (UWILD)', 'Inspection, testing and certification', 'NDT services', 'API services']]
    ], yards: true, photos: [['jackups', 'Two jack-up vessels in refurbishment on the quay'], ['platform', 'Offshore production platform with bridge links']] },
  { key: 'engineering', name: 'Engineering', color: '#e6cd14', ink: '#1f2648', photo: 'tanks', focus: .6, alt: 'Storage tanks under construction with cranes lifting roof steel',
    line: 'EPC and heavy fabrication, from pressure vessels to tank terminals.',
    lede: 'Our own machining, piping and structural steel workshops build tank farms, modules and vessels, and we take full responsibility for the project.',
    groups: [
      ['EPC and construction', ['Refinery maintenance, expansion and upgrades', 'Turnkey fuel and water storage terminals', 'Pumping station expansion']],
      ['Fabrication', ['Heavy steel structures and piping systems', 'Pressure vessels', 'Pipeline fabrication and installation', 'Wind turbine foundations']]
    ], photos: [['epc', 'Industrial plant under construction, wrapped in scaffolding'], ['tanks', 'Storage tank roofs being assembled']] },
  { key: 'supplies', name: 'Supplies', color: '#f49911', ink: '#1f2648', photo: 'wellheads', focus: .62, alt: 'Warehouse floor lined with wellhead spools and flanges',
    line: 'Oilfield equipment, spares and consumables, held in stock.',
    lede: 'The trading arm keeps stock in several locations worldwide, backed by in-house manufacturing and OEM partners.',
    groups: [
      ['Drilling and process', ['Drilling equipment, tools and spares', 'Tubulars and BHA', 'Pumps, agitators and process equipment', 'Valves, piping and technical equipment']],
      ['Power and deck', ['Power generation, compressors and engines', 'HPUs, winches and reel drive systems', 'Manual and pneumatic hoists', 'Lifting equipment, tackle and consumables']],
      ['Units and safety', ['Complete safety packages', 'Rigging lofts, mud labs and accommodation modules', 'DNV A60 units']]
    ], photos: [['store', 'Racked warehouse with overhead crane and flanges on pallets'], ['wellheads', 'Wellhead equipment in store']] },
  { key: 'marine', name: 'Marine', color: '#882c84', ink: '#ffffff', photo: 'marine', focus: .72, alt: 'Red accommodation barge under tow by a tug',
    line: 'Tugs, barges and offshore support vessels.',
    lede: 'We own and operate a fleet that supports drilling, production, construction, subsea work and heavy towing.',
    groups: [
      ['Towing and support', ['Ocean-going tugs', 'Anchor handling vessels (AHTS)', 'Offshore support vessels', 'Utility vessels', 'Crew transfer boats']],
      ['Barges and accommodation', ['Accommodation units and barges', 'Jack-up accommodation barges', 'Crane barges', 'Flat-top transport barges']]
    ], photos: [['heavylift', 'Heavy-lift ship carrying a jack-up rig'], ['horizon', 'Rig and support vessels at first light']] }
];
export const division = k => DIVISIONS.find(d => d.key === k);

export const YARDS = [
  { key: 'hamriyah', name: 'Hamriyah', place: 'Hamriyah Free Zone, Sharjah', photo: 'hamriyah', alt: 'Hamriyah shipyard with jack-up rigs along the quay', quay: 341, depth: '9–10', d: 9.5, area: 52000, open: 36500, shops: 2400 },
  { key: 'mussafah', name: 'Mussafah', place: 'Mussafah, Abu Dhabi', photo: 'mussafah', alt: 'Mussafah shipyard with offices, workshops and a rig at the quay', quay: 120, depth: '5–6', d: 5.5, area: 22200, open: 10000, shops: 1008 }
];

export const CERTS = [
  ['API', 'Spec Q1 and Q2', 'Quality management for manufacturing and for service supply'],
  ['ISO 9001:2015', 'DNV', 'Quality management system'],
  ['ISO 14001:2015', 'DNV', 'Environmental management system'],
  ['ISO 45001:2018', 'DNV', 'Occupational health and safety management system'],
  ['ASME', 'U and S stamps', 'Pressure vessels and power boilers'],
  ['National Board', 'R stamp', 'Repair of boilers and pressure vessels'],
  ['ABS', 'Recognised service supplier', 'Hull gauging'],
  ['IADC', 'Member', 'International Association of Drilling Contractors'],
  ['OEUK', 'Member', 'Offshore Energies UK']
];

export const CLIENTS = ['Borr Drilling', 'Arabian Drilling', 'Gulf Marine Services', 'Rawabi Vallianz', 'TotalEnergies', 'SLB', 'QatarEnergy', 'BOTAŞ', 'Atlantis', 'KKJV', 'Kolin', 'Cosmo'];

export const VALUES = [
  ['Customer first', 'Better service, priced to compete, on work that is right.'],
  ['Safety and quality in everything we do', 'Safety comes before schedule. Everyone goes home.'],
  ['Achieve excellence together', 'When a client’s project goes well, the company grows with it.'],
  ['Continuously learning', 'We expect people to keep growing, on the job and beyond it.'],
  ['Honesty and integrity', 'The same standard in every action, whoever is watching.']
];
