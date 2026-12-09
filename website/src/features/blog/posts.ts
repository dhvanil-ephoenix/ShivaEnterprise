import { newsStories } from './news';
import { editorialPosts } from './editorial-posts';

export const articleKinds = ['category', 'product', 'brand', 'news'] as const;
export type ArticleKind = (typeof articleKinds)[number];
export type JournalSection = 'featured' | 'latest' | 'news';
export type BlogSubpage = { html: string; paperSize: 'compact' | 'standard' | 'wide' };

export const machineryTopics = [
  'tractor', 'implement', 'harvestor', 'rice-transplanter', 'tiller',
  'excavator', 'backhoe-loader', 'wheel-loader', 'road-rollar-compactor',
] as const;
export type MachineryTopic = (typeof machineryTopics)[number];

export type BlogPost = {
  id?: string;
  slug: string;
  kind: ArticleKind;
  topics: readonly string[];
  title: string;
  summary: string;
  eyebrow?: string | null;
  image: string | null;
  imageAlt: string;
  imagePosition?: string;
  publishedOn?: string;
  articleDate?: string | null;
  readingMinutes?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  release?: { date: string; publisher: string; url: string };
  sections: readonly { id: string; title: string; body: string }[];
  subpage?: BlogSubpage | null;
};

export type BlogCardPost = Pick<BlogPost,
  'id' | 'slug' | 'kind' | 'topics' | 'title' | 'summary' | 'eyebrow' | 'image' | 'imageAlt' | 'imagePosition' | 'publishedOn' | 'readingMinutes' | 'release'
> & { readMinutes: number };

