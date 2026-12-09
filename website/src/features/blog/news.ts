import type { BlogPost } from './posts';

type NewsStory = BlogPost & { kind: 'news'; release: NonNullable<BlogPost['release']> };

export const newsStories: NewsStory[] = [
  {
    kind: 'news', slug: 'case-gr-series-graders', topics: [],
    title: 'CASE brings three larger graders to North America',
    summary: 'The GR925, GR930 and GR935 put CASE back in the over-200-hp class. Deliveries in the US and Canada are scheduled to begin in January 2027.',
    image: null, imagePosition: '59% center',
    imageAlt: '',
    release: { date: '2026-11-20', publisher: 'CASE Construction Equipment', url: 'https://www.casece.com/en-us/northamerica/inside-case/articles/2026/case-brings-new-high-horsepower-gr-series-motor-graders-to-market' },
    sections: [
      { id: 'lineup', title: 'Three models for road crews', body: 'CASE announced the North American rollout after previewing the machines at CONEXPO. The company is targeting road construction, maintenance and snow removal with the larger graders.' },
      { id: 'blade', title: 'A 16-foot blade on the GR935', body: 'The largest model pairs a 325-net-horsepower engine with a continuously variable transmission. Its standard blade measures 16 feet. Electro-hydraulic blade controls are standard on the GR935 and optional on the other two models.' },
    ],
  },
  {
    kind: 'news', slug: 'volvo-trimble-excavator-display', topics: ['excavator'],
    title: 'Volvo and Trimble bring grade control onto one screen',
    summary: 'Operators of selected Volvo F-series excavators will be able to see Trimble Earthworks guidance on the Co-Pilot display already in the cab.',
    image: null, imagePosition: '64% center',
    imageAlt: '',
    release: { date: '2026-11-19', publisher: 'Volvo Construction Equipment', url: 'https://www.volvoce.com/europe/about-us/news/2026/volvo-ce-and-trimble-integrate-3d-machine-control-to-boost-jobsite-productivity/' },
    sections: [
      { id: 'display', title: 'Grade guidance in the cab', body: 'The integration puts Trimble Earthworks on the Volvo Co-Pilot touchscreen. For crews using the 3D system, that removes the need to fit a separate display and puts guidance alongside the excavator’s own controls.' },
      { id: 'rollout', title: 'Production planned for early 2027', body: 'Volvo expects production to start in the first quarter of 2027 for selected machines and markets. At the time of the announcement, the two companies were still validating the system. Ordering and support details are due closer to launch.' },
    ],
  },
  {
    kind: 'news', slug: 'kubota-m5002-special-edition', topics: ['tractor'],
    title: 'Kubota gives the M5002 a new cab setup for Europe',
    summary: 'The Special Edition shown at EIMA pairs a phone-compatible cab display with a new seat, black wheel rims and two matching loader options.',
    image: null, imageAlt: '',
    release: { date: '2026-11-10', publisher: 'Kubota Group Europe', url: 'https://www.kubota-group.eu/kubota-reveals-new-look-m5002-special-edition-at-eima-2026/' },
    sections: [
      { id: 'cab', title: 'Phone connectivity at the wheel', body: 'Kubota introduced the M5002 Special Edition for Europe at EIMA in Bologna. A Pioneer unit replaces the cab radio and supports Apple CarPlay and Android Auto, giving operators access to compatible navigation and communication apps.' },
      { id: 'loader', title: 'Two front-loader choices', body: 'Buyers can specify the LK1901M or LK1900H loader with a dark finish that matches the tractor. The edition also gets a dedicated seat and backrest, a body wrap and Michelin tyres.' },
    ],
  },
  {
    kind: 'news', slug: 'new-holland-foragecam', topics: ['harvestor'],
    title: 'New Holland puts a camera in the forage spout',
    summary: 'ForageCam checks cracked kernels as chopped maize leaves the harvester. The 2027 FR Forage Cruiser can use that reading to adjust the processor gap.',
    image: null, imageAlt: '',
    release: { date: '2026-11-10', publisher: 'New Holland', url: 'https://media.cnh.com/EMEA/new-holland/nha-latest-news/foragecam--monitoring-among-new-tech-and-features-for-2027-new-holland-fr-forage-cruiser-range/s/2b9292aa-186b-4453-ab00-3ddb863b773d' },
    sections: [
      { id: 'crop-flow', title: 'Measuring kernels during harvest', body: 'The camera looks at the crop stream in the discharge spout. Its software estimates the percentage of cracked kernels and compares that reading with the target the operator enters on the cab display.' },
      { id: 'model-years', title: 'Which harvesters get the option', body: 'New Holland lists ForageCam as an option across its 2027 FR range. It also says that machines built from model year 2025 can receive the system as a retrofit.' },
    ],
  },
  {
    kind: 'news', slug: 'new-holland-small-articulated-loaders', topics: ['wheel-loader'],
    title: 'New Holland adds five small articulated loaders',
    summary: 'Developed with Norcar, the range runs from the fixed-boom W10 for low entrances to the 50-hp W22T shown at EIMA in Bologna.',
    image: null, imageAlt: '',
    release: { date: '2026-11-10', publisher: 'New Holland', url: 'https://media.cnh.com/EMEA/eima-2026/new-holland-enters-the-small-articulated-loader-segment-with-five-new-models-developed-through-its-p/s/950554ae-615c-44fc-8159-d0df9e025a71' },
    sections: [
      { id: 'access', title: 'A loader for tight farm buildings', body: 'The entry-level W10 uses a fixed boom for work where door height and width limit access. The W13T and W13T Plus move to telescopic booms for jobs that call for more reach.' },
      { id: 'attachments', title: 'More hydraulic capacity up the range', body: 'The W13T Plus adds a twin hydraulic pump for attachment work. The larger W18T pairs twin pumps with a four-cylinder engine. At the top of the range, the W22T offers an optional enclosed cab with air conditioning and a rear-view camera.' },
    ],
  },
];
