import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Image as ImageIcon,
  Layers,
  LogOut,
  Palette,
  RotateCcw,
  Share2,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  ACCENT_PRESETS,
  BUILTIN_ARTWORKS,
  DEFAULT_SITE_CONFIG,
  HEX_REGEX,
  SiteConfig,
} from '../data/siteConfig';
import { StoredProject } from '../hooks/usePortfolioStore';
import { AdminWorksTab } from './AdminWorksTab';

type AdminTab = 'hero' | 'works' | 'about' | 'contact' | 'theme';

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  savedConfig: SiteConfig;
  projects: StoredProject[];
  hasDbProjects: boolean;
  onSignIn: () => Promise<unknown>;
  onSignOut: () => Promise<void>;
  onPreviewChange: (cfg: SiteConfig | null) => void;
  onSaveConfig: (cfg: SiteConfig) => Promise<void>;
  onSaveProject: (project: StoredProject) => Promise<StoredProject | undefined>;
  onDeleteProject: (id: string) => Promise<void>;
  onReorderProjects: (ordered: StoredProject[]) => Promise<void>;
  onSeedDefaults: () => Promise<void>;
}

const inputClass =
  'w-full bg-[#08080A] border border-[#F4F2EC]/15 px-3.5 py-2.5 text-sm text-[#F4F2EC] placeholder:text-[#9E9B93]/60 focus:outline-none focus:border-accent transition-colors';

const labelClass =
  'block text-[0.6875rem] tracking-[0.12em] text-[#9E9B93] mb-1.5';

function RangeRow({
  label,
  value,
  min,
  max,
  suffix = '%',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[0.6875rem] tracking-[0.08em] mb-1.5">
        <span className="text-[#9E9B93]">{label}</span>
        <span className="text-[#F4F2EC] tabular-nums">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#C9AE82] cursor-pointer"
      />
    </div>
  );
}

