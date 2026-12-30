import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  X,
} from 'lucide-react';
import {
  PortfolioProject,
  SocialLink,
} from '../data/portfolio';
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
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [project?.id]);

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-[#08080A]/92 backdrop-blur-md animate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-detail-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[1160px] max-h-[90vh] overflow-y-auto bg-[#0F0F12] border border-[#F4F2EC]/15 animate-modal-panel"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 md:px-10 py-4 bg-[#0F0F12]/95 backdrop-blur-sm border-b border-[#F4F2EC]/10">
          <div className="flex items-center gap-3 text-xs tracking-[0.1em] text-[#9E9B93]">
            <span className="text-[#C9AE82] tabular-nums">{project.index}</span>
            <span aria-hidden="true">/</span>
            <span>{project.category}</span>
            <span aria-hidden="true">&middot;</span>
            <span className="tabular-nums">
              {currentPosition + 1} of {totalCount}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project detail"
            className="inline-flex items-center justify-center w-10 h-10 text-[#F4F2EC] hover:text-[#C9AE82] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual Showcase */}
        <div className="p-6 md:p-10">
          <div className="w-full overflow-hidden bg-[#151519] border border-[#F4F2EC]/10 aspect-[16/9]">
            {project.image && !imageFailed ? (
              <img
                src={project.image}
                alt={project.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : project.plateVariant ? (
              <EditorialPlate
                variant={project.plateVariant}
                title={project.title}
                index={project.index}
                category={project.category}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-10 bg-[#151519]">
                <span className="font-display text-4xl text-[#F4F2EC]">
                  {project.title}
                </span>
              </div>
            )}
          </div>

          {/* Editorial Content Split */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7">
              <p className="text-xs tracking-[0.14em] text-[#C9AE82] mb-3">
                {project.client}
              </p>
              <h2
                id="project-detail-title"
                className="font-display text-[clamp(2.2rem,4vw,3.4rem)] font-normal leading-[1.04] text-[#F4F2EC]"
              >
                {project.title}
              </h2>

              <p className="mt-6 text-[1rem] leading-[1.75] text-[#F4F2EC]/88 max-w-[62ch]">
                {project.description}
              </p>

              <div className="mt-8 pt-6 border-t border-[#F4F2EC]/10">
                <h3 className="text-xs tracking-[0.14em] text-[#9E9B93] mb-3">
                  Creative Approach
                </h3>
                <p className="text-[0.9375rem] leading-[1.7] text-[#9E9B93] max-w-[62ch]">
                  {project.approach}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-8 lg:pl-8 lg:border-l lg:border-[#F4F2EC]/10">
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-6 pb-6 border-b border-[#F4F2EC]/10">
                  <div>
                    <p className="text-[0.6875rem] tracking-[0.14em] text-[#9E9B93]">
                      Discipline
                    </p>
                    <p className="mt-1.5 text-sm text-[#F4F2EC]">
                      {project.category}
                    </p>
                  </div>
                  <div>
                    <p className="text-[0.6875rem] tracking-[0.14em] text-[#9E9B93]">
                      Year
                    </p>
                    <p className="mt-1.5 text-sm text-[#F4F2EC] tabular-nums">
                      {project.year}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[0.6875rem] tracking-[0.14em] text-[#9E9B93] mb-3">
                    Deliverables
                  </p>
                  <ul className="space-y-2 text-sm text-[#F4F2EC]/88">
                    {project.deliverables.map((item) => (
                      <li
                        key={item}
                        className="flex items-center justify-between py-1.5 border-b border-[#F4F2EC]/8"
                      >
                        <span>{item}</span>
                        <span aria-hidden="true" className="text-[#C9AE82]/70">
                          &mdash;
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {matchedSocial && (
                <a
                  href={matchedSocial.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center justify-between gap-3 px-6 py-4 bg-[#F4F2EC] text-[#08080A] hover:bg-[#C9AE82] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9AE82]"
                >
                  <span className="inline-flex items-center gap-3 text-[0.8125rem] font-medium tracking-[0.06em]">
                    <SocialIcon platform={matchedSocial.id} className="w-4 h-4" />
                    <span>{project.externalLabel}</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              )}
            </div>
          </div>

          {/* Prev / Next Navigation */}
          <div className="mt-12 pt-6 border-t border-[#F4F2EC]/10 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('prev')}
              className="group inline-flex items-center gap-2.5 py-2 text-[0.8125rem] tracking-[0.06em] text-[#9E9B93] hover:text-[#F4F2EC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
              <span>Previous Work</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('next')}
              className="group inline-flex items-center gap-2.5 py-2 text-[0.8125rem] tracking-[0.06em] text-[#9E9B93] hover:text-[#F4F2EC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
            >
              <span>Next Work</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
