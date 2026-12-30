import {
  PORTRAIT_IMAGE,
  SOCIAL_LINKS,
  SocialLink,
} from './portfolio';

export interface FocusArea {
  index: string;
  title: string;
  detail: string;
}

export interface SiteConfig {
  brandName: string;
  heroKicker: string;
  heroHeadlineStart: string;
  heroHeadlineAccent: string;
  heroHeadlineEnd: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroPhotoUrl: string;
  heroPhotoPosX: number;
  heroPhotoPosY: number;
  heroPhotoBrightness: number;
  heroPhotoContrast: number;
  heroPhotoSaturation: number;
  heroScrimOpacity: number;
  heroPhotoOffsetLeft: number;
  accentColor: string;
  showMarquee: boolean;
  worksKicker: string;
  worksTitle: string;
  worksTitleAccent: string;
  worksSubtitle: string;
  aboutKicker: string;
  aboutHeadlineStart: string;
  aboutHeadlineAccent: string;
  aboutHeadlineEnd: string;
  aboutBody: string;
  focusAreas: FocusArea[];
  contactKicker: string;
  contactHeading: string;
  contactSubheading: string;
  socialLinks: SocialLink[];
  footerTagline: string;
  footerCopyright: string;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'xxBebo',
  heroKicker: 'Creative Direction & Multidisciplinary Works',
  heroHeadlineStart: 'Crafting visuals,',
  heroHeadlineAccent: 'motion',
  heroHeadlineEnd: 'and sound with quiet precision.',
  heroSubtitle:
    'The portfolio of xxBebo—uniting graphic design, editorial video editing, AI cinema, minimal web design, and original music production into cohesive visual experiences.',
  heroPrimaryCta: 'Explore Works',
  heroSecondaryCta: "Let's Connect",
  heroPhotoUrl: PORTRAIT_IMAGE,
  heroPhotoPosX: 50,
  heroPhotoPosY: 38,
  heroPhotoBrightness: 82,
  heroPhotoContrast: 106,
  heroPhotoSaturation: 86,
  heroScrimOpacity: 88,
  heroPhotoOffsetLeft: 30,
  accentColor: '#C9AE82',
  showMarquee: true,
  worksKicker: 'Selected Archive',
  worksTitle: 'Featured Works &',
  worksTitleAccent: 'Studies',
  worksSubtitle:
    'A curated showcase spanning graphic design, video editing, AI videos, web design, and music production. Select any piece to inspect the full creative brief.',
  aboutKicker: 'About xxBebo',
  aboutHeadlineStart: 'One creative voice across',
  aboutHeadlineAccent: 'image, film',
  aboutHeadlineEnd: 'and sound.',
  aboutBody:
    'xxBebo is an independent multidisciplinary creator focused on elevated visual storytelling. Every project—whether an editorial design spread, a paced film cut, an AI-directed visual sequence, a quiet web experience, or an original musical piece—begins with clarity, atmosphere, and attention to subtle detail.',
  focusAreas: [
    {
      index: '01',
      title: 'Visual Direction & Identity',
      detail:
        'Editorial typography, monograph layouts, and brand systems built around restraint and proportion.',
    },
    {
      index: '02',
      title: 'Cinema, Cuts & AI Motion',
      detail:
        'Atmospheric video editing and generative AI visual studies guided by pacing, contrast, and mood.',
    },
    {
      index: '03',
      title: 'Digital Interfaces & Sound',
      detail:
        'Minimal responsive web experiences paired with original nocturnal soundscapes and audio production.',
    },
  ],
  contactKicker: 'Official Channels',
  contactHeading: "LET'S CONNECT.",
  contactSubheading: 'Follow my creative journey and explore more of my work.',
  socialLinks: SOCIAL_LINKS,
  footerTagline:
    'Graphic Design · Video Editing · AI Videos · Web Design · Music Production',
  footerCopyright: 'xxBebo',
};

export const ACCENT_PRESETS = [
  { label: 'Champagne', hex: '#C9AE82' },
  { label: 'Ivory Silk', hex: '#E4DFD3' },
  { label: 'Rose Bronze', hex: '#C8927E' },
  { label: 'Cobalt', hex: '#4F8EF7' },
  { label: 'Platinum', hex: '#B9BDC6' },
];

export const BUILTIN_ARTWORKS = [
  { label: 'Creator Portrait', url: PORTRAIT_IMAGE },
  {
    label: 'Twilight Pavilion',
    url: '/src/assets/images/work_video_editing_1798529898081.jpg',
  },
  {
    label: 'Monograph Editions',
    url: '/src/assets/images/work_graphic_design_1798529898670.jpg',
  },
  {
    label: 'Still Horizon',
    url: '/src/assets/images/work_ai_videos_1798529899039.jpg',
  },
  {
    label: 'Elara Spaces',
    url: '/src/assets/images/work_web_design_1798529898788.jpg',
  },
  {
    label: 'Analog Nocturne',
    url: '/src/assets/images/work_music_production_1798529900510.jpg',
  },
  {
    label: 'Aurora Identity',
    url: '/src/assets/images/work_brand_identity_1798529899703.jpg',
  },
];

export const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

export function clampNum(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function sanitizeUrl(url: string, maxLen = 600): string {
  const trimmed = url.trim().slice(0, maxLen);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

export function sanitizeSlugId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `work-${Date.now()}`;
}
