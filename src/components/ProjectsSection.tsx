import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  ExternalLink,
  Film,
  Link2,
  Lock,
  Play,
  X,
} from 'lucide-react';
import type { Project, ProjectMediaItem } from '@/lib/types';

interface Props {
  projects: Project[];
  mode?: 'featured' | 'catalog';
  totalCount?: number;
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) return url;
      const id = u.searchParams.get('v');
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export default function ProjectsSection({
  projects,
  mode = 'featured',
  totalCount,
}: Props) {
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const cardVideoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  const pauseAllCardVideos = useCallback(() => {
    cardVideoRefs.current.forEach((v) => {
      if (!v.paused) v.pause();
    });
  }, []);

  // Pause background card previews whenever any modal (QR or Project) opens
  useEffect(() => {
    const onModalOpen = () => pauseAllCardVideos();
    window.addEventListener('portfolio-modal-open', onModalOpen);
    return () => window.removeEventListener('portfolio-modal-open', onModalOpen);
  }, [pauseAllCardVideos]);

  const handleCardEnter = (projectId: number) => {
    if (activeIndex !== null || document.body.dataset.modalOpen === 'true') return;
    const v = cardVideoRefs.current.get(projectId);
    if (v) {
      v.play().catch(() => {});
    }
  };

  const handleCardLeave = (projectId: number) => {
    const v = cardVideoRefs.current.get(projectId);
    if (v) {
      v.pause();
    }
  };

  // Build top filter tags for catalog mode
  const filterTags = useMemo(() => {
    if (mode !== 'catalog') return [];
    const counts = new Map<string, number>();
    for (const p of projects) {
      for (const tag of p.tags || []) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [
      'All',
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag]) => tag),
    ];
  }, [projects, mode]);

  const displayedProjects = useMemo(() => {
    if (mode === 'featured') {
      const featured = projects.filter((p) => p.featured);
      return (featured.length > 0 ? featured : projects).slice(0, 4);
    }
    if (selectedTag === 'All') return projects;
    return projects.filter((p) => (p.tags || []).includes(selectedTag));
  }, [projects, mode, selectedTag]);

  const activeProject = activeIndex !== null ? displayedProjects[activeIndex] ?? null : null;

  const galleryItems: ProjectMediaItem[] = useMemo(() => {
    if (!activeProject) return [];
    const items: ProjectMediaItem[] = [];
    if (activeProject.previewUrl) {
      items.push({
        type: activeProject.previewType === 'video' ? 'video' : 'image',
        url: activeProject.previewUrl,
        caption: 'Preview',
      });
    }
    for (const m of activeProject.media || []) {
      if (m.url && !items.some((existing) => existing.url === m.url)) {
        items.push(m);
      }
    }
    return items;
  }, [activeProject]);

  const openProject = useCallback(
    (index: number) => {
      pauseAllCardVideos();
      setActiveIndex(index);
      setActiveMediaIdx(0);
      setCopiedSlug(false);
      const slug = displayedProjects[index]?.slug;
      if (slug && typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#project=${encodeURIComponent(slug)}`);
      }
    },
    [displayedProjects, pauseAllCardVideos]
  );

  const closeProject = useCallback(() => {
    setActiveIndex(null);
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#project=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const goPrev = useCallback(() => {
    if (activeIndex === null || displayedProjects.length < 2) return;
    openProject((activeIndex - 1 + displayedProjects.length) % displayedProjects.length);
  }, [activeIndex, displayedProjects.length, openProject]);

  const goNext = useCallback(() => {
    if (activeIndex === null || displayedProjects.length < 2) return;
    openProject((activeIndex + 1) % displayedProjects.length);
  }, [activeIndex, displayedProjects.length, openProject]);

  // Open from URL hash (#project=slug)
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#project=')) {
        const slug = decodeURIComponent(hash.slice('#project='.length));
        const idx = displayedProjects.findIndex((p) => p.slug === slug);
        if (idx !== -1) {
          setActiveIndex(idx);
          setActiveMediaIdx(0);
        }
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [displayedProjects]);

  // Keyboard navigation + body scroll lock when modal open
  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProject();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeIndex, closeProject, goPrev, goNext]);

  const copyDirectLink = async () => {
    if (!activeProject) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#project=${encodeURIComponent(
      activeProject.slug
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedSlug(true);
      setTimeout(() => setCopiedSlug(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!projects.length) return null;

  const currentMedia = galleryItems[activeMediaIdx] ?? null;
  const hasMedia = galleryItems.length > 0;
  const allCount = totalCount ?? projects.length;

  return (
    <section
      id="projects"
      className={`max-w-6xl mx-auto px-4 sm:px-6 ${mode === 'catalog' ? 'py-8 sm:py-12' : 'py-14 sm:py-20'}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
            {mode === 'catalog' ? 'Full Archive' : 'Featured Work'}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            {mode === 'catalog' ? `All Projects (${projects.length})` : 'Selected Projects'}
          </h2>
        </div>

        {mode === 'featured' ? (
          <span className="md:hidden text-xs font-mono text-slate-400 dark:text-zinc-500">
            Swipe &rarr;
          </span>
        ) : (
          <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-md">
            Click any project to inspect demos, architecture notes, media gallery, and links.
          </p>
        )}
      </div>

      {/* Tag Filters (Catalog Mode) */}
      {mode === 'catalog' && filterTags.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-6">
          {filterTags.map((tag) => (
            <button
              key={tag}
              onClick={() => {
                setSelectedTag(tag);
                setActiveIndex(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedTag === tag
                  ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* Cards Layout:
          - Featured on mobile (< md): horizontal snap carousel so user never gets stuck scrolling!
          - Featured on desktop (md+) & Catalog: clean responsive grid */}
      <div
        className={
          mode === 'featured'
            ? 'flex md:grid md:grid-cols-2 gap-4 sm:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 pb-3 md:pb-0'
            : 'grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6'
        }
      >
        {displayedProjects.map((project, idx) => {
          const hasPreview = Boolean(project.previewUrl);
          const mediaCount =
            (hasPreview ? 1 : 0) +
            (project.media || []).filter((m) => m.url && m.url !== project.previewUrl).length;

          return (
            <article
              key={project.id}
              onClick={() => openProject(idx)}
              onMouseEnter={() => handleCardEnter(project.id)}
              onMouseLeave={() => handleCardLeave(project.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openProject(idx);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Open project details for ${project.title}`}
              className={`group relative flex flex-col rounded-2xl bg-white dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 overflow-hidden shadow-xs hover:shadow-lg hover:border-blue-500/40 dark:hover:border-blue-500/40 transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                mode === 'featured' ? 'w-[84vw] max-w-[350px] md:w-auto md:max-w-none shrink-0 snap-center' : ''
              }`}
            >
              {/* Visual Preview Area — ONLY rendered when previewUrl exists! */}
              {hasPreview && (
                <div className="relative aspect-[16/9.5] w-full overflow-hidden bg-slate-100 dark:bg-zinc-950 border-b border-slate-100 dark:border-zinc-800/80">
                  {project.previewType === 'video' ? (
                    <video
                      ref={(el) => {
                        if (el) cardVideoRefs.current.set(project.id, el);
                        else cardVideoRefs.current.delete(project.id);
                      }}
                      src={project.previewUrl}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover transform-gpu"
                    />
                  ) : (
                    <img
                      src={project.previewUrl}
                      alt={project.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  )}

                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {project.previewType === 'video' && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono font-medium bg-slate-950/75 text-white backdrop-blur-sm">
                        <Play className="w-3 h-3 fill-current" /> Video
                      </span>
                    )}
                    {mediaCount > 1 && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono font-medium bg-slate-950/75 text-white backdrop-blur-sm">
                        +{mediaCount - 1}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Card Body — adapts cleanly for text-only (Editorial) cards */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                {!hasPreview && (
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-600/10 text-blue-600 dark:text-blue-400">
                      Case Study
                    </span>
                    {!project.repoUrl && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                        <Lock className="w-3 h-3" /> Private
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                    {project.title}
                  </h3>
                  <span className="text-xs font-mono text-slate-400 dark:text-zinc-500 shrink-0 pt-0.5 group-hover:translate-x-0.5 transition-transform">
                    &rarr;
                  </span>
                </div>

                <p
                  className={`text-sm text-slate-600 dark:text-zinc-400 mb-4 flex-1 leading-relaxed ${
                    hasPreview ? 'line-clamp-2' : 'line-clamp-4'
                  }`}
                >
                  {project.subtitle || project.description}
                </p>

                {/* Tech Stack Tags */}
                {project.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100 dark:border-zinc-800/80">
                    {project.tags.slice(0, 5).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-slate-100 dark:bg-zinc-800/90 text-slate-700 dark:text-zinc-300"
                      >
                        {tag}
                      </span>
                    ))}
                    {project.tags.length > 5 && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-mono text-slate-400">
                        +{project.tags.length - 5}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {/* "Explore All Projects" Card — fills odd grid slot on desktop & caps mobile carousel */}
        {mode === 'featured' && allCount > displayedProjects.length && (
          <a
            href="/projects"
            className="group flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed border-slate-300/90 dark:border-zinc-700/90 bg-slate-50/70 dark:bg-zinc-900/40 hover:border-blue-500/60 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 p-6 sm:p-8 transition-all w-[84vw] max-w-[350px] md:w-auto md:max-w-none shrink-0 snap-center min-h-[220px]"
          >
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xs flex items-center justify-center mb-4 text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform">
              <ArrowRight className="w-5 h-5" />
            </div>
            <p className="text-xs font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1">
              +{allCount - displayedProjects.length} more in archive
            </p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100 mb-2">
              View All {allCount} Projects
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 max-w-xs">
              Browse the full catalog with technology filters, demos, and case studies.
            </p>
          </a>
        )}
      </div>

      {/* 80% Viewport Expanded Case Study Overlay Modal */}
      {activeProject && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.title}
        >
          {/* Isolated GPU backdrop layer so backdrop-blur is not recomputed on every video frame */}
          <div
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-md transform-gpu"
            onClick={closeProject}
          />
          <div
            className={`relative z-10 transform-gpu rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden ${
              hasMedia
                ? 'w-[95vw] lg:w-[84vw] max-w-6xl h-[90vh] lg:h-[82vh]'
                : 'w-[95vw] sm:w-[85vw] max-w-3xl max-h-[85vh]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/70 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0">
                  {activeIndex + 1} / {displayedProjects.length}
                </span>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-zinc-100 truncate">
                  {activeProject.title}
                </h3>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={copyDirectLink}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Copy direct link to this project"
                >
                  {copiedSlug ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{copiedSlug ? 'Copied' : 'Share'}</span>
                </button>

                {displayedProjects.length > 1 && (
                  <div className="flex items-center border border-slate-200 dark:border-zinc-800 rounded-lg overflow-hidden">
                    <button
                      onClick={goPrev}
                      className="p-1.5 text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      aria-label="Previous project"
                      title="Previous project (←)"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={goNext}
                      className="p-1.5 text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-800 border-l border-slate-200 dark:border-zinc-800 transition-colors cursor-pointer"
                      aria-label="Next project"
                      title="Next project (→)"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <button
                  onClick={closeProject}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  aria-label="Close modal"
                  title="Close (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Main Body — 2-column with gallery OR clean single-column editorial if no media */}
            <div
              className={`flex-1 overflow-y-auto ${
                hasMedia ? 'grid grid-cols-1 lg:grid-cols-12' : 'flex flex-col'
              }`}
            >
              {/* Left: Media Viewer & Gallery (only rendered when media exists) */}
              {hasMedia && currentMedia && (
                <div className="lg:col-span-7 bg-slate-100/70 dark:bg-zinc-900/50 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-zinc-800 p-4 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="flex-1 flex items-center justify-center min-h-[220px] sm:min-h-[320px] rounded-xl overflow-hidden bg-slate-950/5 dark:bg-black/40 border border-slate-200/80 dark:border-zinc-800">
                    {currentMedia.type === 'video' ? (
                      <video
                        key={currentMedia.url}
                        src={currentMedia.url}
                        controls
                        playsInline
                        autoPlay
                        muted
                        className="w-full h-full max-h-[55vh] object-contain bg-black transform-gpu"
                      />
                    ) : currentMedia.type === 'youtube' ? (
                      <iframe
                        key={currentMedia.url}
                        src={getYouTubeEmbedUrl(currentMedia.url) || currentMedia.url}
                        title={currentMedia.caption || activeProject.title}
                        className="w-full aspect-video max-h-[55vh]"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <img
                        key={currentMedia.url}
                        src={currentMedia.url}
                        alt={currentMedia.caption || activeProject.title}
                        className="w-full h-full max-h-[55vh] object-contain"
                      />
                    )}
                  </div>

                  {currentMedia.caption && (
                    <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 text-center">
                      {currentMedia.caption}
                    </p>
                  )}

                  {galleryItems.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {galleryItems.map((item, i) => (
                        <button
                          key={`${item.url}-${i}`}
                          onClick={() => setActiveMediaIdx(i)}
                          className={`relative shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer flex items-center justify-center bg-slate-200 dark:bg-zinc-800 ${
                            i === activeMediaIdx
                              ? 'border-blue-600 dark:border-blue-400 ring-2 ring-blue-500/20'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                          title={item.caption || `Media ${i + 1}`}
                        >
                          {item.type === 'image' ? (
                            <img src={item.url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center gap-0.5 text-slate-700 dark:text-zinc-200">
                              <Film className="w-4 h-4" />
                              <span className="text-[10px] font-mono uppercase">{item.type}</span>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Right (or Full Width): Project Details */}
              <div
                className={`${
                  hasMedia ? 'lg:col-span-5' : 'w-full'
                } p-5 sm:p-8 flex flex-col gap-5 overflow-y-auto`}
              >
                <div>
                  <h4 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-1.5">
                    {activeProject.title}
                  </h4>
                  {activeProject.subtitle && (
                    <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      {activeProject.subtitle}
                    </p>
                  )}
                </div>

                {activeProject.tags.length > 0 && (
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-2">
                      Technologies
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeProject.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-800"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3 text-sm sm:text-[15px] text-slate-600 dark:text-zinc-300 leading-relaxed flex-1">
                  {activeProject.description
                    .split(/\n\s*\n/)
                    .filter(Boolean)
                    .map((para, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {para.trim()}
                      </p>
                    ))}
                </div>

                {/* Links or Private indicator */}
                <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-200 dark:border-zinc-800">
                  {activeProject.repoUrl && (
                    <a
                      href={activeProject.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 transition-opacity"
                    >
                      <Code2 className="w-4 h-4" />
                      View Repository
                    </a>
                  )}
                  {activeProject.demoUrl && (
                    <a
                      href={activeProject.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Live Demo
                    </a>
                  )}
                  {!activeProject.repoUrl && !activeProject.demoUrl && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 dark:text-zinc-500">
                      <Lock className="w-3.5 h-3.5" />
                      Private / NDA repository — details available on request
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer: Quick Case Switcher */}
            {displayedProjects.length > 1 && (
              <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60 text-xs shrink-0">
                <button
                  onClick={goPrev}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[130px] sm:max-w-[240px]">
                    {
                      displayedProjects[
                        (activeIndex - 1 + displayedProjects.length) % displayedProjects.length
                      ]?.title
                    }
                  </span>
                </button>
                <span className="hidden sm:inline font-mono text-slate-400 dark:text-zinc-500">
                  &larr; &rarr; or Esc
                </span>
                <button
                  onClick={goNext}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  <span className="truncate max-w-[130px] sm:max-w-[240px]">
                    {displayedProjects[(activeIndex + 1) % displayedProjects.length]?.title}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
