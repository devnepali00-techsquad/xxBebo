import { useCallback, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  PORTFOLIO_PROJECTS,
  PortfolioProject,
  ProjectCategory,
  SocialLink,
  SocialPlatform,
} from '../data/portfolio';
import {
  DEFAULT_SITE_CONFIG,
  FocusArea,
  HEX_REGEX,
  SiteConfig,
  clampNum,
  sanitizeSlugId,
  sanitizeUrl,
} from '../data/siteConfig';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../lib/firebase';

export interface StoredProject extends PortfolioProject {
  order: number;
}

function normalizeSocialLinks(raw: unknown): SocialLink[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_SITE_CONFIG.socialLinks;
  const validPlatforms: SocialPlatform[] = ['facebook', 'youtube', 'github'];
  const cleaned = raw
    .slice(0, 6)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const rec = item as Record<string, unknown>;
      const id = validPlatforms.includes(rec.id as SocialPlatform)
        ? (rec.id as SocialPlatform)
        : 'youtube';
      const url = typeof rec.url === 'string' ? sanitizeUrl(rec.url, 400) : '';
      if (!url || (!url.startsWith('https://') && !url.startsWith('http://'))) {
        return null;
      }
      return {
        id,
        label: String(rec.label ?? id).trim().slice(0, 40) || id,
        handle: String(rec.handle ?? '').trim().slice(0, 80),
        description: String(rec.description ?? '').trim().slice(0, 260),
        url,
        actionLabel: String(rec.actionLabel ?? 'Open').trim().slice(0, 60) || 'Open',
      } satisfies SocialLink;
    })
    .filter((v): v is SocialLink => v !== null);

  return cleaned.length > 0 ? cleaned : DEFAULT_SITE_CONFIG.socialLinks;
}

function normalizeFocusAreas(raw: unknown): FocusArea[] {
  if (!Array.isArray(raw)) return DEFAULT_SITE_CONFIG.focusAreas;
  return raw
    .slice(0, 5)
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const rec = item as Record<string, unknown>;
      const title = String(rec.title ?? '').trim().slice(0, 100);
      if (!title) return null;
      return {
        index: String(rec.index ?? `0${idx + 1}`).trim().slice(0, 10) || `0${idx + 1}`,
        title,
        detail: String(rec.detail ?? '').trim().slice(0, 400),
      } satisfies FocusArea;
    })
    .filter((v): v is FocusArea => v !== null);
}

