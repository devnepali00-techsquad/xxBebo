import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import {
  FilterCategory,
  PROJECT_CATEGORIES,
  PortfolioProject,
} from '../data/portfolio';
import { SiteConfig } from '../data/siteConfig';
import { fetchThumbnailDataUrl } from '../lib/firebase';
import {
  extractThumbnailIdFromPath,
  getCachedThumbnailPreview,
  getYouTubeFallbackThumbnail,
  isSafeExternalUrl,
  resolveVideoEmbed,
} from '../utils/media';
import { EditorialPlate } from './EditorialPlate';

interface WorksGalleryProps {
  projects: PortfolioProject[];
  config: SiteConfig;
  activeCategory: FilterCategory;
  onCategoryChange: (category: FilterCategory) => void;
  onSelectProject: (project: PortfolioProject) => void;
}

interface ProjectCardProps {
  project: PortfolioProject;
  onSelect: (project: PortfolioProject) => void;
  isWide?: boolean;
}

function ProjectCard({ project, onSelect, isWide = false }: ProjectCardProps) {
  const [imageSrc, setImageSrc] = useState<string>(
    () => getCachedThumbnailPreview(project.image) || project.image || ''
  );
  const [imageFailed, setImageFailed] = useState(false);
  const triedFirestoreFallbackRef = useRef<string>('');

  useEffect(() => {
    triedFirestoreFallbackRef.current = '';
    setImageSrc(getCachedThumbnailPreview(project.image) || project.image || '');
    setImageFailed(false);
  }, [project.image, project.id]);

  const websiteUrl = isSafeExternalUrl(project.projectUrl);
  const hasInlineVideo = Boolean(resolveVideoEmbed(project.videoUrl));

  const cardInner = (
    <>
      {/* Artwork Frame */}
      <div
        className={`relative w-full overflow-hidden bg-[#111114] border border-[#F4F2EC]/12 transition-colors duration-300 group-hover:border-[#C9AE82]/50 ${
          isWide ? 'aspect-[16/9]' : 'aspect-[4/3]'
        }`}
      >
        {imageSrc && !imageFailed ? (
          <img
            src={imageSrc}
            alt={project.imageAlt}
            referrerPolicy="no-referrer"
            loading="lazy"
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
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : project.plateVariant ? (
          <EditorialPlate
            variant={project.plateVariant}
            title={project.title}
            index={project.index}
            category={project.category}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#121216] text-center">
            <span className="font-display text-3xl text-[#F4F2EC]">
              {project.title}
            </span>
            <span className="mt-2 text-xs tracking-[0.12em] text-[#9E9B93]">
              {project.category}
            </span>
          </div>
        )}

        {/* Hover scrim cue */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#08080A]/65 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        />

        {/* Video play affordance or website external icon */}
        {!websiteUrl && hasInlineVideo ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center"
          >
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#08080A]/75 backdrop-blur-sm border border-[#F4F2EC]/30 text-[#F4F2EC] group-hover:border-accent group-hover:text-accent transition-all duration-300">
              <Play className="w-4 h-4 ml-0.5" />
            </span>
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 bg-[#08080A]/75 backdrop-blur-sm border border-[#F4F2EC]/20 text-[#F4F2EC] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
          >
            <ArrowUpRight className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Clean unboxed editorial metadata with short description only */}
      <div className="pt-4 pb-2 flex flex-col gap-1.5 border-b border-[#F4F2EC]/10 transition-colors duration-300 group-hover:border-[#C9AE82]/40">
        <div className="flex items-center gap-2 text-[0.75rem] tracking-[0.06em] text-[#9E9B93] min-w-0 truncate">
          <span className="tabular-nums text-accent">{project.index}</span>
          <span aria-hidden="true">&middot;</span>
          <span className="truncate">{project.category}</span>
          <span aria-hidden="true">&middot;</span>
          <span className="tabular-nums">{project.year}</span>
        </div>

        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-[1.65rem] md:text-[1.85rem] font-normal leading-tight text-[#F4F2EC] group-hover:text-[#C9AE82] transition-colors duration-200">
            {project.title}
          </h3>
          <span className="inline-flex items-center gap-1 text-[0.75rem] tracking-[0.08em] text-[#9E9B93] group-hover:text-[#F4F2EC] transition-colors whitespace-nowrap shrink-0">
            <span>
              {websiteUrl
                ? 'Open Site'
                : hasInlineVideo
                  ? 'Watch'
                  : 'View'}
            </span>
            {websiteUrl && <ArrowUpRight className="w-3 h-3" />}
          </span>
        </div>

        {project.summary && (
          <p className="text-[0.875rem] leading-[1.55] text-[#9E9B93] line-clamp-1 max-w-[60ch]">
            {project.summary}
          </p>
        )}
      </div>
    </>
  );

  return (
    <article
      className={`group flex flex-col h-full ${
        isWide ? 'md:col-span-2' : 'md:col-span-1'
      }`}
    >
      {websiteUrl ? (
        <a
          href={websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${project.title} website in a new tab`}
          className="text-left flex flex-col w-full h-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82] focus-visible:ring-offset-4 focus-visible:ring-offset-[#08080A]"
        >
          {cardInner}
        </a>
      ) : (
        <button
          type="button"
          onClick={() => onSelect(project)}
          aria-label={`View ${project.title}`}
          className="text-left flex flex-col w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82] focus-visible:ring-offset-4 focus-visible:ring-offset-[#08080A]"
        >
          {cardInner}
        </button>
      )}
    </article>
  );
}

export function WorksGallery({
  projects,
  config,
  activeCategory,
  onCategoryChange,
  onSelectProject,
}: WorksGalleryProps) {
  const filteredProjects =
    activeCategory === 'All'
      ? projects
      : projects.filter((project) => project.category === activeCategory);

  const getCount = (category: FilterCategory) => {
    if (category === 'All') return projects.length;
    return projects.filter((p) => p.category === category).length;
  };

  return (
    <section
      id="works"
      className="py-20 md:py-28 px-6 md:px-10 max-w-[1360px] mx-auto"
    >
      {/* Editorial Section Heading */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#F4F2EC]/12">
        <div className="max-w-2xl">
          <p className="text-xs tracking-[0.16em] text-accent mb-4">
            {config.worksKicker}
          </p>
          <h2 className="font-display text-[clamp(2.6rem,4.8vw,4.2rem)] font-normal leading-[1.02] tracking-[-0.02em] text-[#F4F2EC] text-balance">
            {config.worksTitle}{' '}
            <span className="italic text-accent">{config.worksTitleAccent}</span>
          </h2>
        </div>

        <p className="text-[0.9375rem] leading-[1.7] text-[#9E9B93] max-w-[44ch]">
          {config.worksSubtitle}
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter projects by category"
        className="flex flex-wrap items-center gap-x-7 gap-y-3 py-7 border-b border-[#F4F2EC]/10 mb-12"
      >
        {PROJECT_CATEGORIES.map((category) => {
          const isActive = activeCategory === category;
          const count = getCount(category);
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onCategoryChange(category)}
              className={`relative py-1.5 text-[0.8125rem] tracking-[0.06em] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82] ${
                isActive
                  ? 'text-[#F4F2EC] font-medium'
                  : 'text-[#9E9B93] hover:text-[#F4F2EC]'
              }`}
            >
              <span>{category}</span>
              <span
                className={`ml-1.5 text-[0.6875rem] tabular-nums ${
                  isActive ? 'text-accent' : 'text-[#9E9B93]/70'
                }`}
              >
                {count < 10 ? `0${count}` : count}
              </span>
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 -bottom-px h-px bg-accent transition-transform duration-200 origin-left ${
                  isActive ? 'scale-x-100' : 'scale-x-0'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Dynamic Editorial Gallery Grid */}
      {filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 items-start">
          {filteredProjects.map((project) => {
            const useWideSpan =
              activeCategory === 'All' && project.featuredSpan === 'wide';
            return (
              <ProjectCard
                key={project.id}
                project={project}
                onSelect={onSelectProject}
                isWide={useWideSpan}
              />
            );
          })}
        </div>
      ) : (
        <div className="py-24 text-center border border-[#F4F2EC]/10 bg-[#111114]">
          <p className="font-display text-2xl text-[#F4F2EC]">
            No works found in this discipline.
          </p>
          <button
            type="button"
            onClick={() => onCategoryChange('All')}
            className="mt-5 px-5 py-2.5 text-xs tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover-bg-accent transition-colors cursor-pointer"
          >
            Show All Works
          </button>
        </div>
      )}
    </section>
  );
}
