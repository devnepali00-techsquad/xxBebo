import { ArrowUpRight } from 'lucide-react';
import { SiteConfig } from '../data/siteConfig';
import { SocialIcon } from './SocialIcon';

interface ContactSectionProps {
  config: SiteConfig;
}

export function ContactSection({ config }: ContactSectionProps) {
  return (
    <section
      id="contact"
      className="py-24 md:py-32 px-6 md:px-10 border-t border-[#F4F2EC]/10 bg-[#08080A]"
    >
      <div className="max-w-[1360px] mx-auto">
        {/* Heading Block */}
        <div className="max-w-3xl mb-14 md:mb-20">
          <p className="text-xs tracking-[0.16em] text-accent mb-5">
            {config.contactKicker}
          </p>
          <h2 className="font-display text-[clamp(3rem,6vw,5.25rem)] font-normal leading-[0.98] tracking-[-0.015em] text-[#F4F2EC]">
            {config.contactHeading}
          </h2>
          <p className="mt-6 text-[1.0625rem] md:text-[1.125rem] leading-[1.7] text-[#9E9B93] max-w-[52ch]">
            {config.contactSubheading}
          </p>
        </div>

        {/* Social Media Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {config.socialLinks.map((social, idx) => (
            <a
              key={social.id}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex flex-col justify-between min-h-[260px] p-8 md:p-9 bg-[#101014] border border-[#F4F2EC]/12 hover:border-[#C9AE82]/60 hover:bg-[#141419] transition-all duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="inline-flex items-center justify-center w-12 h-12 border border-[#F4F2EC]/15 bg-[#08080A] text-[#F4F2EC] group-hover:border-[#C9AE82] group-hover:text-[#C9AE82] transition-colors duration-300">
                  <SocialIcon platform={social.id} className="w-5 h-5" />
                </div>

                <span className="text-[0.6875rem] tracking-[0.14em] text-[#9E9B93] tabular-nums">
                  0{idx + 1}
                </span>
              </div>

              <div className="mt-10">
                <h3 className="font-display text-[2rem] font-normal leading-tight text-[#F4F2EC] group-hover:text-[#C9AE82] transition-colors duration-200">
                  {social.label}
                </h3>
                <p className="mt-1 text-xs tracking-[0.06em] text-accent opacity-90">
                  {social.handle}
                </p>
                <p className="mt-3 text-[0.875rem] leading-[1.6] text-[#9E9B93]">
                  {social.description}
                </p>
              </div>

              <div className="mt-8 pt-5 border-t border-[#F4F2EC]/10 flex items-center justify-between text-[0.75rem] tracking-[0.08em] text-[#F4F2EC] group-hover:text-[#C9AE82] transition-colors duration-200">
                <span>{social.actionLabel}</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