function sanitizeConfigPayload(cfg: SiteConfig, uid: string) {
  const accent = HEX_REGEX.test(cfg.accentColor.trim())
    ? cfg.accentColor.trim()
    : DEFAULT_SITE_CONFIG.accentColor;

  return {
    brandName: (cfg.brandName.trim() || 'xxBebo').slice(0, 40),
    heroKicker: cfg.heroKicker.trim().slice(0, 120),
    heroHeadlineStart: cfg.heroHeadlineStart.trim().slice(0, 80),
    heroHeadlineAccent: cfg.heroHeadlineAccent.trim().slice(0, 40),
    heroHeadlineEnd: cfg.heroHeadlineEnd.trim().slice(0, 80),
    heroSubtitle: cfg.heroSubtitle.trim().slice(0, 500),
    heroPrimaryCta: cfg.heroPrimaryCta.trim().slice(0, 40),
    heroSecondaryCta: cfg.heroSecondaryCta.trim().slice(0, 40),
    heroPhotoUrl: sanitizeUrl(cfg.heroPhotoUrl, 600),
    heroPhotoPosX: clampNum(cfg.heroPhotoPosX, 0, 100, 50),
    heroPhotoPosY: clampNum(cfg.heroPhotoPosY, 0, 100, 38),
    heroPhotoBrightness: clampNum(cfg.heroPhotoBrightness, 40, 120, 82),
    heroPhotoContrast: clampNum(cfg.heroPhotoContrast, 70, 140, 106),
    heroPhotoSaturation: clampNum(cfg.heroPhotoSaturation, 0, 130, 86),
    heroScrimOpacity: clampNum(cfg.heroScrimOpacity, 20, 95, 88),
    heroPhotoOffsetLeft: clampNum(cfg.heroPhotoOffsetLeft, 0, 55, 30),
    accentColor: accent,
    showMarquee: Boolean(cfg.showMarquee),
    worksKicker: cfg.worksKicker.trim().slice(0, 80),
    worksTitle: cfg.worksTitle.trim().slice(0, 80),
    worksTitleAccent: cfg.worksTitleAccent.trim().slice(0, 40),
    worksSubtitle: cfg.worksSubtitle.trim().slice(0, 400),
    aboutKicker: cfg.aboutKicker.trim().slice(0, 80),
    aboutHeadlineStart: cfg.aboutHeadlineStart.trim().slice(0, 80),
    aboutHeadlineAccent: cfg.aboutHeadlineAccent.trim().slice(0, 50),
    aboutHeadlineEnd: cfg.aboutHeadlineEnd.trim().slice(0, 60),
    aboutBody: cfg.aboutBody.trim().slice(0, 1200),
    focusAreas: normalizeFocusAreas(cfg.focusAreas),
    contactKicker: cfg.contactKicker.trim().slice(0, 80),
    contactHeading: (cfg.contactHeading.trim() || "LET'S CONNECT.").slice(0, 80),
    contactSubheading: cfg.contactSubheading.trim().slice(0, 300),
    socialLinks: normalizeSocialLinks(cfg.socialLinks),
    footerTagline: cfg.footerTagline.trim().slice(0, 200),
    footerCopyright: cfg.footerCopyright.trim().slice(0, 80),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
}

function sanitizeProjectPayload(project: StoredProject, uid: string) {
  const validCategories: ProjectCategory[] = [
    'Graphic Design',
    'Video Editing',
    'AI Videos',
    'Web Design',
    'Music Production',
  ];
  const category = validCategories.includes(project.category)
    ? project.category
    : 'Graphic Design';
  const year = /^[0-9]{4}$/.test(project.year.trim())
    ? project.year.trim()
    : String(new Date().getFullYear());
  const indexNum = /^[0-9]{1,3}$/.test(project.index.trim())
    ? project.index.trim()
    : '01';
  const deliverables = (project.deliverables ?? [])
    .map((d) => d.trim().slice(0, 80))
    .filter((d) => d.length > 0)
    .slice(0, 10);

  const safeProjectUrl = project.projectUrl ? sanitizeUrl(project.projectUrl, 600) : '';
  const safeVideoUrl = project.videoUrl ? sanitizeUrl(project.videoUrl, 600) : '';

  const payload: Record<string, unknown> = {
    index: indexNum,
    order: clampNum(Math.round(project.order), 0, 9999, 0),
    title: (project.title.trim() || 'Untitled Work').slice(0, 100),
    category,
    year,
    client: (project.client ?? '').trim().slice(0, 120),
    summary: project.summary.trim().slice(0, 280),
    description: (project.description ?? '').trim().slice(0, 1600),
    approach: (project.approach ?? '').trim().slice(0, 1200),
    deliverables,
    image: project.image ? sanitizeUrl(project.image, 600) : '',
    projectUrl:
      safeProjectUrl && (safeProjectUrl.startsWith('https://') || safeProjectUrl.startsWith('http://'))
        ? safeProjectUrl
        : '',
    videoUrl:
      safeVideoUrl && (safeVideoUrl.startsWith('https://') || safeVideoUrl.startsWith('http://'))
        ? safeVideoUrl
        : '',
    imageAlt: (project.imageAlt.trim() || project.title.trim() || 'Portfolio work').slice(0, 240),
    featuredSpan:
      project.featuredSpan === 'wide' || project.featuredSpan === 'tall'
        ? project.featuredSpan
        : 'standard',
    externalPlatform:
      project.externalPlatform === 'facebook' ||
      project.externalPlatform === 'github'
        ? project.externalPlatform
        : 'youtube',
    externalLabel: (project.externalLabel.trim() || 'Explore More').slice(0, 80),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  if (project.plateVariant) {
    payload.plateVariant = project.plateVariant;
  }
  return payload;
}

function mergeConfig(raw: Record<string, unknown>): SiteConfig {
  return {
    brandName: typeof raw.brandName === 'string' && raw.brandName ? raw.brandName : DEFAULT_SITE_CONFIG.brandName,
    heroKicker: typeof raw.heroKicker === 'string' ? raw.heroKicker : DEFAULT_SITE_CONFIG.heroKicker,
    heroHeadlineStart: typeof raw.heroHeadlineStart === 'string' ? raw.heroHeadlineStart : DEFAULT_SITE_CONFIG.heroHeadlineStart,
    heroHeadlineAccent: typeof raw.heroHeadlineAccent === 'string' ? raw.heroHeadlineAccent : DEFAULT_SITE_CONFIG.heroHeadlineAccent,
    heroHeadlineEnd: typeof raw.heroHeadlineEnd === 'string' ? raw.heroHeadlineEnd : DEFAULT_SITE_CONFIG.heroHeadlineEnd,
    heroSubtitle: typeof raw.heroSubtitle === 'string' ? raw.heroSubtitle : DEFAULT_SITE_CONFIG.heroSubtitle,
    heroPrimaryCta: typeof raw.heroPrimaryCta === 'string' ? raw.heroPrimaryCta : DEFAULT_SITE_CONFIG.heroPrimaryCta,
    heroSecondaryCta: typeof raw.heroSecondaryCta === 'string' ? raw.heroSecondaryCta : DEFAULT_SITE_CONFIG.heroSecondaryCta,
    heroPhotoUrl: typeof raw.heroPhotoUrl === 'string' && raw.heroPhotoUrl ? raw.heroPhotoUrl : DEFAULT_SITE_CONFIG.heroPhotoUrl,
    heroPhotoPosX: typeof raw.heroPhotoPosX === 'number' ? raw.heroPhotoPosX : DEFAULT_SITE_CONFIG.heroPhotoPosX,
    heroPhotoPosY: typeof raw.heroPhotoPosY === 'number' ? raw.heroPhotoPosY : DEFAULT_SITE_CONFIG.heroPhotoPosY,
    heroPhotoBrightness: typeof raw.heroPhotoBrightness === 'number' ? raw.heroPhotoBrightness : DEFAULT_SITE_CONFIG.heroPhotoBrightness,
    heroPhotoContrast: typeof raw.heroPhotoContrast === 'number' ? raw.heroPhotoContrast : DEFAULT_SITE_CONFIG.heroPhotoContrast,
    heroPhotoSaturation: typeof raw.heroPhotoSaturation === 'number' ? raw.heroPhotoSaturation : DEFAULT_SITE_CONFIG.heroPhotoSaturation,
    heroScrimOpacity: typeof raw.heroScrimOpacity === 'number' ? raw.heroScrimOpacity : DEFAULT_SITE_CONFIG.heroScrimOpacity,
    heroPhotoOffsetLeft: typeof raw.heroPhotoOffsetLeft === 'number' ? raw.heroPhotoOffsetLeft : DEFAULT_SITE_CONFIG.heroPhotoOffsetLeft,
    accentColor: typeof raw.accentColor === 'string' && HEX_REGEX.test(raw.accentColor) ? raw.accentColor : DEFAULT_SITE_CONFIG.accentColor,
    showMarquee: typeof raw.showMarquee === 'boolean' ? raw.showMarquee : DEFAULT_SITE_CONFIG.showMarquee,
    worksKicker: typeof raw.worksKicker === 'string' ? raw.worksKicker : DEFAULT_SITE_CONFIG.worksKicker,
    worksTitle: typeof raw.worksTitle === 'string' ? raw.worksTitle : DEFAULT_SITE_CONFIG.worksTitle,
    worksTitleAccent: typeof raw.worksTitleAccent === 'string' ? raw.worksTitleAccent : DEFAULT_SITE_CONFIG.worksTitleAccent,
    worksSubtitle: typeof raw.worksSubtitle === 'string' ? raw.worksSubtitle : DEFAULT_SITE_CONFIG.worksSubtitle,
    aboutKicker: typeof raw.aboutKicker === 'string' ? raw.aboutKicker : DEFAULT_SITE_CONFIG.aboutKicker,
    aboutHeadlineStart: typeof raw.aboutHeadlineStart === 'string' ? raw.aboutHeadlineStart : DEFAULT_SITE_CONFIG.aboutHeadlineStart,
    aboutHeadlineAccent: typeof raw.aboutHeadlineAccent === 'string' ? raw.aboutHeadlineAccent : DEFAULT_SITE_CONFIG.aboutHeadlineAccent,
    aboutHeadlineEnd: typeof raw.aboutHeadlineEnd === 'string' ? raw.aboutHeadlineEnd : DEFAULT_SITE_CONFIG.aboutHeadlineEnd,
    aboutBody: typeof raw.aboutBody === 'string' ? raw.aboutBody : DEFAULT_SITE_CONFIG.aboutBody,
    focusAreas: raw.focusAreas ? normalizeFocusAreas(raw.focusAreas) : DEFAULT_SITE_CONFIG.focusAreas,
    contactKicker: typeof raw.contactKicker === 'string' ? raw.contactKicker : DEFAULT_SITE_CONFIG.contactKicker,
    contactHeading: typeof raw.contactHeading === 'string' && raw.contactHeading ? raw.contactHeading : DEFAULT_SITE_CONFIG.contactHeading,
    contactSubheading: typeof raw.contactSubheading === 'string' ? raw.contactSubheading : DEFAULT_SITE_CONFIG.contactSubheading,
    socialLinks: raw.socialLinks ? normalizeSocialLinks(raw.socialLinks) : DEFAULT_SITE_CONFIG.socialLinks,
    footerTagline: typeof raw.footerTagline === 'string' ? raw.footerTagline : DEFAULT_SITE_CONFIG.footerTagline,
    footerCopyright: typeof raw.footerCopyright === 'string' ? raw.footerCopyright : DEFAULT_SITE_CONFIG.footerCopyright,
  };
}

const DEFAULT_STORED_PROJECTS: StoredProject[] = PORTFOLIO_PROJECTS.map((p, idx) => ({
  ...p,
  order: idx,
}));

export function usePortfolioStore() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [previewConfig, setPreviewConfig] = useState<SiteConfig | null>(null);
  const [projects, setProjects] = useState<StoredProject[]>(DEFAULT_STORED_PROJECTS);
  const [hasDbProjects, setHasDbProjects] = useState(false);
  const [hasDbConfig, setHasDbConfig] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Sync CSS accent variable dynamically
  const effectiveConfig = previewConfig ?? siteConfig;
  useEffect(() => {
    const color = HEX_REGEX.test(effectiveConfig.accentColor)
      ? effectiveConfig.accentColor
      : DEFAULT_SITE_CONFIG.accentColor;
    document.documentElement.style.setProperty('--accent', color);
  }, [effectiveConfig.accentColor]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
      ) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Load public site config & projects once on mount
  const loadPublicPortfolio = useCallback(async () => {
    setLoadingData(true);
    try {
      const cfgSnap = await getDoc(doc(db, 'siteConfig', 'main'));
      if (cfgSnap.exists()) {
        setSiteConfig(mergeConfig(cfgSnap.data() as Record<string, unknown>));
        setHasDbConfig(true);
      } else {
        setHasDbConfig(false);
      }
    } catch {
      // Keep default siteConfig gracefully if not yet configured or denied
      setHasDbConfig(false);
    }

    try {
      const q = query(
        collection(db, 'projects'),
        where('order', '>=', 0),
        orderBy('order', 'asc'),
        limit(50)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const list: StoredProject[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            index: String(data.index ?? '01'),
            order: typeof data.order === 'number' ? data.order : 0,
            title: String(data.title ?? 'Untitled'),
            category: data.category as ProjectCategory,
            year: String(data.year ?? '2026'),
            client: String(data.client ?? ''),
            summary: String(data.summary ?? ''),
            description: String(data.description ?? ''),
            approach: String(data.approach ?? ''),
            deliverables: Array.isArray(data.deliverables)
              ? data.deliverables.map(String)
              : [],
            image: typeof data.image === 'string' && data.image ? data.image : undefined,
            projectUrl:
              typeof data.projectUrl === 'string' && data.projectUrl
                ? data.projectUrl
                : undefined,
            videoUrl:
              typeof data.videoUrl === 'string' && data.videoUrl
                ? data.videoUrl
                : undefined,
            imageAlt: String(data.imageAlt ?? data.title ?? ''),
            plateVariant: data.plateVariant as PortfolioProject['plateVariant'],
            featuredSpan:
              data.featuredSpan === 'wide' || data.featuredSpan === 'tall'
                ? data.featuredSpan
                : 'standard',
            aspectClass:
              data.featuredSpan === 'wide' ? 'aspect-[16/9]' : 'aspect-[4/3]',
            externalPlatform:
              data.externalPlatform === 'facebook' ||
              data.externalPlatform === 'github'
                ? data.externalPlatform
                : 'youtube',
            externalLabel: String(data.externalLabel ?? 'Explore More'),
          };
        });
        setProjects(list);
        setHasDbProjects(true);
      } else {
        setHasDbProjects(false);
      }
    } catch {
      // Fall back gracefully to bundled default showcase
      setHasDbProjects(false);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadPublicPortfolio();
  }, [loadPublicPortfolio]);

  const saveSiteConfig = useCallback(
    async (nextConfig: SiteConfig) => {
      if (!user || !isAdmin) {
        throw new Error('Admin sign-in is required to save changes.');
      }
      const path = 'siteConfig/main';
      try {
        await setDoc(
          doc(db, 'siteConfig', 'main'),
          sanitizeConfigPayload(nextConfig, user.uid)
        );
        setSiteConfig(nextConfig);
        setPreviewConfig(null);
        setHasDbConfig(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, isAdmin]
  );

  const saveProject = useCallback(
    async (project: StoredProject) => {
      if (!user || !isAdmin) {
        throw new Error('Admin sign-in is required to save projects.');
      }
      const docId = sanitizeSlugId(project.id || project.title);
      const path = `projects/${docId}`;
      try {
        const sanitized = sanitizeProjectPayload({ ...project, id: docId }, user.uid);
        await setDoc(doc(db, 'projects', docId), sanitized);
        const saved: StoredProject = {
          ...project,
          id: docId,
          aspectClass:
            project.featuredSpan === 'wide' ? 'aspect-[16/9]' : 'aspect-[4/3]',
        };
        setProjects((prev) => {
          const exists = prev.some((p) => p.id === docId);
          const next = exists
            ? prev.map((p) => (p.id === docId ? saved : p))
            : [...prev, saved];
          return [...next].sort((a, b) => a.order - b.order);
        });
        setHasDbProjects(true);
        return saved;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, isAdmin]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      if (!user || !isAdmin) {
        throw new Error('Admin sign-in is required to delete projects.');
      }
      const path = `projects/${projectId}`;
      try {
        await deleteDoc(doc(db, 'projects', projectId));
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isAdmin]
  );

  const reorderProjects = useCallback(
    async (ordered: StoredProject[]) => {
      if (!user || !isAdmin) {
        throw new Error('Admin sign-in is required to reorder projects.');
      }
      const path = 'projects';
      try {
        const batch = writeBatch(db);
        const updated = ordered.map((proj, idx) => {
          const indexStr = idx + 1 < 10 ? `0${idx + 1}` : String(idx + 1);
          const nextProj: StoredProject = {
            ...proj,
            order: idx,
            index: indexStr,
          };
          batch.set(
            doc(db, 'projects', proj.id),
            sanitizeProjectPayload(nextProj, user.uid)
          );
          return nextProj;
        });
        await batch.commit();
        setProjects(updated);
        setHasDbProjects(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, isAdmin]
  );

  const seedDefaultProjects = useCallback(async () => {
    if (!user || !isAdmin) {
      throw new Error('Admin sign-in is required to import starter works.');
    }
    const path = 'projects';
    try {
      const batch = writeBatch(db);
      DEFAULT_STORED_PROJECTS.forEach((proj, idx) => {
        const nextProj: StoredProject = {
          ...proj,
          order: idx,
          index: idx + 1 < 10 ? `0${idx + 1}` : String(idx + 1),
        };
        batch.set(
          doc(db, 'projects', proj.id),
          sanitizeProjectPayload(nextProj, user.uid)
        );
      });
      await batch.commit();
      setProjects(DEFAULT_STORED_PROJECTS);
      setHasDbProjects(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [user, isAdmin]);

  return {
    authReady,
    user,
    isAdmin,
    siteConfig: effectiveConfig,
    savedSiteConfig: siteConfig,
    setPreviewConfig,
    projects,
    hasDbProjects,
    hasDbConfig,
    loadingData,
    signIn: signInAdminWithGoogle,
    signOut: signOutAdmin,
    saveSiteConfig,
    saveProject,
    deleteProject,
    reorderProjects,
    seedDefaultProjects,
    reloadPortfolio: loadPublicPortfolio,
  };
}
