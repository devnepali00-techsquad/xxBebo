import { Settings } from 'lucide-react';
import { NAV_ITEMS } from '../data/portfolio';
import { SiteConfig } from '../data/siteConfig';
import { SocialIcon } from './SocialIcon';

interface FooterProps {
  config: SiteConfig;
  onOpenAdmin: () => void;
}

export function Footer({ config, onOpenAdmin }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[#F4F2EC]/10 bg-[#08080A] px-6 md:px-10">
      <div className="max-w-[1360px] mx-auto py-12 md:py-16">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 pb-10 border-b border-[#F4F2EC]/10">
          {/* Brand */}
          <div className="flex flex-col gap-2">
            <a
              href="#home"
              className="font-display text-[1.9rem] font-medium tracking-[-0.01em] text-[#F4F2EC] hover-text-accent transition-colors w-fit"
            >
              {config.brandName}
            </a>
            <p className="text-[0.8125rem] text-[#9E9B93]">
              {config.footerTagline}
            </p>
          </div>

          {/* Minimal Footer Navigation (no Skills) */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-7"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className="text-[0.8125rem] tracking-[0.06em] text-[#9E9B93] hover:text-[#F4F2EC] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Official Social Icons */}
          <div className="flex items-center gap-3">
            {config.socialLinks.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${social.label} (opens in a new tab)`}
                className="inline-flex items-center justify-center w-10 h-10 border border-[#F4F2EC]/15 text-[#9E9B93] hover:border-[#C9AE82] hover:text-[#C9AE82] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
              >
                <SocialIcon platform={social.id} className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[0.75rem] tracking-[0.04em] text-[#9E9B93]">
          <p className="tabular-nums">
            &copy; {currentYear} {config.footerCopyright}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 text-[#9E9B93] hover:text-accent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
            <a
              href="#home"
              className="hover:text-[#F4F2EC] transition-colors w-fit"
            >
              Back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
