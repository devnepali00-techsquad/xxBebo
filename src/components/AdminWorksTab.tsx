import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Globe,
  ImagePlus,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DISCIPLINES,
  PlateVariant,
  ProjectCategory,
  SocialPlatform,
} from '../data/portfolio';
import { BUILTIN_ARTWORKS, sanitizeSlugId } from '../data/siteConfig';
import { StoredProject } from '../hooks/usePortfolioStore';
import {
  fetchThumbnailDataUrl,
  uploadProjectThumbnail,
} from '../lib/firebase';
import {
  buildWebsiteScreenshotUrl,
  extractThumbnailIdFromPath,
  getCachedThumbnailPreview,
  getYouTubeFallbackThumbnail,
  getYouTubeThumbnailUrls,
  isSafeExternalUrl,
} from '../utils/media';

type CoverSource =
  | 'manual'
  | 'website-og'
  | 'website-screenshot'
  | 'youtube'
  | 'preset'
  | null;

interface AdminWorksTabProps {
  projects: StoredProject[];
  hasDbProjects: boolean;
  onSaveProject: (project: StoredProject) => Promise<StoredProject | undefined>;
  onDeleteProject: (id: string) => Promise<void>;
  onReorderProjects: (ordered: StoredProject[]) => Promise<void>;
  onSeedDefaults: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const PLATE_OPTIONS: { value: PlateVariant | ''; label: string }[] = [
  { value: '', label: 'None (use image / video)' },
  { value: 'cinema-frame', label: 'Cinema Frame SVG' },
  { value: 'ai-geometry', label: 'AI Orbital Geometry SVG' },
  { value: 'web-grid', label: 'Web Swiss Grid SVG' },
  { value: 'sound-wave', label: 'Sound Waveform SVG' },
];

const inputClass =
  'w-full bg-[#08080A] border border-[#F4F2EC]/15 px-3.5 py-2.5 text-sm text-[#F4F2EC] placeholder:text-[#9E9B93]/60 focus:outline-none focus:border-accent transition-colors';

const labelClass =
  'block text-[0.6875rem] tracking-[0.12em] text-[#9E9B93] mb-1.5';

export function AdminWorksTab({
  projects,
  hasDbProjects,
  onSaveProject,
  onDeleteProject,
  onReorderProjects,
  onSeedDefaults,
  onNotify,
}: AdminWorksTabProps) {
  const [editing, setEditing] = useState<StoredProject | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Automatic AI short description state
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [manualSummary, setManualSummary] = useState(false);
  const lastGeneratedKeyRef = useRef<string>('');
  const activeRequestIdRef = useRef(0);

  // Automatic website/YouTube preview & manual upload state
  const [manualImage, setManualImage] = useState(false);
  const [coverSource, setCoverSource] = useState<CoverSource>(null);
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewDisplaySrc, setPreviewDisplaySrc] = useState<string>('');
  const [previewImgFailed, setPreviewImgFailed] = useState(false);
  const lastPreviewUrlRef = useRef<string>('');
  const previewRequestIdRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const localObjectUrlRef = useRef<string | null>(null);
  const triedFirestoreFallbackRef = useRef<string>('');