export function AdminPanel({
  open,
  onClose,
  authReady,
  user,
  isAdmin,
  savedConfig,
  projects,
  hasDbProjects,
  onSignIn,
  onSignOut,
  onPreviewChange,
  onSaveConfig,
  onSaveProject,
  onDeleteProject,
  onReorderProjects,
  onSeedDefaults,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('hero');
  const [draft, setDraft] = useState<SiteConfig>(savedConfig);
  const [saving, setSaving] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(savedConfig);
      setNotice(null);
      setUnauthorizedHost(null);
      setCopiedHost(false);
    } else {
      onPreviewChange(null);
    }
  }, [open, savedConfig, onPreviewChange]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const notify = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const updateDraft = (patch: Partial<SiteConfig>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      if (isAdmin) {
        onPreviewChange(next);
      }
      return next;
    });
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      await onSaveConfig(draft);
      notify('success', 'All changes saved and published live.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to save changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setNotice(null);
    setUnauthorizedHost(null);
    setCopiedHost(false);
    try {
      await onSignIn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Sign-in was cancelled.';
      if (message.includes('auth/unauthorized-domain')) {
        const host = window.location.hostname;
        setUnauthorizedHost(host);
        setNotice({
          type: 'error',
          text: 'This domain needs to be added to Firebase Authorized domains before Google sign-in can work.',
        });
      } else if (message.includes('auth/popup-blocked')) {
        setNotice({
          type: 'error',
          text: 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.',
        });
      } else if (message.includes('auth/popup-closed-by-user')) {
        setNotice({
          type: 'error',
          text: 'Sign-in popup was closed or timed out before completing login. If the popup showed "can\'t reach this page" for firebaseapp.com, try Secure DNS (1.1.1.1 / 8.8.8.8), mobile data, or a VPN.',
        });
      } else if (message.includes('auth/network-request-failed')) {
        setNotice({
          type: 'error',
          text: 'Network error reaching Firebase Auth. Please check your internet connection or try Secure DNS (1.1.1.1 / 8.8.8.8).',
        });
      } else {
        setNotice({
          type: 'error',
          text: message,
        });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      setCopiedHost(false);
    }
  };

  if (!open) return null;

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'hero', label: 'Hero & Photo', icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { id: 'works', label: 'Works', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'about', label: 'About', icon: <UserIcon className="w-3.5 h-3.5" /> },
    { id: 'contact', label: 'Contact & Social', icon: <Share2 className="w-3.5 h-3.5" /> },
    { id: 'theme', label: 'Theme & Footer', icon: <Palette className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#08080A]/70 backdrop-blur-xs animate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="xxBebo Admin Panel"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[680px] h-full bg-[#0E0E12] border-l border-[#F4F2EC]/15 flex flex-col animate-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#F4F2EC]/10 bg-[#0B0B0E]">
          <div className="flex items-center gap-3">
            <Shield className="w-4 h-4 text-accent" />
            <div>
              <h2 className="font-display text-2xl leading-none text-[#F4F2EC]">
                Admin Studio
              </h2>
              <p className="text-[0.6875rem] tracking-[0.06em] text-[#9E9B93] mt-1">
                Customize your portfolio live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onPreviewChange(null);
                }}
                title="Sign out"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-[0.6875rem] tracking-[0.08em] text-[#9E9B93] border border-[#F4F2EC]/15 hover:text-[#F4F2EC] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin panel"
              className="inline-flex items-center justify-center w-9 h-9 text-[#F4F2EC] hover:text-accent cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate */}
        {!authReady ? (
          <div className="flex-1 flex items-center justify-center p-10 text-sm text-[#9E9B93]">
            Checking authentication...
          </div>
        ) : !user ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="max-w-sm w-full border border-[#F4F2EC]/12 bg-[#111116] p-8">
              <Shield className="w-8 h-8 text-accent mx-auto mb-5" />
              <h3 className="font-display text-3xl text-[#F4F2EC]">
                Owner Sign-In
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#9E9B93]">
                Sign in with your verified Google account to edit hero copy,
                adjust background photo framing, manage Works, and update social
                links.
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignIn}
                className="mt-7 w-full py-3.5 px-6 text-xs font-medium tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover-bg-accent transition-colors disabled:opacity-50 cursor-pointer"
              >
                {authBusy ? 'Opening Google Sign-In...' : 'Sign in with Google'}
              </button>
              {notice && (
                <p className="mt-4 text-xs leading-relaxed text-red-400">
                  {notice.text}
                </p>
              )}
              {unauthorizedHost && (
                <div className="mt-4 p-3.5 border border-[#F4F2EC]/12 bg-[#08080A] text-left space-y-2.5">
                  <p className="text-[0.6875rem] tracking-[0.06em] text-[#9E9B93]">
                    Firebase Console &rarr; Authentication &rarr; Settings &rarr;
                    Authorized domains &rarr; Add domain:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-[0.6875rem] text-[#F4F2EC] break-all select-all">
                      {unauthorizedHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[0.6875rem] border border-[#F4F2EC]/20 text-[#F4F2EC] hover:border-accent hover:text-accent shrink-0 cursor-pointer"
                    >
                      {copiedHost ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
              <div className="mt-6 pt-4 border-t border-[#F4F2EC]/10 text-left space-y-1.5">
                <p className="text-[0.6875rem] font-medium tracking-[0.06em] text-[#F4F2EC]/80">
                  Popup showing timeout on firebaseapp.com?
                </p>
                <p className="text-[0.6875rem] leading-relaxed text-[#9E9B93]">
                  Some networks block <span className="text-[#F4F2EC]/80">*.firebaseapp.com</span>. Enable Secure DNS (1.1.1.1 / 8.8.8.8) in your browser settings, switch to mobile data, or try a VPN and sign in again.
                </p>
              </div>
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="max-w-sm w-full border border-[#F4F2EC]/12 bg-[#111116] p-8">
              <h3 className="font-display text-3xl text-[#F4F2EC]">
                Access Restricted
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#9E9B93]">
                Signed in as{' '}
                <span className="text-[#F4F2EC]">{user.email}</span>. Only the
                authorized portfolio owner can save customizations.
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="mt-6 w-full py-3 text-xs tracking-[0.08em] border border-[#F4F2EC]/20 text-[#F4F2EC] hover:border-accent cursor-pointer"
              >
                Switch Account
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 px-4 py-2.5 overflow-x-auto border-b border-[#F4F2EC]/10 bg-[#0B0B0E]">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-[0.75rem] tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#17171C] text-accent border border-accent/40'
                        : 'text-[#9E9B93] border border-transparent hover:text-[#F4F2EC]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Inline Status Banner */}
            {notice && (
              <div
                className={`px-6 py-2.5 text-xs tracking-[0.04em] flex items-center justify-between border-b ${
                  notice.type === 'success'
                    ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-200'
                    : 'bg-red-950/60 border-red-500/30 text-red-200'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {notice.type === 'success' && <Check className="w-3.5 h-3.5" />}
                  {notice.text}
                </span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {activeTab === 'hero' && (
                <div className="space-y-6">
                  {/* Live Mini Framing Preview */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={labelClass + ' mb-0'}>
                        Live Background Preview
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            heroPhotoPosX: DEFAULT_SITE_CONFIG.heroPhotoPosX,
                            heroPhotoPosY: DEFAULT_SITE_CONFIG.heroPhotoPosY,
                            heroPhotoBrightness:
                              DEFAULT_SITE_CONFIG.heroPhotoBrightness,
                            heroPhotoContrast:
                              DEFAULT_SITE_CONFIG.heroPhotoContrast,
                            heroPhotoSaturation:
                              DEFAULT_SITE_CONFIG.heroPhotoSaturation,
                            heroScrimOpacity:
                              DEFAULT_SITE_CONFIG.heroScrimOpacity,
                            heroPhotoOffsetLeft:
                              DEFAULT_SITE_CONFIG.heroPhotoOffsetLeft,
                          })
                        }
                        className="inline-flex items-center gap-1 text-[0.6875rem] text-[#9E9B93] hover:text-accent cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Framing</span>
                      </button>
                    </div>
                    <div className="relative w-full h-44 bg-[#08080A] border border-[#F4F2EC]/15 overflow-hidden">
                      <div
                        className="absolute inset-y-0 right-0"
                        style={{ left: `${draft.heroPhotoOffsetLeft}%` }}
                      >
                        {draft.heroPhotoUrl && (
                          <img
                            src={draft.heroPhotoUrl}
                            alt="Hero background preview"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                            style={{
                              objectPosition: `${draft.heroPhotoPosX}% ${draft.heroPhotoPosY}%`,
                              filter: `brightness(${draft.heroPhotoBrightness}%) contrast(${draft.heroPhotoContrast}%) saturate(${draft.heroPhotoSaturation}%)`,
                            }}
                          />
                        )}
                      </div>
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(to right, #08080A 0%, rgba(8,8,10,${
                            draft.heroScrimOpacity / 100
                          }) 38%, transparent 100%)`,
                        }}
                      />
                      <div className="relative z-10 h-full flex flex-col justify-center p-5 max-w-[60%]">
                        <span className="text-[0.55rem] tracking-[0.14em] text-accent">
                          {draft.heroKicker}
                        </span>
                        <span className="font-display text-xl leading-tight text-[#F4F2EC] mt-1">
                          {draft.heroHeadlineStart}{' '}
                          <span className="italic text-accent">
                            {draft.heroHeadlineAccent}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Background Photo URL & Sliders */}
                  <div className="space-y-4 pt-2 border-t border-[#F4F2EC]/10">
                    <div>
                      <label className={labelClass}>
                        Background Photo URL (HTTPS or local path)
                      </label>
                      <input
                        type="text"
                        value={draft.heroPhotoUrl}
                        maxLength={600}
                        onChange={(e) =>
                          updateDraft({ heroPhotoUrl: e.target.value })
                        }
                        className={inputClass}
                        placeholder="/assets/aistudio/..."
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {BUILTIN_ARTWORKS.map((art) => (
                          <button
                            key={art.label}
                            type="button"
                            onClick={() =>
                              updateDraft({ heroPhotoUrl: art.url })
                            }
                            className="px-2.5 py-1 text-[0.6875rem] border border-[#F4F2EC]/15 text-[#9E9B93] hover:text-[#F4F2EC] hover:border-accent transition-colors cursor-pointer"
                          >
                            {art.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                      <RangeRow
                        label="Horizontal Position (X)"
                        value={draft.heroPhotoPosX}
                        min={0}
                        max={100}
                        onChange={(val) => updateDraft({ heroPhotoPosX: val })}
                      />
                      <RangeRow
                        label="Vertical Position (Y)"
                        value={draft.heroPhotoPosY}
                        min={0}
                        max={100}
                        onChange={(val) => updateDraft({ heroPhotoPosY: val })}
                      />
                      <RangeRow
                        label="Desktop Left Offset"
                        value={draft.heroPhotoOffsetLeft}
                        min={0}
                        max={55}
                        onChange={(val) =>
                          updateDraft({ heroPhotoOffsetLeft: val })
                        }
                      />
                      <RangeRow
                        label="Left Fade Scrim"
                        value={draft.heroScrimOpacity}
                        min={20}
                        max={95}
                        onChange={(val) =>
                          updateDraft({ heroScrimOpacity: val })
                        }
                      />
                      <RangeRow
                        label="Brightness"
                        value={draft.heroPhotoBrightness}
                        min={40}
                        max={120}
                        onChange={(val) =>
                          updateDraft({ heroPhotoBrightness: val })
                        }
                      />
                      <RangeRow
                        label="Contrast"
                        value={draft.heroPhotoContrast}
                        min={70}
                        max={140}
                        onChange={(val) =>
                          updateDraft({ heroPhotoContrast: val })
                        }
                      />
                      <RangeRow
                        label="Saturation"
                        value={draft.heroPhotoSaturation}
                        min={0}
                        max={130}
                        onChange={(val) =>
                          updateDraft({ heroPhotoSaturation: val })
                        }
                      />
                    </div>
                  </div>

                  {/* Hero Text */}
                  <div className="space-y-4 pt-4 border-t border-[#F4F2EC]/10">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>Brand Wordmark</label>
                        <input
                          type="text"
                          value={draft.brandName}
                          maxLength={40}
                          onChange={(e) =>
                            updateDraft({ brandName: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Hero Kicker</label>
                        <input
                          type="text"
                          value={draft.heroKicker}
                          maxLength={120}
                          onChange={(e) =>
                            updateDraft({ heroKicker: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className={labelClass}>Headline Start</label>
                        <input
                          type="text"
                          value={draft.heroHeadlineStart}
                          maxLength={80}
                          onChange={(e) =>
                            updateDraft({ heroHeadlineStart: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Italic Accent Word</label>
                        <input
                          type="text"
                          value={draft.heroHeadlineAccent}
                          maxLength={40}
                          onChange={(e) =>
                            updateDraft({ heroHeadlineAccent: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Headline End</label>
                        <input
                          type="text"
                          value={draft.heroHeadlineEnd}
                          maxLength={80}
                          onChange={(e) =>
                            updateDraft({ heroHeadlineEnd: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Hero Subtitle</label>
                      <textarea
                        rows={3}
                        value={draft.heroSubtitle}
                        maxLength={500}
                        onChange={(e) =>
                          updateDraft({ heroSubtitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>Primary CTA Label</label>
                        <input
                          type="text"
                          value={draft.heroPrimaryCta}
                          maxLength={40}
                          onChange={(e) =>
                            updateDraft({ heroPrimaryCta: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Secondary Link Label</label>
                        <input
                          type="text"
                          value={draft.heroSecondaryCta}
                          maxLength={40}
                          onChange={(e) =>
                            updateDraft({ heroSecondaryCta: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'works' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-[#F4F2EC]/10">
                    <div>
                      <label className={labelClass}>Section Kicker</label>
                      <input
                        type="text"
                        value={draft.worksKicker}
                        maxLength={80}
                        onChange={(e) =>
                          updateDraft({ worksKicker: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Heading</label>
                      <input
                        type="text"
                        value={draft.worksTitle}
                        maxLength={80}
                        onChange={(e) =>
                          updateDraft({ worksTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Italic Accent</label>
                      <input
                        type="text"
                        value={draft.worksTitleAccent}
                        maxLength={40}
                        onChange={(e) =>
                          updateDraft({ worksTitleAccent: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <AdminWorksTab
                    projects={projects}
                    hasDbProjects={hasDbProjects}
                    onSaveProject={onSaveProject}
                    onDeleteProject={onDeleteProject}
                    onReorderProjects={onReorderProjects}
                    onSeedDefaults={onSeedDefaults}
                    onNotify={notify}
                  />
                </div>
              )}

              {activeTab === 'about' && (
                <div className="space-y-5">
                  <div>
                    <label className={labelClass}>About Kicker</label>
                    <input
                      type="text"
                      value={draft.aboutKicker}
                      maxLength={80}
                      onChange={(e) =>
                        updateDraft({ aboutKicker: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>Headline Start</label>
                      <input
                        type="text"
                        value={draft.aboutHeadlineStart}
                        maxLength={80}
                        onChange={(e) =>
                          updateDraft({ aboutHeadlineStart: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Accent Phrase</label>
                      <input
                        type="text"
                        value={draft.aboutHeadlineAccent}
                        maxLength={50}
                        onChange={(e) =>
                          updateDraft({ aboutHeadlineAccent: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Headline End</label>
                      <input
                        type="text"
                        value={draft.aboutHeadlineEnd}
                        maxLength={60}
                        onChange={(e) =>
                          updateDraft({ aboutHeadlineEnd: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Biography Paragraph</label>
                    <textarea
                      rows={4}
                      value={draft.aboutBody}
                      maxLength={1200}
                      onChange={(e) =>
                        updateDraft({ aboutBody: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="pt-4 border-t border-[#F4F2EC]/10 space-y-4">
                    <span className={labelClass}>Editorial Focus Areas</span>
                    {draft.focusAreas.map((area, idx) => (
                      <div
                        key={idx}
                        className="p-4 border border-[#F4F2EC]/10 bg-[#0B0B0E] space-y-3"
                      >
                        <div className="grid grid-cols-4 gap-3">
                          <input
                            type="text"
                            value={area.index}
                            maxLength={10}
                            onChange={(e) => {
                              const next = [...draft.focusAreas];
                              next[idx] = { ...area, index: e.target.value };
                              updateDraft({ focusAreas: next });
                            }}
                            className={inputClass}
                            placeholder="01"
                          />
                          <input
                            type="text"
                            value={area.title}
                            maxLength={100}
                            onChange={(e) => {
                              const next = [...draft.focusAreas];
                              next[idx] = { ...area, title: e.target.value };
                              updateDraft({ focusAreas: next });
                            }}
                            className={inputClass + ' col-span-3'}
                            placeholder="Focus area title"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={area.detail}
                          maxLength={400}
                          onChange={(e) => {
                            const next = [...draft.focusAreas];
                            next[idx] = { ...area, detail: e.target.value };
                            updateDraft({ focusAreas: next });
                          }}
                          className={inputClass}
                          placeholder="Short editorial description"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'contact' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Contact Kicker</label>
                      <input
                        type="text"
                        value={draft.contactKicker}
                        maxLength={80}
                        onChange={(e) =>
                          updateDraft({ contactKicker: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Contact Heading</label>
                      <input
                        type="text"
                        value={draft.contactHeading}
                        maxLength={80}
                        onChange={(e) =>
                          updateDraft({ contactHeading: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Contact Subheading</label>
                    <input
                      type="text"
                      value={draft.contactSubheading}
                      maxLength={300}
                      onChange={(e) =>
                        updateDraft({ contactSubheading: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="pt-4 border-t border-[#F4F2EC]/10 space-y-4">
                    <span className={labelClass}>Official Social Links</span>
                    {draft.socialLinks.map((social, idx) => (
                      <div
                        key={social.id}
                        className="p-4 border border-[#F4F2EC]/10 bg-[#0B0B0E] space-y-3"
                      >
                        <p className="text-xs font-medium tracking-[0.1em] text-accent">
                          {social.label.toUpperCase()}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelClass}>Display Handle</label>
                            <input
                              type="text"
                              value={social.handle}
                              maxLength={80}
                              onChange={(e) => {
                                const next = [...draft.socialLinks];
                                next[idx] = { ...social, handle: e.target.value };
                                updateDraft({ socialLinks: next });
                              }}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Action Label</label>
                            <input
                              type="text"
                              value={social.actionLabel}
                              maxLength={60}
                              onChange={(e) => {
                                const next = [...draft.socialLinks];
                                next[idx] = {
                                  ...social,
                                  actionLabel: e.target.value,
                                };
                                updateDraft({ socialLinks: next });
                              }}
                              className={inputClass}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass}>URL (HTTPS)</label>
                          <input
                            type="url"
                            value={social.url}
                            maxLength={400}
                            onChange={(e) => {
                              const next = [...draft.socialLinks];
                              next[idx] = { ...social, url: e.target.value };
                              updateDraft({ socialLinks: next });
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Description</label>
                          <input
                            type="text"
                            value={social.description}
                            maxLength={260}
                            onChange={(e) => {
                              const next = [...draft.socialLinks];
                              next[idx] = {
                                ...social,
                                description: e.target.value,
                              };
                              updateDraft({ socialLinks: next });
                            }}
                            className={inputClass}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'theme' && (
                <div className="space-y-6">
                  <div>
                    <label className={labelClass}>Accent Color</label>
                    <div className="flex flex-wrap items-center gap-2.5 mt-2">
                      {ACCENT_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => updateDraft({ accentColor: preset.hex })}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs border transition-colors cursor-pointer ${
                            draft.accentColor.toLowerCase() ===
                            preset.hex.toLowerCase()
                              ? 'border-[#F4F2EC] text-[#F4F2EC] bg-[#16161B]'
                              : 'border-[#F4F2EC]/15 text-[#9E9B93] hover:text-[#F4F2EC]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <input
                        type="color"
                        aria-label="Custom accent color picker"
                        value={
                          HEX_REGEX.test(draft.accentColor)
                            ? draft.accentColor
                            : '#C9AE82'
                        }
                        onChange={(e) =>
                          updateDraft({ accentColor: e.target.value })
                        }
                        className="w-10 h-10 bg-transparent border border-[#F4F2EC]/20 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={draft.accentColor}
                        maxLength={7}
                        onChange={(e) =>
                          updateDraft({ accentColor: e.target.value })
                        }
                        className={inputClass + ' max-w-[140px] tabular-nums'}
                        placeholder="#C9AE82"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#F4F2EC]/10">
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <p className="text-sm text-[#F4F2EC]">
                          Show Marquee Divider
                        </p>
                        <p className="text-xs text-[#9E9B93] mt-0.5">
                          Animated discipline strip between Hero and Works.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={draft.showMarquee}
                        onChange={(e) =>
                          updateDraft({ showMarquee: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#C9AE82] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="pt-4 border-t border-[#F4F2EC]/10 space-y-4">
                    <div>
                      <label className={labelClass}>Footer Tagline</label>
                      <input
                        type="text"
                        value={draft.footerTagline}
                        maxLength={200}
                        onChange={(e) =>
                          updateDraft({ footerTagline: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Copyright Owner Name</label>
                      <input
                        type="text"
                        value={draft.footerCopyright}
                        maxLength={80}
                        onChange={(e) =>
                          updateDraft({ footerCopyright: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#F4F2EC]/10">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(DEFAULT_SITE_CONFIG);
                        onPreviewChange(DEFAULT_SITE_CONFIG);
                        notify(
                          'success',
                          'Default settings loaded into preview. Click Save Changes to publish.'
                        );
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs tracking-[0.06em] border border-[#F4F2EC]/15 text-[#9E9B93] hover:text-[#F4F2EC] hover:border-[#F4F2EC]/40 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Load Default Settings</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Persistent Save Footer (shown on config tabs) */}
            {activeTab !== 'works' && (
              <div className="px-6 py-4 border-t border-[#F4F2EC]/10 bg-[#0B0B0E] flex items-center justify-between gap-4">
                <p className="text-[0.6875rem] text-[#9E9B93]">
                  Live preview updates immediately. Save to publish.
                </p>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(savedConfig);
                      onPreviewChange(null);
                    }}
                    className="px-4 py-2.5 text-xs tracking-[0.06em] text-[#9E9B93] border border-[#F4F2EC]/15 hover:text-[#F4F2EC] cursor-pointer"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveConfig}
                    className="px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover-bg-accent transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
