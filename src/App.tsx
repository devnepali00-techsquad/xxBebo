import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AdminPanel } from './components/AdminPanel';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { MarqueeDivider } from './components/MarqueeDivider';
import { Navbar } from './components/Navbar';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { WorksGallery } from './components/WorksGallery';
import { FilterCategory, NavItem, PortfolioProject } from './data/portfolio';
import { usePortfolioStore } from './hooks/usePortfolioStore';

function PortfolioApp() {
  const {
    authReady,
    user,
    isAdmin,
    siteConfig,
    savedSiteConfig,
    setPreviewConfig,
    projects,
    hasDbProjects,
    signIn,
    signOut,
    saveSiteConfig,
    saveProject,
    deleteProject,
    reorderProjects,
    seedDefaultProjects,
  } = usePortfolioStore();

  const [activeSection, setActiveSection] = useState<NavItem['id']>('home');
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All');
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);

  // Support #admin hash link so the owner can open Admin Studio directly
  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#admin') {
        setAdminOpen(true);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  // Track visible section for subtle navigation highlight
  useEffect(() => {
    const sectionIds: NavItem['id'][] = ['home', 'works', 'about', 'contact'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id as NavItem['id']);
        }
      },
      {
        rootMargin: '-25% 0px -45% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const inlineViewerProjects = projects.filter(
    (p) => !p.projectUrl || !p.projectUrl.trim()
  );

  const currentProjectIndex = selectedProject
    ? inlineViewerProjects.findIndex((p) => p.id === selectedProject.id)
    : -1;

  const handleNavigateProject = useCallback(
    (direction: 'prev' | 'next') => {
      if (currentProjectIndex < 0 || inlineViewerProjects.length === 0) return;
      const total = inlineViewerProjects.length;
      const nextIndex =
        direction === 'next'
          ? (currentProjectIndex + 1) % total
          : (currentProjectIndex - 1 + total) % total;
      setSelectedProject(inlineViewerProjects[nextIndex]);
    },
    [currentProjectIndex, inlineViewerProjects]
  );

  const handleCloseAdmin = () => {
    setAdminOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  return (
    <div className="min-h-screen bg-[#08080A] text-[#F4F2EC]">
      <Navbar activeSection={activeSection} brandName={siteConfig.brandName} />

      <main>
        <Hero config={siteConfig} onSelectDiscipline={setActiveCategory} />
        {siteConfig.showMarquee && <MarqueeDivider />}
        <WorksGallery
          projects={projects}
          config={siteConfig}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          onSelectProject={setSelectedProject}
        />
        <AboutSection config={siteConfig} />
        <ContactSection config={siteConfig} />
      </main>

      <Footer config={siteConfig} onOpenAdmin={() => setAdminOpen(true)} />

      <ProjectDetailModal
        project={selectedProject}
        socialLinks={siteConfig.socialLinks}
        onClose={() => setSelectedProject(null)}
        onNavigate={handleNavigateProject}
        totalCount={inlineViewerProjects.length}
        currentPosition={currentProjectIndex >= 0 ? currentProjectIndex : 0}
      />

      <AdminPanel
        open={adminOpen}
        onClose={handleCloseAdmin}
        authReady={authReady}
        user={user}
        isAdmin={isAdmin}
        savedConfig={savedSiteConfig}
        projects={projects}
        hasDbProjects={hasDbProjects}
        onSignIn={signIn}
        onSignOut={signOut}
        onPreviewChange={setPreviewConfig}
        onSaveConfig={saveSiteConfig}
        onSaveProject={saveProject}
        onDeleteProject={deleteProject}
        onReorderProjects={reorderProjects}
        onSeedDefaults={seedDefaultProjects}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioApp />
    </ErrorBoundary>
  );
}
