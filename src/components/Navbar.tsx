import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_ITEMS, NavItem } from '../data/portfolio';

interface NavbarProps {
  activeSection: NavItem['id'];
  brandName: string;
}

export function Navbar({ activeSection, brandName }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${
        scrolled
          ? 'bg-[#08080A]/88 backdrop-blur-md border-b border-[#F4F2EC]/10'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-6 md:px-10 h-18 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#home"
          className="font-display text-[1.65rem] font-medium tracking-[-0.01em] text-[#F4F2EC] hover-text-accent transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
        >
          {brandName}
        </a>

        {/* Zone 2: Minimal navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`relative py-1 text-[0.8125rem] tracking-[0.06em] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82] ${
                  isActive
                    ? 'text-[#F4F2EC]'
                    : 'text-[#9E9B93] hover:text-[#F4F2EC]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-px bg-[#C9AE82] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-4 shrink-0">
          <a
            href="#works"
            className="hidden md:inline-flex items-center justify-center px-5 py-2.5 text-[0.75rem] font-medium tracking-[0.08em] text-[#08080A] bg-[#F4F2EC] hover:bg-[#C9AE82] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9AE82] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08080A]"
          >
            View Works
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#F4F2EC] hover:text-[#C9AE82] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9AE82]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 top-18 z-30 bg-[#08080A]/98 backdrop-blur-lg border-t border-[#F4F2EC]/10 animate-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <nav className="flex flex-col px-6 pt-10 pb-8 gap-2">
            {NAV_ITEMS.map((item, idx) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={handleLinkClick}
                  className={`flex items-baseline justify-between py-4 border-b border-[#F4F2EC]/10 transition-colors ${
                    isActive
                      ? 'text-[#C9AE82]'
                      : 'text-[#F4F2EC] hover:text-[#C9AE82]'
                  }`}
                >
                  <span className="font-display text-4xl font-normal tracking-[-0.01em]">
                    {item.label}
                  </span>
                  <span className="text-xs text-[#9E9B93] tabular-nums">
                    0{idx + 1}
                  </span>
                </a>
              );
            })}
            <div className="pt-8">
              <a
                href="#works"
                onClick={handleLinkClick}
                className="w-full inline-flex items-center justify-center px-6 py-3.5 text-xs font-medium tracking-[0.1em] text-[#08080A] bg-[#F4F2EC] hover:bg-[#C9AE82] transition-colors"
              >
                Explore Selected Works
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
