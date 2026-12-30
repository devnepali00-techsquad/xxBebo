import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { DISCIPLINES, ProjectCategory } from '../data/portfolio';
import { SiteConfig } from '../data/siteConfig';

interface HeroProps {
  config: SiteConfig;
  onSelectDiscipline: (discipline: ProjectCategory) => void;
}

export function Hero({ config, onSelectDiscipline }: HeroProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [config.heroPhotoUrl]);

  const scrimAlpha = Math.max(0.2, Math.min(0.95, config.heroScrimOpacity / 100));

  return (
    <section
      id="home"
      className="relative overflow-hidden min-h-[min(100svh,920px)] flex flex-col justify-between bg-[#08080A]"
    >
      {/* Seamless background portrait layer */}
      {!imgError && config.heroPhotoUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Portrait anchored by live offset on desktop, full-bleed on mobile */}
          <div
            className="absolute inset-0 hidden lg:block"
            style={{ left: `${config.heroPhotoOffsetLeft}%` }}
          >
            <img
              src={config.heroPhotoUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-700 ease-out"
              style={{
                objectPosition: `${config.heroPhotoPosX}% ${config.heroPhotoPosY}%`,
                filter: `brightness(${config.heroPhotoBrightness}%) contrast(${config.heroPhotoContrast}%) saturate(${config.heroPhotoSaturation}%)`,
              }}
            />
          </div>

          <div className="absolute inset-0 lg:hidden">
            <img
              src={config.heroPhotoUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
              style={{
                objectPosition: `${config.heroPhotoPosX}% ${config.heroPhotoPosY}%`,
                filter: `brightness(${config.heroPhotoBrightness}%) contrast(${config.heroPhotoContrast}%) saturate(${config.heroPhotoSaturation}%)`,
              }}
            />
          </div>

          {/* Mobile overall contrast veil so foreground text stays crisp */}
          <div
            className="absolute inset-0 lg:hidden"
            style={{
              backgroundColor: `rgba(8,8,10,${Math.min(0.72, scrimAlpha * 0.68)})`,
            }}
          />

          {/* Desktop smooth left-to-right obsidian fade merging photo into canvas */}
          <div
            className="hidden lg:block absolute inset-0"
            style={{
              background: `linear-gradient(to right, #08080A 0%, rgba(8,8,10,${scrimAlpha}) 36%, transparent 100%)`,
            }}
          />
          <div
            className="hidden lg:block absolute inset-y-0 w-[42%]"
            style={{
              left: `${config.heroPhotoOffsetLeft}%`,
              background: `linear-gradient(to right, #08080A 0%, rgba(8,8,10,${scrimAlpha * 0.5}) 45%, transparent 100%)`,
            }}
          />

          {/* Top & right subtle luxury edge vignettes */}
          <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#08080A]/85 via-[#08080A]/30 to-transparent" />
          <div className="hidden lg:block absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#08080A]/80 to-transparent" />

          {/* Bottom fade melting portrait cleanly into the discipline bar */}
          <div className="absolute inset-x-0 bottom-0 h-56 md:h-64 bg-gradient-to-t from-[#08080A] via-[#08080A]/72 to-transparent" />
        </div>
      )}

      {/* Foreground Hero Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-between max-w-[1360px] w-full mx-auto px-6 md:px-10 pt-32 md:pt-36 lg:pt-44 pb-12 md:pb-16">
        <div className="max-w-[680px] xl:max-w-[740px] py-4 md:py-8 animate-rise">
          <p className="text-xs tracking-[0.16em] text-accent mb-6">
            {config.heroKicker}
          </p>

          <h1 className="font-display text-[clamp(3rem,6.4vw,5.75rem)] font-normal leading-[0.98] tracking-[-0.02em] text-[#F4F2EC] text-balance">
            {config.heroHeadlineStart}{' '}
            <span className="italic text-accent">{config.heroHeadlineAccent}</span>{' '}
            {config.heroHeadlineEnd}
          </h1>

          <p className="mt-8 text-[1rem] md:text-[1.0625rem] leading-[1.7] text-[#CFCBC2] lg:text-[#B5B2A9] max-w-[52ch]">
            {config.heroSubtitle}
          </p>

          <div className="mt-10 md:mt-12 flex flex-wrap items-center gap-6">
            <a
              href="#works"
              className="group inline-flex items-center gap-3 px-7 py-3.5 text-[0.8125rem] font-medium tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover-bg-accent transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9AE82] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08080A]"
            >
              <span>{config.heroPrimaryCta}</span>
              <ArrowDownRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>

            <a
              href="#contact"
              className="group inline-flex items-center gap-2 py-2 text-[0.8125rem] tracking-[0.06em] text-[#F4F2EC] hover-text-accent transition-colors duration-200 border-b border-[#F4F2EC]/35 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
            >
              <span>{config.heroSecondaryCta}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </a>
          </div>
        </div>

        {/* Full-width discipline index strip resting softly along the bottom */}
        <div className="mt-16 md:mt-20 pt-8 border-t border-[#F4F2EC]/14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          {DISCIPLINES.map((discipline, idx) => (
            <a
              key={discipline}
              href="#works"
              onClick={() => onSelectDiscipline(discipline)}
              className="group flex flex-col gap-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
            >
              <span className="text-[0.6875rem] tracking-[0.12em] text-accent opacity-80 tabular-nums">
                0{idx + 1}
              </span>
              <span className="font-display text-[1.25rem] md:text-[1.35rem] text-[#F4F2EC] group-hover:text-[#C9AE82] transition-colors duration-200">
                {discipline}
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
