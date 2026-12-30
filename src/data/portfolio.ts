export type ProjectCategory =
  | 'Graphic Design'
  | 'Video Editing'
  | 'AI Videos'
  | 'Web Design'
  | 'Music Production';

export type FilterCategory = 'All' | ProjectCategory;

export type SocialPlatform = 'facebook' | 'youtube' | 'github';

export interface SocialLink {
  id: SocialPlatform;
  label: string;
  handle: string;
  description: string;
  url: string;
  actionLabel: string;
}

export interface NavItem {
  id: 'home' | 'about' | 'works' | 'contact';
  label: string;
  href: string;
}

export type PlateVariant =
  | 'sound-wave'
  | 'cinema-frame'
  | 'ai-geometry'
  | 'web-grid';

export interface PortfolioProject {
  id: string;
  index: string;
  title: string;
  category: ProjectCategory;
  year: string;
  client?: string;
  summary: string;
  description?: string;
  approach?: string;
  deliverables?: string[];
  image?: string;
  projectUrl?: string;
  videoUrl?: string;
  imageAlt: string;
  plateVariant?: PlateVariant;
  featuredSpan?: 'wide' | 'tall' | 'standard';
  aspectClass: string;
  externalPlatform: SocialPlatform;
  externalLabel: string;
}

export const PORTRAIT_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_9bf83dfd4637743a_f13f4bc9.jpeg';

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'works', label: 'Works', href: '#works' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export const PROJECT_CATEGORIES: FilterCategory[] = [
  'All',
  'Graphic Design',
  'Video Editing',
  'AI Videos',
  'Web Design',
  'Music Production',
];

