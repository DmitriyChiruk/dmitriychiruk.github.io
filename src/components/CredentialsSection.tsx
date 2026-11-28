import { useEffect, useState } from 'react';
import { Award, ExternalLink, GraduationCap, X, ZoomIn } from 'lucide-react';
import type { CredentialItem, EducationItem } from '@/lib/types';

interface Props {
  education: EducationItem[];
  credentials: CredentialItem[];
}

export default function CredentialsSection({ education, credentials }: Props) {
  const [previewItem, setPreviewItem] = useState<CredentialItem | null>(null);
  const [filter, setFilter] = useState<'all' | 'diploma' | 'certificate'>('all');

  useEffect(() => {
    if (!previewItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [previewItem]);

  const universities = education.filter((e) => e.kind === 'university');
  const courses = education.filter((e) => e.kind === 'course');

  const hasDiplomas = credentials.some((c) => c.kind === 'diploma');
  const hasCerts = credentials.some((c) => c.kind === 'certificate');
  const filteredCredentials =
    filter === 'all' ? credentials : credentials.filter((c) => c.kind === filter);

  if (!education.length && !credentials.length) return null;

  return (
    <section id="credentials">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
            Background
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            Education, Diplomas & Certificates
          </h2>
        </div>

        {/* Education: University + Courses */}
        {(universities.length > 0 || courses.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {universities.length > 0 && (
              <div className="space-y-4">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-zinc-200">
                  <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  University
                </h3>
                <div className="space-y-3">
                  {universities.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 p-5"
                    >
                      <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                        {u.period}
                      </span>
                      <h4 className="text-base font-semibold text-slate-900 dark:text-zinc-100 mt-1">
                        {u.title}
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-zinc-400 mt-0.5">
                        {u.institution}
                      </p>
                      {u.description && (
                        <p className="text-xs text-slate-500 dark:text-zinc-500 mt-2">
                          {u.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {courses.length > 0 && (
              <div className="space-y-4">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-zinc-200">
                  <Award className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Specialized Courses
                </h3>
                <div className="space-y-3">
                  {courses.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                          {c.period}
                        </span>
                        {c.credentialId && (
                          <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                            ID: {c.credentialId}
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-semibold text-slate-900 dark:text-zinc-100 mt-1">
                        {c.title}
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-zinc-400 mt-0.5">
                        {c.institution}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Diplomas & Certificates Grid */}
        {credentials.length > 0 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-zinc-100">
                Verified Documents
              </h3>
              {hasDiplomas && hasCerts && (
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 text-xs">
                  {(['all', 'diploma', 'certificate'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setFilter(tab)}
                      className={`px-3 py-1 rounded-md font-medium capitalize transition-colors cursor-pointer ${
                        filter === tab
                          ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {tab === 'all' ? 'All' : `${tab}s`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredCredentials.map((item) => (
                <div
                  key={item.id}
                  onClick={() => item.imageUrl && setPreviewItem(item)}
                  className={`group rounded-2xl bg-white dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 overflow-hidden flex flex-col transition-all ${
                    item.imageUrl
                      ? 'cursor-pointer hover:border-blue-500/40 hover:shadow-md'
                      : ''
                  }`}
                >
                  {item.imageUrl && (
                    <div className="relative aspect-[4/3] bg-slate-100 dark:bg-zinc-950 overflow-hidden border-b border-slate-100 dark:border-zinc-800">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-mono uppercase bg-slate-950/75 text-white backdrop-blur-sm">
                        {item.kind}
                      </span>
                      <span className="absolute bottom-2.5 right-2.5 p-1.5 rounded-lg bg-slate-950/70 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <ZoomIn className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  )}

                  <div className="p-4 flex-1 flex flex-col">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 leading-snug">
                      {item.title}
                    </h4>
                    {(item.issuer || item.issuedDate) && (
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                        {[item.issuer, item.issuedDate].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {item.credentialId && (
                      <p className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 mt-1.5">
                        ID: {item.credentialId}
                      </p>
                    )}
                    {item.description && (
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-2 line-clamp-2 flex-1">
                        {item.description}
                      </p>
                    )}
                    {item.verifyUrl && (
                      <a
                        href={item.verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline mt-3"
                      >
                        Verify <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Document Lightbox Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={previewItem.title}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewItem(null)}
              className="self-end p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
              aria-label="Close document preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewItem.imageUrl}
              alt={previewItem.title}
              className="max-h-[76vh] w-auto rounded-xl shadow-2xl object-contain bg-white"
            />
            <div className="text-center text-white">
              <p className="text-sm font-semibold">{previewItem.title}</p>
              {previewItem.credentialId && (
                <p className="text-xs font-mono text-zinc-300">
                  Credential ID: {previewItem.credentialId}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
