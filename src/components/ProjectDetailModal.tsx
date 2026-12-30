import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { PortfolioProject, SocialLink } from '../data/portfolio';
import { fetchThumbnailDataUrl } from '../lib/firebase';
import {
  extractThumbnailIdFromPath,
  getCachedThumbnailPreview,
  getYouTubeFallbackThumbnail,
  resolveVideoEmbed,
} from '../utils/media';
import { EditorialPlate } from './EditorialPlate';
import { SocialIcon } from './SocialIcon';

interface ProjectDetailModalProps {
  project: PortfolioProject | null;
  socialLinks: SocialLink[];
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  totalCount: number;
  currentPosition: number;
}

export function ProjectDetailModal({
  project,
  socialLinks,
  onClose,
  onNavigate,
  totalCount,
  currentPosition,
}: ProjectDetailModalProps) {
  const [imageSrc, setImageSrc] = useState<string>(
    () => getCachedThumbnailPreview(project?.image) || project?.image || ''
  );
  const [imageFailed, setImageFailed] = useState(false);
  const triedFirestoreFallbackRef = useRef<string>('');

  useEffect(() => {
    triedFirestoreFallbackRef.current = '';
    setImageSrc(getCachedThumbnailPreview(project?.image) || project?.image || '');
    setImageFailed(false);
  }, [project?.id, project?.image]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        onNavigate('prev');
      } else if (event.key === 'ArrowRight') {
        onNavigate('next');
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose, onNavigate]);

  if (!project) return null;

  const matchedSocial = socialLinks.find(
    (link) => link.id === project.externalPlatform
  );
  const videoEmbed = resolveVideoEmbed(project.videoUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-[#08080A]/94 backdrop-blur-md animate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-media-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[1120px] max-h-[92vh] overflow-y-auto bg-[#0F0F12] border border-[#F4F2EC]/15 animate-modal-panel"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Minimal Top Viewer Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 md:px-8 py-3.5 bg-[#0F0F12]/95 backdrop-blur-sm border-b border-[#F4F2EC]/10">
          <div className="flex items-center gap-2.5 text-xs tracking-[0.1em] text-[#9E9B93]">
            <span className="text-accent tabular-nums">{project.index}</span>
            <span aria-hidden="true">/</span>
            <span>{project.category}</span>
            <span aria-hidden="true">&middot;</span>
            <span className="tabular-nums">{project.year}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close media viewer"
            className="inline-flex items-center justify-center w-9 h-9 text-[#F4F2EC] hover:text-accent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Full-Width Inline Media Player (Video or Image) */}
        <div className="p-5 md:p-8">
          <div className="w-full overflow-hidden bg-[#08080A] border border-[#F4F2EC]/10 aspect-[16/9] flex items-center justify-center">
            {videoEmbed?.kind === 'iframe' ? (
              <iframe
                src={videoEmbed.src}
                title={project.title}
                className="w-full h-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : videoEmbed?.kind === 'video' ? (
              <video
                src={videoEmbed.src}
                controls
                autoPlay
                playsInline
                poster={imageSrc || undefined}
                className="w-full h-full object-contain bg-[#08080A]"
              />
            ) : imageSrc && !imageFailed ? (
              <img
                src={imageSrc}
                alt={project.imageAlt}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  const fallback = getYouTubeFallbackThumbnail(imageSrc);
                  if (fallback && e.currentTarget.naturalWidth <= 120) {
                    setImageSrc(fallback);
                  }
                }}
                onError={() => {
                  const ytFallback = getYouTubeFallbackThumbnail(imageSrc);
                  if (ytFallback) {
                    setImageSrc(ytFallback);
                    return;
                  }
                  if (
                    extractThumbnailIdFromPath(imageSrc) &&
                    triedFirestoreFallbackRef.current !== imageSrc
                  ) {
                    const failingSrc = imageSrc;
                    triedFirestoreFallbackRef.current = failingSrc;
                    fetchThumbnailDataUrl(failingSrc).then((dataUrl) => {
                      if (dataUrl) {
                        setImageSrc(dataUrl);
                        setImageFailed(false);
                      } else {
                        setImageFailed(true);
                      }
                    });
                    return;
                  }
                  setImageFailed(true);
                }}
                className="w-full h-full object-contain bg-[#08080A]"
              />
            ) : project.plateVariant ? (
              <EditorialPlate
                variant={project.plateVariant}
                title={project.title}
                index={project.index}
                category={project.category}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-10">
                <span className="font-display text-4xl text-[#F4F2EC]">
                  {project.title}
                </span>
              </div>
            )}
          </div>

          {/* Minimal Title & Short Description Only */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2
                id="project-media-title"
                className="font-display text-[clamp(1.9rem,3.4vw,2.75rem)] font-normal leading-tight text-[#F4F2EC]"
              >
                {project.title}
              </h2>
              {project.summary && (
                <p className="mt-2 text-[0.9375rem] leading-[1.6] text-[#9E9B93]">
                  {project.summary}
                </p>
              )}
            </div>

            {matchedSocial && (
              <a
                href={matchedSocial.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 px-5 py-2.5 text-[0.75rem] font-medium tracking-[0.06em] border border-[#F4F2EC]/20 text-[#F4F2EC] hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0"
              >
                <SocialIcon platform={matchedSocial.id} className="w-3.5 h-3.5" />
                <span>{project.externalLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            )}
          </div>

          {/* Prev / Next Navigation */}
          <div className="mt-8 pt-5 border-t border-[#F4F2EC]/10 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('prev')}
              className="group inline-flex items-center gap-2 py-1.5 text-[0.8125rem] tracking-[0.06em] text-[#9E9B93] hover:text-[#F4F2EC] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>Previous</span>
            </button>

            <span className="text-[0.6875rem] tracking-[0.12em] text-[#9E9B93] tabular-nums">
              {currentPosition + 1} / {totalCount}
            </span>

            <button
              type="button"
              onClick={() => onNavigate('next')}
              className="group inline-flex items-center gap-2 py-1.5 text-[0.8125rem] tracking-[0.06em] text-[#9E9B93] hover:text-[#F4F2EC] transition-colors cursor-pointer"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
