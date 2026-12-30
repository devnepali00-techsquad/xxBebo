import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Pencil,
  Plus,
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
  { value: '', label: 'None (use image URL)' },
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
  const [deliverablesText, setDeliverablesText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    const nextNum = projects.length + 1;
    const indexStr = nextNum < 10 ? `0${nextNum}` : String(nextNum);
    setEditing({
      id: `new-work-${Date.now()}`,
      index: indexStr,
      order: projects.length,
      title: '',
      category: 'Graphic Design',
      year: String(new Date().getFullYear()),
      client: '',
      summary: '',
      description: '',
      approach: '',
      deliverables: ['Concept Direction', 'Final Delivery'],
      image: '',
      imageAlt: '',
      plateVariant: 'web-grid',
      featuredSpan: 'standard',
      aspectClass: 'aspect-[4/3]',
      externalPlatform: 'youtube',
      externalLabel: 'Watch on YouTube',
    });
    setDeliverablesText('Concept Direction\nFinal Delivery');
  };

  const startEdit = (project: StoredProject) => {
    setEditing({ ...project });
    setDeliverablesText(project.deliverables.join('\n'));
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

    const deliverables = deliverablesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload: StoredProject = {
      ...editing,
      id: editing.id.startsWith('new-work-')
        ? sanitizeSlugId(editing.title)
        : sanitizeSlugId(editing.id),
      deliverables,
      imageAlt: editing.imageAlt.trim() || editing.title.trim(),
      plateVariant: editing.plateVariant || undefined,
      image: editing.image?.trim() || undefined,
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Title *</label>
            <input
              type="text"
              value={editing.title}
              maxLength={100}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className={inputClass}
              placeholder="Project title"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

        <div>
          <label className={labelClass}>Client / Series</label>
          <input
            type="text"
            value={editing.client}
            maxLength={120}
            onChange={(e) => setEditing({ ...editing, client: e.target.value })}
            className={inputClass}
            placeholder="Editorial Film Study"
          />
        </div>

        <div>
          <label className={labelClass}>Card Summary</label>
          <textarea
            value={editing.summary}
            maxLength={280}
            rows={2}
            onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
            className={inputClass}
            placeholder="Short one-line overview for the gallery card."
          />
        </div>

        <div>
          <label className={labelClass}>Full Description</label>
          <textarea
            value={editing.description}
            maxLength={1600}
            rows={3}
            onChange={(e) =>
              setEditing({ ...editing, description: e.target.value })
            }
            className={inputClass}
            placeholder="Detailed creative narrative shown inside the lightbox modal."
          />
        </div>

        <div>
          <label className={labelClass}>Creative Approach</label>
          <textarea
            value={editing.approach}
            maxLength={1200}
            rows={2}
            onChange={(e) =>
              setEditing({ ...editing, approach: e.target.value })
            }
            className={inputClass}
            placeholder="Process, direction, and pacing notes."
          />
        </div>

        <div>
          <label className={labelClass}>Deliverables (one per line, max 10)</label>
          <textarea
            value={deliverablesText}
            rows={3}
            onChange={(e) => setDeliverablesText(e.target.value)}
            className={inputClass}
            placeholder={'Editorial Cut\nColor Grading\nSound Design'}
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-[#F4F2EC]/10">
          <label className={labelClass}>Image URL (HTTPS or local asset path)</label>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F4F2EC]/10">
          <div>
            <label className={labelClass}>External Link Platform</label>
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
            <label className={labelClass}>External Button Label</label>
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
                <p className="text-sm font-medium text-[#F4F2EC] truncate">
                  {proj.title}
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