export const DISCIPLINES: ProjectCategory[] = [
  'Graphic Design',
  'Video Editing',
  'AI Videos',
  'Web Design',
  'Music Production',
];

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'facebook',
    label: 'Facebook',
    handle: 'xxBebo Official Page',
    description:
      'Visual drops, behind-the-scenes updates, and creative announcements.',
    url: 'https://www.facebook.com/share/1AK2haHX9G/',
    actionLabel: 'Visit Facebook',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: '@xx-bebo',
    description:
      'Full-length video edits, AI cinema experiments, and original sound releases.',
    url: 'https://youtube.com/@xx-bebo?si=xMbC9l2bJcoLD4HH',
    actionLabel: 'Watch on YouTube',
  },
  {
    id: 'github',
    label: 'GitHub',
    handle: 'devnepali00-techsquad',
    description:
      'Web design builds, interactive interfaces, and creative code repositories.',
    url: 'https://github.com/devnepali00-techsquad',
    actionLabel: 'Explore GitHub',
  },
];

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'twilight-pavilion',
    index: '01',
    title: 'Twilight Pavilion',
    category: 'Video Editing',
    year: '2026',
    client: 'Editorial Film Study',
    summary:
      'Atmospheric architectural short cut around silence, twilight contrast, and deliberate pacing.',
    description:
      'An editorial video piece built around quiet architectural tension at dusk. Warm interior tungsten glows hold against deep mountain shadows while measured cuts let every environmental shift breathe.',
    approach:
      'Paced rhythmically to ambient sound layers, shaped with subtle anamorphic framing and restrained cinema grading that preserves natural shadow detail.',
    deliverables: [
      'Editorial Cut',
      'Color Grading',
      'Sound Design',
      '4K Master Export',
    ],
    image: '/src/assets/images/work_video_editing_1798529898081.jpg',
    imageAlt:
      'Minimalist concrete pavilion overlooking misty dusk mountains with warm amber interior glow',
    featuredSpan: 'wide',
    aspectClass: 'aspect-[16/9]',
    externalPlatform: 'youtube',
    externalLabel: 'Watch Edits on YouTube',
  },
  {
    id: 'monograph-editions',
    index: '02',
    title: 'Monograph Editions',
    category: 'Graphic Design',
    year: '2026',
    client: 'Print & Editorial Direction',
    summary:
      'Tactile matte hardcover publication paired with blind-debossed geometric study plates.',
    description:
      'A collector monograph system designed around negative space, tactile cotton stocks, and subtle champagne foil accents. Every spread balances architectural photography against quiet typographic hierarchy.',
    approach:
      'Constructed on an asymmetric editorial grid with restrained contrast between uncoated ivory paper and deep matte charcoal cloth binding.',
    deliverables: [
      'Editorial Layout',
      'Cover Art Direction',
      'Print Specification',
      'Deboss Plate Series',
    ],
    image: '/src/assets/images/work_graphic_design_1798529898670.jpg',
    imageAlt:
      'Matte black hardcover Monograph Editions book with embossed ivory art prints on dark stone',
    featuredSpan: 'standard',
    aspectClass: 'aspect-[4/3]',
    externalPlatform: 'facebook',
    externalLabel: 'See Updates on Facebook',
  },
  {
    id: 'still-horizon',
    index: '03',
    title: 'Still Horizon',
    category: 'AI Videos',
    year: '2026',
    client: 'Generative Cinema Series',
    summary:
      'Surreal visual film sequence exploring suspended stone geometry, mist, and mirror reflections.',
    description:
      'An AI-directed short visual study merging monumental travertine sculpture with tranquil obsidian water. Designed to feel photographed on large-format cinema stock rather than synthetically rendered.',
    approach:
      'Multi-stage prompt direction focused on volumetric champagne lighting, controlled camera drift, and physically plausible water ripple continuity.',
    deliverables: [
      'Visual Concept',
      'AI Scene Direction',
      'Motion Compositing',
      'Final Cinema Grade',
    ],
    image: '/src/assets/images/work_ai_videos_1798529899039.jpg',
    imageAlt:
      'Sculpted travertine ring hovering over black mirror water beneath a warm champagne light beam',
    featuredSpan: 'standard',
    aspectClass: 'aspect-[4/3]',
    externalPlatform: 'youtube',
    externalLabel: 'Watch AI Videos on YouTube',
  },
  {
    id: 'elara-spaces',
    index: '04',
    title: 'Elara Spaces',
    category: 'Web Design',
    year: '2025',
    client: 'Architectural Showcase Concept',
    summary:
      'Minimal dark-mode gallery experience curated for calm architectural storytelling and fluid browsing.',
    description:
      'A responsive digital showcase conceived for spatial studios that want photography to lead. Navigation stays whisper-quiet while balanced grid proportions keep every residence and interior in calm equilibrium.',
    approach:
      'Built around disciplined dark-surface luminance, sharp typographic scale, zero-clutter navigation, and smooth viewport-aware image transitions.',
    deliverables: [
      'UI/UX Direction',
      'Responsive Layout System',
      'Interactive Prototype',
      'Frontend Architecture',
    ],
    image: '/src/assets/images/work_web_design_1798529898788.jpg',
    imageAlt:
      'Minimalist dark-mode architectural portfolio website displayed on a matte obsidian tablet',
    featuredSpan: 'wide',
    aspectClass: 'aspect-[16/9]',
    externalPlatform: 'github',
    externalLabel: 'Explore Code on GitHub',
  },
  {
    id: 'analog-nocturne',
    index: '05',
    title: 'Analog Nocturne',
    category: 'Music Production',
    year: '2026',
    client: 'Original Composition',
    summary:
      'Warm nocturnal instrumental built with textured analog harmonics and sparse acoustic space.',
    description:
      'A late-night sonic piece blending subtle brass-warm synth swells with intimate close-mic percussion. Engineered for wide stereo clarity and unhurried emotional progression.',
    approach:
      'Layered minimalist harmonic motifs over tactile tape-like saturation, leaving generous dynamic headroom between peak accents and quiet atmospheric passages.',
    deliverables: [
      'Original Composition',
      'Sound Synthesis',
      'Mixing & Balancing',
      'Mastered Audio Release',
    ],
    image: '/src/assets/images/work_music_production_1798529900510.jpg',
    imageAlt:
      'Sleek brushed black analog synthesizer with warm amber knobs and vintage brass condenser microphone',
    featuredSpan: 'standard',
    aspectClass: 'aspect-[4/3]',
    externalPlatform: 'youtube',
    externalLabel: 'Listen on YouTube',
  },
  {
    id: 'aurora-identity',
    index: '06',
    title: 'Aurora Identity',
    category: 'Graphic Design',
    year: '2025',
    client: 'Packaging & Visual System',
    summary:
      'Restrained luxury packaging system crafted with matte rigid stock, cotton stationery, and bronze hardware.',
    description:
      'A cohesive identity system translating quiet permanence into physical touchpoints. Blind-embossed wordmarks on charcoal board meet warm textured cotton cards fastened with minimal brushed bronze.',
    approach:
      'Removed ornamental clutter in favor of proportion, tactile paper contrast, and timeless letter-spaced serif and sans pairings.',
    deliverables: [
      'Visual Identity',
      'Packaging Direction',
      'Stationery Suite',
      'Material Palette Guide',
    ],
    image: '/src/assets/images/work_brand_identity_1798529899703.jpg',
    imageAlt:
      'Luxury matte charcoal rigid packaging box with bronze clasp and textured ivory cotton stationery cards',
    featuredSpan: 'tall',
    aspectClass: 'aspect-[3/4]',
    externalPlatform: 'facebook',
    externalLabel: 'Follow on Facebook',
  },
  {
    id: 'frame-cadence',
    index: '07',
    title: 'Frame Cadence',
    category: 'Video Editing',
    year: '2025',
    client: 'Rhythm & Montage Study',
    summary:
      'Widescreen visual reel structured around precision match-cuts, negative space, and sonic cues.',
    description:
      'A kinetic pacing study exploring how crisp aspect-ratio transitions and held silences amplify emotional rhythm inside short-form editorial video storytelling.',
    approach:
      'Cut directly against percussive transients with alternating static compositions and measured horizontal camera movement.',
    deliverables: [
      'Showreel Sequence',
      'Match-Cut Assembly',
      'Letterbox Composition',
      'Audio Sync Mastering',
    ],
    plateVariant: 'cinema-frame',
    imageAlt:
      'Minimalist widescreen architectural frame-ratio composition representing Frame Cadence video editing study',
    featuredSpan: 'standard',
    aspectClass: 'aspect-[4/3]',
    externalPlatform: 'youtube',
    externalLabel: 'Watch on YouTube',
  },
  {
    id: 'meridian-orbit',
    index: '08',
    title: 'Meridian Orbit',
    category: 'AI Videos',
    year: '2025',
    client: 'Experimental Motion Film',
    summary:
      'Abstract generative study pairing celestial orbital arcs with serene monochrome atmospheric light.',
    description:
      'A meditative AI visual loop composed around balanced orbital geometry and slow light migration. Crafted as a gallery-grade visual accompaniment for music and digital installations.',
    approach:
      'Unified tonal discipline across sequential keyframes so every transition remains seamless, quiet, and visually continuous.',
    deliverables: [
      'Art Direction',
      'Generative Keyframes',
      'Temporal Smoothing',
      'Seamless Visual Loop',
    ],
    plateVariant: 'ai-geometry',
    imageAlt:
      'Minimalist concentric orbital geometry artwork representing Meridian Orbit AI video study',
    featuredSpan: 'standard',
    aspectClass: 'aspect-[4/3]',
    externalPlatform: 'youtube',
    externalLabel: 'Explore on YouTube',
  },
  {
    id: 'atelier-grid',
    index: '09',
    title: 'Atelier Grid',
    category: 'Web Design',
    year: '2026',
    client: 'Digital Editorial System',
    summary:
      'Proportion-driven web architecture balancing expressive editorial typography with disciplined whitespace.',
    description:
      'A modular digital layout system built for creative portfolios and monograph sites where visual hierarchy, crisp hairlines, and immediate readability stay effortless on every viewport.',
    approach:
      'Rooted in classic twelve-column Swiss proportions reinterpreted with subtle dark-mode optical spacing and responsive rhythm.',
    deliverables: [
      'Grid Specification',
      'Typography Scale',
      'Component Architecture',
      'Responsive Build',
    ],
    plateVariant: 'web-grid',
    imageAlt:
      'Refined Swiss architectural wireframe grid composition representing Atelier Grid web design system',
    featuredSpan: 'standard',
    aspectClass: 'aspect-[4/3]',
    externalPlatform: 'github',
    externalLabel: 'View on GitHub',
  },
  {
    id: 'velvet-frequency',
    index: '10',
    title: 'Velvet Frequency',
    category: 'Music Production',
    year: '2025',
    client: 'Ambient Audio Release',
    summary:
      'Minimalist sonic atmosphere shaped through delicate harmonic resonance and deep low-end restraint.',
    description:
      'An ambient instrumental designed for late-hour listening and cinematic backgrounds. Clean frequency separation allows soft pads and subtle rhythmic textures to coexist effortlessly.',
    approach:
      'Sculpted dynamic curves with restrained reverb tails and organic stereo movement so the track feels expansive without crowding the ear.',
    deliverables: [
      'Arrangement',
      'Sound Sculpting',
      'Spatial Mixing',
      'Digital Master',
    ],
    plateVariant: 'sound-wave',
    imageAlt:
      'Refined harmonic waveform composition representing Velvet Frequency music production release',
    featuredSpan: 'standard',
    aspectClass: 'aspect-[4/3]',
    externalPlatform: 'youtube',
    externalLabel: 'Listen on YouTube',
  },
];