  const revokeLocalObjectUrl = () => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeLocalObjectUrl();
    };
  }, []);

  useEffect(() => {
    const nextSrc = editing?.image?.trim() || '';
    triedFirestoreFallbackRef.current = '';
    setPreviewDisplaySrc(getCachedThumbnailPreview(nextSrc) || nextSrc);
    setPreviewImgFailed(false);
  }, [editing?.image]);

  const fetchWebsitePreview = useCallback(
    async (rawUrl: string, force = false) => {
      const safe = isSafeExternalUrl(rawUrl);
      if (!safe) {
        if (force) {
          setPreviewError('Enter a valid http:// or https:// website URL first.');
        }
        return;
      }

      if (!force && lastPreviewUrlRef.current === safe) return;

      const requestId = ++previewRequestIdRef.current;
      setFetchingPreview(true);
      setPreviewError(null);

      try {
        const response = await fetch(
          `/api/website-preview?url=${encodeURIComponent(safe)}`
        );
        const data = (await response.json().catch(() => ({}))) as {
          previewUrl?: string | null;
          source?: 'og' | 'screenshot' | 'none';
          error?: string;
        };

        if (requestId !== previewRequestIdRef.current) return;

        if (!response.ok) {
          // Only hard-stop on explicit 400 validation errors from our server
          if (response.status === 400 && data.error) {
            throw new Error(data.error);
          }
          const fallbackScreenshot = buildWebsiteScreenshotUrl(safe);
          if (fallbackScreenshot) {
            lastPreviewUrlRef.current = safe;
            setManualImage(false);
            setCoverSource('website-screenshot');
            setPreviewImgFailed(false);
            setEditing((prev) =>
              prev ? { ...prev, image: fallbackScreenshot } : prev
            );
            return;
          }
          throw new Error(data.error || 'Could not fetch website preview.');
        }

        if (!data.previewUrl) {
          const fallbackScreenshot = buildWebsiteScreenshotUrl(safe);
          if (fallbackScreenshot) {
            lastPreviewUrlRef.current = safe;
            setManualImage(false);
            setCoverSource('website-screenshot');
            setPreviewImgFailed(false);
            setEditing((prev) =>
              prev ? { ...prev, image: fallbackScreenshot } : prev
            );
            return;
          }
          setPreviewError(
            'No automatic preview was available for this site. Upload a thumbnail manually below.'
          );
          return;
        }

        lastPreviewUrlRef.current = safe;
        setManualImage(false);
        setCoverSource(data.source === 'og' ? 'website-og' : 'website-screenshot');
        setPreviewImgFailed(false);
        setEditing((prev) =>
          prev ? { ...prev, image: data.previewUrl!.slice(0, 600) } : prev
        );
      } catch (err) {
        if (requestId !== previewRequestIdRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to fetch website preview automatically.';
        const fallbackScreenshot = buildWebsiteScreenshotUrl(safe);
        if (
          fallbackScreenshot &&
          !message.toLowerCase().includes('valid public')
        ) {
          lastPreviewUrlRef.current = safe;
          setManualImage(false);
          setCoverSource('website-screenshot');
          setPreviewImgFailed(false);
          setEditing((prev) =>
            prev ? { ...prev, image: fallbackScreenshot } : prev
          );
          return;
        }
        setPreviewError(message);
      } finally {
        if (requestId === previewRequestIdRef.current) {
          setFetchingPreview(false);
        }
      }
    },
    []
  );

  // Auto-fetch website preview when Website URL is typed (unless user chose a manual cover)
  useEffect(() => {
    if (!editing || manualImage) return;
    const rawSite = editing.projectUrl?.trim() || '';
    const safe = isSafeExternalUrl(rawSite);
    if (!safe) return;
    if (lastPreviewUrlRef.current === safe) return;

    const timer = window.setTimeout(() => {
      fetchWebsitePreview(safe, false);
    }, 700);

    return () => window.clearTimeout(timer);
  }, [editing?.projectUrl, editing, manualImage, fetchWebsitePreview]);

  const generateShortDescription = useCallback(
    async (title: string, category: ProjectCategory, force = false) => {
      const cleanTitle = title.trim();
      if (cleanTitle.length < 2) return;
      const key = `${category}::${cleanTitle.toLowerCase()}`;
      if (!force && lastGeneratedKeyRef.current === key) return;

      const requestId = ++activeRequestIdRef.current;
      setGeneratingAi(true);
      setAiError(null);

      try {
        const response = await fetch('/api/generate-description', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: cleanTitle, category }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          description?: string;
          error?: string;
        };

        if (requestId !== activeRequestIdRef.current) return;

        if (!response.ok || !data.description) {
          throw new Error(data.error || 'Could not generate AI description.');
        }

        lastGeneratedKeyRef.current = key;
        setEditing((prev) =>
          prev ? { ...prev, summary: data.description!.slice(0, 200) } : prev
        );
      } catch (err) {
        if (requestId !== activeRequestIdRef.current) return;
        setAiError(
          err instanceof Error
            ? err.message
            : 'Unable to generate description automatically.'
        );
      } finally {
        if (requestId === activeRequestIdRef.current) {
          setGeneratingAi(false);
        }
      }
    },
    []
  );

  // Auto-generate short description when typing a project name or changing category
  useEffect(() => {
    if (!editing || manualSummary) return;
    const cleanTitle = editing.title.trim();
    if (cleanTitle.length < 3) return;

    const key = `${editing.category}::${cleanTitle.toLowerCase()}`;
    if (lastGeneratedKeyRef.current === key) return;

    const timer = window.setTimeout(() => {
      generateShortDescription(cleanTitle, editing.category, false);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [editing?.title, editing?.category, editing, manualSummary, generateShortDescription]);

  const handleUploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !editing) return;

    setUploadingImage(true);
    setUploadError(null);
    setPreviewError(null);
    setPreviewImgFailed(false);

    // Show immediate local preview right away while compressing & saving
    const previousSrc = previewDisplaySrc;
    revokeLocalObjectUrl();
    const instantPreviewUrl = URL.createObjectURL(file);
    localObjectUrlRef.current = instantPreviewUrl;
    setPreviewDisplaySrc(instantPreviewUrl);

    try {
      const slug = editing.id.startsWith('new-work-')
        ? sanitizeSlugId(editing.title || 'work')
        : sanitizeSlugId(editing.id);
      const savedUrl = await uploadProjectThumbnail(file, slug);
      const cachedDataUrl = getCachedThumbnailPreview(savedUrl);
      revokeLocalObjectUrl();
      setManualImage(true);
      setCoverSource('manual');
      setPreviewImgFailed(false);
      setPreviewDisplaySrc(cachedDataUrl || savedUrl);
      setEditing((prev) => (prev ? { ...prev, image: savedUrl } : prev));
      onNotify('success', 'Thumbnail uploaded successfully.');
    } catch (err) {
      revokeLocalObjectUrl();
      setPreviewDisplaySrc(previousSrc);
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to upload thumbnail.';
      if (rawMessage.includes('permission-denied') || rawMessage.includes('Missing or insufficient')) {
        setUploadError(
          'Upload permission denied. Make sure you are signed in as devnepali00@gmail.com.'
        );
      } else {
        setUploadError(rawMessage);
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const resetCoverStates = () => {
    revokeLocalObjectUrl();
    triedFirestoreFallbackRef.current = '';
    lastPreviewUrlRef.current = '';
    previewRequestIdRef.current += 1;
    setFetchingPreview(false);
    setPreviewError(null);
    setUploadingImage(false);
    setUploadError(null);
    setPreviewImgFailed(false);
  };

  const startCreate = () => {
    const nextNum = projects.length + 1;
    const indexStr = nextNum < 10 ? `0${nextNum}` : String(nextNum);
    lastGeneratedKeyRef.current = '';
    setManualSummary(false);
    setAiError(null);
    resetCoverStates();
    setManualImage(false);
    setCoverSource(null);
    setEditing({
      id: `new-work-${Date.now()}`,
      index: indexStr,
      order: projects.length,
      title: '',
      category: 'Web Design',
      year: String(new Date().getFullYear()),
      summary: '',
      image: '',
      projectUrl: '',
      videoUrl: '',
      imageAlt: '',
      plateVariant: 'web-grid',
      featuredSpan: 'standard',
      aspectClass: 'aspect-[4/3]',
      externalPlatform: 'youtube',
      externalLabel: 'Watch on YouTube',
    });
  };

  const startEdit = (project: StoredProject) => {
    lastGeneratedKeyRef.current = `${project.category}::${project.title
      .trim()
      .toLowerCase()}`;
    setManualSummary(Boolean(project.summary.trim()));
    setAiError(null);
    resetCoverStates();
    lastPreviewUrlRef.current = isSafeExternalUrl(project.projectUrl) || '';
    const hasExistingImage = Boolean(project.image?.trim());
    setManualImage(hasExistingImage);
    setCoverSource(hasExistingImage ? 'manual' : null);
    setEditing({ ...project });
  };

  const handleMove = async (idx: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= projects.length) return;
    const next = [...projects];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setSaving(true);
    try {
      await onReorderProjects(next);
      onNotify('success', 'Project order updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reorder.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      onNotify('error', 'Please enter a project title.');
      return;
    }

    const payload: StoredProject = {
      ...editing,
      id: editing.id.startsWith('new-work-')
        ? sanitizeSlugId(editing.title)
        : sanitizeSlugId(editing.id),
      imageAlt: editing.imageAlt.trim() || editing.title.trim(),
      plateVariant: editing.plateVariant || undefined,
      image: editing.image?.trim() || undefined,
      projectUrl: editing.projectUrl?.trim() || undefined,
      videoUrl: editing.videoUrl?.trim() || undefined,
      summary: editing.summary.trim().slice(0, 200),
    };

    setSaving(true);
    try {
      await onSaveProject(payload);
      setEditing(null);
      onNotify('success', `Saved "${payload.title}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await onDeleteProject(id);
      setConfirmDeleteId(null);
      onNotify('success', 'Project deleted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not delete project.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSaving(true);
    try {
      await onSeedDefaults();
      onNotify('success', 'Default works imported into database.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-[#F4F2EC]/10">
          <h3 className="font-display text-2xl text-[#F4F2EC]">
            {editing.title || 'New Project'}
          </h3>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="inline-flex items-center gap-1.5 text-xs tracking-[0.08em] text-[#9E9B93] hover:text-[#F4F2EC] cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Back to List</span>
          </button>
        </div>

        {/* Title & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Project Name *</label>
            <input
              type="text"
              value={editing.title}
              maxLength={100}
              onChange={(e) => {
                setEditing({ ...editing, title: e.target.value });
              }}
              className={inputClass}
              placeholder="e.g. Horizon Brand Film"
              required
            />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select
              value={editing.category}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  category: e.target.value as ProjectCategory,
                })
              }
              className={inputClass}
            >
              {DISCIPLINES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Auto AI Short Description */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className={labelClass + ' mb-0'}>
              Short Description (AI Auto-Generated)
            </label>
            <button
              type="button"
              disabled={generatingAi || editing.title.trim().length < 2}
              onClick={() => {
                setManualSummary(false);
                generateShortDescription(editing.title, editing.category, true);
              }}
              className="inline-flex items-center gap-1.5 text-[0.6875rem] tracking-[0.06em] text-accent hover:text-[#F4F2EC] disabled:opacity-40 cursor-pointer"
            >
              {generatingAi ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3 h-3" />
                  <span>Regenerate</span>
                </>
              )}
            </button>
          </div>
          <input
            type="text"
            value={editing.summary}
            maxLength={200}
            onChange={(e) => {
              setManualSummary(true);
              setEditing({ ...editing, summary: e.target.value });
            }}
            className={inputClass}
            placeholder={
              generatingAi
                ? 'Generating short description...'
                : 'Type a project name above to auto-generate...'
            }
          />
          {aiError && (
            <p className="mt-1.5 text-[0.6875rem] text-red-400">{aiError}</p>
          )}
        </div>

        {/* Click Behavior: Website Link OR Inline Video / Image */}
        <div className="space-y-4 p-4 border border-[#F4F2EC]/12 bg-[#0B0B0E]">
          <p className="text-[0.6875rem] tracking-[0.12em] text-accent">
            Click Behavior
          </p>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={labelClass + ' mb-0'}>
                Website URL (Optional — opens directly in a new tab)
              </label>
              <button
                type="button"
                disabled={fetchingPreview || !isSafeExternalUrl(editing.projectUrl)}
                onClick={() => fetchWebsitePreview(editing.projectUrl || '', true)}
                className="inline-flex items-center gap-1.5 text-[0.6875rem] tracking-[0.06em] text-accent hover:text-[#F4F2EC] disabled:opacity-40 cursor-pointer"
              >
                {fetchingPreview ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Fetching...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3 h-3" />
                    <span>Refresh Preview</span>
                  </>
                )}
              </button>
            </div>
            <input
              type="url"
              value={editing.projectUrl || ''}
              maxLength={600}
              onChange={(e) => {
                const nextUrl = e.target.value;
                setPreviewError(null);
                setEditing({ ...editing, projectUrl: nextUrl });
              }}
              className={inputClass}
              placeholder="https://yourproject.com"
            />
          </div>
          <div>
            <label className={labelClass}>
              Video URL (Optional — YouTube, Vimeo, or MP4 plays on this site)
            </label>
            <input
              type="url"
              value={editing.videoUrl || ''}
              maxLength={600}
              onChange={(e) => {
                const nextVideoUrl = e.target.value;
                const ytThumbs = getYouTubeThumbnailUrls(nextVideoUrl);
                if (
                  ytThumbs &&
                  (!manualImage || !editing.image?.trim() || coverSource === 'youtube')
                ) {
                  setCoverSource('youtube');
                  setManualImage(false);
                  setPreviewImgFailed(false);
                  setPreviewError(null);
                  setEditing({
                    ...editing,
                    videoUrl: nextVideoUrl,
                    image: ytThumbs.maxres,
                  });
                } else {
                  setEditing({ ...editing, videoUrl: nextVideoUrl });
                }
              }}
              className={inputClass}
              placeholder="https://youtube.com/watch?v=... or https://.../video.mp4"
            />
          </div>
          <p className="text-[0.6875rem] text-[#9E9B93]">
            If a Website URL is set, its preview loads automatically and clicking the card opens the website in a new tab.
            YouTube links auto-load their thumbnail and play right inside your portfolio.
          </p>
        </div>

        {/* Cover Thumbnail Preview & Manual Upload */}
        <div className="space-y-4 pt-2 border-t border-[#F4F2EC]/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className={labelClass + ' mb-0'}>
                Cover Thumbnail (Auto Preview or Manual Upload)
              </p>
              {coverSource && editing.image?.trim() && (
                <p className="text-[0.6875rem] text-[#9E9B93] mt-0.5">
                  Source:{' '}
                  <span className="text-accent">
                    {coverSource === 'website-og'
                      ? 'Website preview image'
                      : coverSource === 'website-screenshot'
                        ? 'Website screenshot fallback'
                        : coverSource === 'youtube'
                          ? 'YouTube official thumbnail'
                          : coverSource === 'preset'
                            ? 'Built-in artwork preset'
                            : 'Custom image'}
                  </span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUploadFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[0.6875rem] font-medium tracking-[0.06em] border border-accent/70 text-[#F4F2EC] hover:border-accent hover:text-accent transition-colors disabled:opacity-50 cursor-pointer"
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Thumbnail</span>
                  </>
                )}
              </button>
              {editing.image?.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setManualImage(false);
                    setCoverSource(null);
                    setPreviewError(null);
                    setUploadError(null);
                    setPreviewImgFailed(false);
                    lastPreviewUrlRef.current = isSafeExternalUrl(editing.projectUrl) || '';
                    setEditing({ ...editing, image: '' });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 text-[0.6875rem] tracking-[0.06em] border border-[#F4F2EC]/15 text-[#9E9B93] hover:text-[#F4F2EC] hover:border-[#F4F2EC]/35 transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Preview Frame */}
          <div className="relative w-full aspect-[16/9] max-w-md overflow-hidden bg-[#08080A] border border-[#F4F2EC]/15 flex items-center justify-center">
            {previewDisplaySrc && !previewImgFailed ? (
              <img
                src={previewDisplaySrc}
                alt={editing.imageAlt || editing.title || 'Project cover preview'}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  const fallback = getYouTubeFallbackThumbnail(previewDisplaySrc);
                  if (fallback && e.currentTarget.naturalWidth <= 120) {
                    setPreviewDisplaySrc(fallback);
                  }
                }}
                onError={() => {
                  const ytFallback = getYouTubeFallbackThumbnail(previewDisplaySrc);
                  if (ytFallback) {
                    setPreviewDisplaySrc(ytFallback);
                    return;
                  }
                  if (
                    extractThumbnailIdFromPath(previewDisplaySrc) &&
                    triedFirestoreFallbackRef.current !== previewDisplaySrc
                  ) {
                    const failingSrc = previewDisplaySrc;
                    triedFirestoreFallbackRef.current = failingSrc;
                    fetchThumbnailDataUrl(failingSrc).then((dataUrl) => {
                      if (dataUrl) {
                        setPreviewDisplaySrc(dataUrl);
                        setPreviewImgFailed(false);
                      } else {
                        setPreviewImgFailed(true);
                      }
                    });
                    return;
                  }
                  setPreviewImgFailed(true);
                }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center px-6 py-4 text-[#9E9B93]">
                <ImagePlus className="w-6 h-6 mb-2 text-[#9E9B93]/60" />
                <p className="text-xs">
                  {previewImgFailed
                    ? 'Preview image failed to load. Try Refresh Preview or upload a thumbnail.'
                    : 'Paste a Website or YouTube URL above, or upload a thumbnail from your device.'}
                </p>
              </div>
            )}

            {(fetchingPreview || uploadingImage) && (
              <div className="absolute inset-0 bg-[#08080A]/70 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-[#F4F2EC]">
                <Loader2 className="w-5 h-5 animate-spin text-accent" />
                <span className="text-[0.6875rem] tracking-[0.08em]">
                  {uploadingImage ? 'Compressing & uploading...' : 'Fetching preview...'}
                </span>
              </div>
            )}
          </div>

          {previewError && (
            <p className="text-[0.6875rem] text-amber-300/90">{previewError}</p>
          )}
          {uploadError && (
            <p className="text-[0.6875rem] text-red-400">{uploadError}</p>
          )}

          <div>
            <label className={labelClass}>
              Cover Image URL (Optional — auto-filled or paste manually)
            </label>
            <input
              type="text"
              value={editing.image || ''}
              maxLength={600}
              onChange={(e) => {
                const nextVal = e.target.value;
                setManualImage(Boolean(nextVal.trim()));
                setCoverSource(nextVal.trim() ? 'manual' : null);
                setPreviewImgFailed(false);
                setEditing({ ...editing, image: nextVal });
              }}
              className={inputClass}
              placeholder="https://... or /src/assets/images/..."
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {BUILTIN_ARTWORKS.map((art) => (
              <button
                key={art.label}
                type="button"
                onClick={() => {
                  setManualImage(true);
                  setCoverSource('preset');
                  setPreviewImgFailed(false);
                  setPreviewError(null);
                  setUploadError(null);
                  setEditing({ ...editing, image: art.url });
                }}
                className="px-2.5 py-1 text-[0.6875rem] border border-[#F4F2EC]/15 text-[#9E9B93] hover:text-[#F4F2EC] hover:border-accent transition-colors cursor-pointer"
              >
                {art.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className={labelClass}>Fallback SVG Plate</label>
              <select
                value={editing.plateVariant || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    plateVariant: (e.target.value || undefined) as PlateVariant | undefined,
                  })
                }
                className={inputClass}
              >
                {PLATE_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Image Alt Text</label>
              <input
                type="text"
                value={editing.imageAlt}
                maxLength={240}
                onChange={(e) =>
                  setEditing({ ...editing, imageAlt: e.target.value })
                }
                className={inputClass}
                placeholder="Descriptive alt text"
              />
            </div>
          </div>
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#F4F2EC]/10">
          <div>
            <label className={labelClass}>Index (01-99)</label>
            <input
              type="text"
              value={editing.index}
              maxLength={6}
              onChange={(e) => setEditing({ ...editing, index: e.target.value })}
              className={inputClass}
              placeholder="01"
            />
          </div>
          <div>
            <label className={labelClass}>Year</label>
            <input
              type="text"
              value={editing.year}
              maxLength={4}
              onChange={(e) => setEditing({ ...editing, year: e.target.value })}
              className={inputClass}
              placeholder="2026"
            />
          </div>
          <div>
            <label className={labelClass}>Grid Span</label>
            <select
              value={editing.featuredSpan || 'standard'}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  featuredSpan: e.target.value as 'standard' | 'wide' | 'tall',
                })
              }
              className={inputClass}
            >
              <option value="standard">Standard (1 Col)</option>
              <option value="wide">Wide Feature (2 Col)</option>
              <option value="tall">Tall</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Social Button Platform</label>
            <select
              value={editing.externalPlatform}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  externalPlatform: e.target.value as SocialPlatform,
                })
              }
              className={inputClass}
            >
              <option value="youtube">YouTube</option>
              <option value="facebook">Facebook</option>
              <option value="github">GitHub</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Social Button Label</label>
            <input
              type="text"
              value={editing.externalLabel}
              maxLength={80}
              onChange={(e) =>
                setEditing({ ...editing, externalLabel: e.target.value })
              }
              className={inputClass}
              placeholder="Watch on YouTube"
            />
          </div>
        </div>

        <div className="pt-4 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="px-5 py-2.5 text-xs tracking-[0.08em] text-[#9E9B93] border border-[#F4F2EC]/15 hover:text-[#F4F2EC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover-bg-accent transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Project'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F4F2EC]/10">
        <div>
          <h3 className="font-display text-2xl text-[#F4F2EC]">
            Manage Works ({projects.length})
          </h3>
          <p className="text-xs text-[#9E9B93] mt-0.5">
            {hasDbProjects
              ? 'Synced with your database.'
              : 'Showing starter works. Import once to edit & reorder persistently.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!hasDbProjects && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSeed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[0.6875rem] tracking-[0.08em] border border-accent text-accent hover:bg-[#F4F2EC] hover:text-[#08080A] hover:border-[#F4F2EC] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Import Starter Works</span>
            </button>
          )}
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[0.6875rem] font-medium tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover-bg-accent transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Work</span>
          </button>
        </div>
      </div>

      <div className="divide-y divide-[#F4F2EC]/10 border border-[#F4F2EC]/10 bg-[#0B0B0E]">
        {projects.map((proj, idx) => (
          <div
            key={proj.id}
            className="flex items-center justify-between gap-3 p-3.5 hover:bg-[#141418] transition-colors"
          >
            <div className="min-w-0 flex items-center gap-3">
              <span className="text-xs text-accent tabular-nums shrink-0">
                {proj.index}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#F4F2EC] truncate flex items-center gap-1.5">
                  <span className="truncate">{proj.title}</span>
                  {proj.projectUrl && (
                    <Globe
                      className="w-3 h-3 text-accent shrink-0"
                      aria-label="Opens external website"
                    />
                  )}
                  {!proj.projectUrl && proj.videoUrl && (
                    <Play
                      className="w-3 h-3 text-accent shrink-0"
                      aria-label="Plays inline video"
                    />
                  )}
                </p>
                <p className="text-[0.6875rem] text-[#9E9B93] truncate">
                  {proj.category} &middot; {proj.year}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={saving || idx === 0}
                onClick={() => handleMove(idx, 'up')}
                title="Move up"
                aria-label={`Move ${proj.title} up`}
                className="p-1.5 text-[#9E9B93] hover:text-[#F4F2EC] disabled:opacity-25 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={saving || idx === projects.length - 1}
                onClick={() => handleMove(idx, 'down')}
                title="Move down"
                aria-label={`Move ${proj.title} down`}
                className="p-1.5 text-[#9E9B93] hover:text-[#F4F2EC] disabled:opacity-25 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => startEdit(proj)}
                title="Edit"
                aria-label={`Edit ${proj.title}`}
                className="p-1.5 text-[#9E9B93] hover:text-accent cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>

              {confirmDeleteId === proj.id ? (
                <div className="flex items-center gap-1 ml-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDelete(proj.id)}
                    className="px-2 py-1 text-[0.625rem] tracking-[0.06em] bg-red-600 text-white hover:bg-red-500 cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-1 text-[0.625rem] tracking-[0.06em] border border-[#F4F2EC]/20 text-[#9E9B93] hover:text-[#F4F2EC] cursor-pointer"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(proj.id)}
                  title="Delete"
                  aria-label={`Delete ${proj.title}`}
                  className="p-1.5 text-[#9E9B93] hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