export const blogPosts: readonly [BlogPost, ...BlogPost[]] = [
  {
    slug: 'choosing-a-tractor',
    kind: 'category',
    topics: ['tractor', 'implement'],
    title: 'Choose a tractor by the work it needs to do',
    summary: 'Start with your implements, field access and daily workload before shortlisting tractor models.',
    image: null,
    imageAlt: '',
    imagePosition: 'center 65%',
    sections: [
      {
        id: 'daily-work',
        title: 'List the jobs you do most often',
        body: 'Write down the operations the tractor will handle in a normal week. Tillage, crop transport and spraying each put different demands on a machine. Record the implements you already own and note when several jobs need to happen in the same short window. That helps you prioritise a suitable configuration for the busiest part of the season.',
      },
      {
        id: 'implement-fit',
        title: 'Match the implement first',
        body: 'Look in the implement manual for the required PTO speed, hitch category and power range. Check the implement’s weight and any hydraulic connections it needs. Ask the supplier to confirm compatibility for the exact tractor and implement pairing, including any ballast specified by the manufacturer.',
      },
      {
        id: 'field-access',
        title: 'Measure the space it will work in',
        body: 'Measure gates, row spacing and headlands where the machine needs to turn. Ask for the overall width with the tyres included in the quote. If the machine will move between farms, check the transport dimensions of the tractor and its attached implement separately.',
      },
    ],
  },
  {
    slug: 'excavator-specifications',
    kind: 'category',
    topics: ['excavator'],
    title: 'Reading excavator specifications for your site',
    summary: 'Use access width, digging depth and swing clearance to narrow your excavator shortlist.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'site-access', title: 'Start with site access', body: 'Measure the narrowest approach and note the surface on the route to the work area. Ask for the transport and working widths of the exact machine. If the machine needs to pass through a gate or between existing structures, include a sketch with your measurements.' },
      { id: 'working-range', title: 'Read the working-range diagram', body: 'Note the depth you need and how far the machine can stand from the excavation. Check the working-range diagram for the stated boom, arm and bucket combination. A maximum depth figure alone does not show the reach available at that depth.' },
      { id: 'clearance', title: 'Check swing and loading clearance', body: 'Measure rear swing clearance separately from track width. If the machine will load trucks, check the required dump height and truck position. Ask the supplier to confirm which attachment is included and what the quoted setup can do at the required working radius.' },
    ],
  },
  {
    slug: 'loader-selection',
    kind: 'category',
    topics: ['backhoe-loader', 'wheel-loader'],
    title: 'Which loader fits the work you do most?',
    summary: 'Compare a backhoe loader and a wheel loader around trenching, haul distance and truck-loading height.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'job-mix', title: 'Look at the mix of jobs', body: 'A backhoe loader can handle excavation and front-loading tasks on the same site. A wheel loader is worth considering when repeated bulk loading takes up most of the day. Estimate how much time you spend on each task and whether both machines would need to work at once.' },
      { id: 'material-flow', title: 'Follow the material through the site', body: 'Record the distance from the stockpile to the receiving point, the surface along the route and the space available for turning. Identify the material and note whether it is loose, wet or dense. Ask the supplier what payload the proposed bucket and machine are configured to handle.' },
      { id: 'receiving-height', title: 'Measure the receiving height', body: 'If you are loading into trucks or a hopper, measure the lip height and note how close the machine can approach. Check dump clearance and forward reach for the proposed bucket. These figures depend on the boom and attachment configuration.' },
    ],
  },
  {
    slug: 'choosing-a-road-roller',
    kind: 'category',
    topics: ['road-rollar-compactor'],
    title: 'Match your road roller to the surface',
    summary: 'Take the layer material, strip width and edge clearance into the roller selection process.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'layer', title: 'Identify the layer to compact', body: 'Write down the proposed layer material and the finish required by your project. A soil sub-base and an asphalt surface may call for different equipment. Share the layer details with the supplier and check the suggested configuration against the project’s compaction requirements.' },
      { id: 'strip-width', title: 'Measure the strip and its edges', body: 'Measure the working strip and note kerbs, walls or edges that restrict movement. Compare drum width, overall machine width and turning space separately. These measurements help you decide whether the roller can cover the strip and manoeuvre at both ends.' },
      { id: 'confirm', title: 'Confirm the machine in the quote', body: 'Check the roller’s operating weight and the vibration controls supplied with that model. Ask for transport dimensions if it will move between sites. Keep the full model and variant on your notes so the quoted machine can be checked against the same requirements.' },
    ],
  },
  {
    slug: 'combine-harvester-selection',
    kind: 'category',
    topics: ['harvestor'],
    title: 'Plan a combine harvest around the crop',
    summary: 'Check header compatibility, field access and how grain will move away from the combine.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'crop', title: 'List the crop and conditions', body: 'Note the crop you harvest most often and the conditions you expect during the season. Ask which header and crop-specific setup the machine requires. If you harvest more than one crop, check what needs changing between jobs and which parts are included in the quote.' },
      { id: 'field-shape', title: 'Allow for access and headlands', body: 'Measure gateways, headlands and transport routes. A wider header changes the room you need for turns, and the header can require its own transport arrangement. Confirm field and transport dimensions for the proposed equipment.' },
      { id: 'unloading', title: 'Plan the unloading cycle', body: 'Identify where the grain vehicle will collect the crop and how it will travel off the field. Ask about unloading height and clearance for your vehicle. A practical harvest plan accounts for crop collection, field turns and travel time as well as the combine itself.' },
    ],
  },
  {
    slug: 'paddy-field-equipment',
    kind: 'category',
    topics: ['rice-transplanter', 'tiller'],
    title: 'Plan equipment for paddy preparation and planting',
    summary: 'Set up field preparation, seedling supply and row spacing as one planting plan.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'preparation', title: 'Describe the field preparation', body: 'Tell the supplier which preparation tasks you expect the tiller to do and describe the prevailing soil and moisture conditions. Check the available attachments and working width. Measure the field entrances and turns, including raised paths between plots.' },
      { id: 'seedlings', title: 'Check seedlings and spacing', body: 'Confirm the seedling preparation method and tray requirements for the proposed transplanter. Compare its planting pattern with your intended row spacing. Ask about adjustments for local conditions and which accessories need to be ordered separately.' },
      { id: 'handoff', title: 'Keep planting and preparation in step', body: 'Plan when each plot should be prepared and when seedlings will reach it. Include travel between plots in your estimate of the workday. Recording these constraints together helps you choose equipment around the complete operation.' },
    ],
  },
  {
    slug: 'kubota-mu4501-enquiry',
    kind: 'product',
    topics: ['tractor'],
    title: 'What to confirm when enquiring about a Kubota MU4501',
    summary: 'Use the full model designation and your implement details to get a quote for the right setup.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'identify', title: 'Confirm the exact variant', body: 'Send the full model name as printed on the listing or machine plate. Ask which drive configuration, tyres and equipment are included. If you have a brochure or photo of the proposed machine, include it so the quotation refers to the same unit.' },
      { id: 'pair', title: 'Provide the implement details', body: 'List the implements the tractor will use and their connection requirements. If you already own one, share its make and model and the PTO and hitch requirements from its manual. Ask for compatibility confirmation for the stated variant.' },
      { id: 'quote', title: 'Request an itemised quotation', body: 'State the destination and whether you want attachment and delivery costs listed separately. Ask which documents are included and have the supplier confirm any configuration or availability details that matter to your purchase.' },
    ],
  },
  {
    slug: 'jcb-4dx-enquiry',
    kind: 'product',
    topics: ['backhoe-loader'],
    title: 'Prepare a JCB 4DX enquiry around your jobsite',
    summary: 'Send the intended work, reach measurements and attachment needs with the model name.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'task', title: 'Describe front and rear work separately', body: 'List the main tasks you need the front loader and rear excavator to perform. For the rear end, give your required depth and working reach. For the front end, explain what you need to handle and how high it has to be unloaded.' },
      { id: 'attachments', title: 'Confirm the equipment included', body: 'Ask the supplier to identify the exact variant and the front and rear attachments included in the offer. If you need a separate tool or coupler, request confirmation that it matches the proposed machine and have it listed separately.' },
      { id: 'access', title: 'Include site and delivery constraints', body: 'Give the narrowest access measurement and note where the machine can set up. Include the destination and any height restrictions for delivery. Compare the dimensions supplied in the quote with both the worksite and transport route.' },
    ],
  },
  {
    slug: 'kubota-equipment-shortlist',
    kind: 'brand',
    topics: ['tractor', 'tiller'],
    title: 'Build a Kubota shortlist by task',
    summary: 'Use field size, turning space and implement requirements to narrow the right equipment family.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'family', title: 'Choose an equipment family', body: 'Separate the tasks you do in tight plots from those that need mounted implements or traction for transport. A power tiller and a tractor answer different needs. Record the work you want to do most often before selecting models within either family.' },
      { id: 'configuration', title: 'Keep model names and configurations together', body: 'Write down the complete model for each machine you shortlist. Add the implement or attachment it would use and any width limit you need to meet. Ask for current specifications for that particular configuration if a listing does not contain the figures you need.' },
      { id: 'support', title: 'Ask about ongoing support', body: 'Confirm which manuals, accessories and consumables accompany the quote, and ask how you can order parts for the exact model. When comparing offers, record which items are included and which need a separate order.' },
    ],
  },
  {
    slug: 'mahindra-tractor-models',
    kind: 'brand',
    topics: ['tractor', 'implement'],
    title: 'Compare Mahindra tractor models by configuration',
    summary: 'Read beyond the series name and check drive type, tyres, hitch details and the work you intend to do.',
    image: null,
    imageAlt: '',
    sections: [
      { id: 'model-name', title: 'Start with the complete designation', body: 'Record each model’s full name and variant from its listing or machine plate. A series name can cover different configurations. Keeping the exact designation in your notes makes it easier to check whether two offers refer to the same type of machine.' },
      { id: 'compare', title: 'Compare the details that affect your work', body: 'For field tasks, check PTO, hitch and hydraulic requirements against your implements. For transport, discuss the load, route and conditions with the supplier. Ask which tyres, weights and attachments are included with the specific machine.' },
      { id: 'paperwork', title: 'Confirm the configuration in writing', body: 'Ask for a quote that states the model and the specified equipment together. Include any critical dimensions and compatibility questions. Keep the offer with the model sheet so you can resolve differences before choosing or arranging delivery.' },
    ],
  },
  ...editorialPosts,
  ...newsStories,
];

export function formatReleaseDate(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(date));
}

export function blogPostPath(post: Pick<BlogPost, 'slug'>, section?: JournalSection) {
  return '/blogs/read/' + post.slug + (section ? `?section=${section}` : '');
}

export function blogReadMinutes(post: BlogPost, view: 'card' | 'subpage' = 'card') {
  if (post.readingMinutes != null) return post.readingMinutes;
  const body = view === 'subpage' && post.subpage
    ? post.subpage.html.replace(/<\/?(?:span|strong|em|u|s|a|code)\b[^>]*>/gi, '').replace(/<[^>]*>|&nbsp;/gi, ' ')
    : post.sections.map(section => section.body).join(' ');
  const text = `${post.summary} ${body}`.trim();
  return Math.max(1, Math.ceil(text.split(/\s+/).length / 200));
}
