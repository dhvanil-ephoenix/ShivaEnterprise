import type { BlogPost } from './posts';

export const editorialPosts: (BlogPost & { publishedOn: string })[] = [
  {
    slug: 'tractor-headland-turns', kind: 'category', topics: ['tractor', 'implement'],
    publishedOn: '2026-11-27', title: 'How much room does a tractor need to turn?',
    summary: 'A tractor turns one arc. The implement behind it follows another. Here’s what to measure at the end of a row.',
    image: null, imagePosition: 'center 16%',
    imageAlt: '',
    sections: [
      { id: 'wheel-tracks', title: 'Look beyond the wheel tracks', body: 'A turning-circle figure describes the tractor in a particular configuration. At the headland, the combination matters. A wide mounted implement can swing beyond the tractor as it turns, while a trailed implement follows a different path through the same bend.' },
      { id: 'headland-sketch', title: 'Sketch the tightest headland', body: 'Mark the end of the planted rows, the field boundary and any ditch or gatepost. Measure the usable gap between them. Give the dealer the sketch, the row spacing and the make and width of your implement so they can check the proposed configuration against the actual turn.' },
    ],
  },
  {
    slug: 'reading-excavator-reach-charts', kind: 'category', topics: ['excavator'],
    publishedOn: '2026-11-27', title: 'How to read an excavator reach chart',
    summary: 'Start with the depth of the trench, then trace the reach available at that depth on the machine’s working-range diagram.',
    image: null, imageAlt: '',
    sections: [
      { id: 'trace-the-point', title: 'Put the job on the chart', body: 'Find the ground line and the reference point identified by the manufacturer. Mark the required horizontal distance and depth on the same diagram. The deepest point and the furthest point of the curve are usually in different places. A job requiring both measurements has to fit at their intersection.' },
      { id: 'match-the-arm', title: 'Match the drawing to the quotation', body: 'Check the boom, arm and bucket named beside the diagram against the equipment in the offer. If the attachment or arm changes, request its working-range drawing too. The chart describes geometry. Lifting capacity is listed separately for the relevant setup.' },
    ],
  },
  {
    slug: 'combine-grain-trailer-cycle', kind: 'category', topics: ['harvestor', 'tractor'],
    publishedOn: '2026-11-27', title: 'Follow the grain trailer through harvest day',
    summary: 'A full grain tank can bring a combine to a standstill. The trailer’s round trip helps explain where the wait begins.',
    image: null, imageAlt: '',
    sections: [
      { id: 'round-trip', title: 'Time a complete round trip', body: 'Start when a loaded trailer leaves the field. Record the drive, the wait at the store, the tipping time and the return journey. Compare that total with the time between loads from the combine. A queue at the store can matter more than the distance shown on a map.' },
      { id: 'field-entry', title: 'Include the last stretch into the field', body: 'Draw the route back to the collection point, including narrow gates or tracks shared with outgoing trailers. Note the trailer height and capacity alongside the combine’s unloading dimensions. These details help a supplier discuss how the two machines will work together.' },
    ],
  },
  {
    slug: 'roller-drum-width-and-access', kind: 'category', topics: ['road-rollar-compactor'],
    publishedOn: '2026-11-27', title: 'Drum width and access width on a road roller',
    summary: 'The drum covers the surface. The whole machine has to fit through the gate. Keep both widths on your site sketch.',
    image: null, imageAlt: '',
    sections: [
      { id: 'two-widths', title: 'Record two separate widths', body: 'Use the specification sheet to find the width of the drum and the widest point of the proposed roller. For a narrow footpath, record the clear working strip. For entry to the site, measure the opening between fixed obstacles. Write each figure beside the part of the sketch it describes.' },
      { id: 'changes-along-the-strip', title: 'Mark where the strip changes', body: 'A kerb, island or bend can narrow the usable space halfway along a run. Add those points to the sketch before requesting a machine. Include the surface material and project requirements so the supplier can assess the drum configuration alongside the physical fit.' },
    ],
  },
];
