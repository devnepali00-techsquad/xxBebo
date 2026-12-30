import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Globe,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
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

  const startCreate = () => {
    const nextNum = projects.length + 1;
    const indexStr = nextNum < 10 ? `0${nextNum}` : String(nextNum);
    lastGeneratedKeyRef.current = '';
    setManualSummary(false);
    setAiError(null);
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
            <label className={labelClass}>
              Website URL (Optional — opens directly in a new tab)
            </label>
            <input
              type="url"
              value={editing.projectUrl || ''}
              maxLength={600}
              onChange={(e) =>
                setEditing({ ...editing, projectUrl: e.target.value })
              }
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
              onChange={(e) =>
                setEditing({ ...editing, videoUrl: e.target.value })
              }
              className={inputClass}
              placeholder="https://youtube.com/watch?v=... or https://.../video.mp4"
            />
          </div>
          <p className="text-[0.6875rem] text-[#9E9B93]">
            If a Website URL is set, clicking the card opens the website in a new tab.
            Otherwise, its video or image opens right here on your portfolio.
          </p>
        </div>

        {/* Cover Image / Plate */}
        <div className="space-y-3 pt-2 border-t border-[#F4F2EC]/10">
          <label className={labelClass}>
            Cover Image URL (HTTPS or local asset path)
          </label>
          <input
            type="text"
            value={editing.image || ''}
            maxLength={600}
            onChange={(e) => setEditing({ ...editing, image: e.target.value })}
            className={inputClass}
            placeholder="https://... or /src/assets/images/..."
          />
          <div className="flex flex-wrap gap-1.5">
            {BUILTIN_ARTWORKS.map((art) => (
              <button
                key={art.label}
                type="button"
                onClick={() => setEditing({ ...editing, image: art.url })}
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
