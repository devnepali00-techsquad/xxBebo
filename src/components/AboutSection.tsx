import { ArrowUpRight } from 'lucide-react';
import { SiteConfig } from '../data/siteConfig';
import { SocialIcon } from './SocialIcon';

interface AboutSectionProps {
  config: SiteConfig;
}

export function AboutSection({ config }: AboutSectionProps) {
  return (
    <section
      id="about"
      className="py-20 md:py-28 px-6 md:px-10 border-t border-[#F4F2EC]/10 bg-[#0B0B0E]"
    >
      <div className="max-w-[1360px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left editorial statement */}
          <div className="lg:col-span-6">
            <p className="text-xs tracking-[0.16em] text-accent mb-4">
              {config.aboutKicker}
            </p>
            <h2 className="font-display text-[clamp(2.5rem,4.5vw,3.9rem)] font-normal leading-[1.04] tracking-[-0.02em] text-[#F4F2EC] text-balance">
              {config.aboutHeadlineStart}{' '}
              <span className="italic text-accent">
                {config.aboutHeadlineAccent}
              </span>{' '}
              {config.aboutHeadlineEnd}
            </h2>

            <p className="mt-7 text-[1rem] leading-[1.8] text-[#9E9B93] max-w-[56ch]">
              {config.aboutBody}
            </p>

            {/* Clean inline social presence bar */}
            <div className="mt-10 pt-8 border-t border-[#F4F2EC]/10 flex flex-wrap items-center gap-x-8 gap-y-4">
              {config.socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 text-[0.8125rem] tracking-[0.06em] text-[#F4F2EC] hover-text-accent transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
                >
                  <SocialIcon
                    platform={link.id}
                    className="w-4 h-4 text-accent"
                  />
                  <span>{link.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </a>
              ))}
            </div>
          </div>

          {/* Right editorial focus notes (no skills, no bars, no percentages) */}
          <div className="lg:col-span-6 lg:pl-8">
            <div className="divide-y divide-[#F4F2EC]/10 border-y border-[#F4F2EC]/10">
              {config.focusAreas.map((area) => (
                <div
                  key={`${area.index}-${area.title}`}
                  className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
                >
                  <span className="sm:col-span-2 text-xs tracking-[0.14em] text-accent tabular-nums">
                    {area.index}
                  </span>
                  <div className="sm:col-span-10">
                    <h3 className="font-display text-[1.65rem] font-normal text-[#F4F2EC]">
                      {area.title}
                    </h3>
                    <p className="mt-2 text-[0.9375rem] leading-[1.68] text-[#9E9B93] max-w-[50ch]">
                      {area.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
