import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ExperienceItem, SkillItem } from '@/lib/types';

interface Props {
  experience: ExperienceItem[];
  skills: SkillItem[];
}

export default function ExperienceSection({ experience, skills }: Props) {
  // First (most recent) role is expanded by default; older roles start collapsed so mobile & future growth stay compact
  const [expandedIds, setExpandedIds] = useState<Set<number>>(
    () => new Set(experience.length > 0 ? [experience[0].id] : [])
  );

  const allExpanded = experience.length > 0 && expandedIds.size === experience.length;

  const toggleItem = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set(experience.length > 0 ? [experience[0].id] : []));
    } else {
      setExpandedIds(new Set(experience.map((e) => e.id)));
    }
  };

  // Group skills by category while preserving order
  const skillGroups = skills.reduce<Record<string, SkillItem[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  return (
    <section
      id="experience"
      className="border-t border-slate-200/80 dark:border-zinc-800/80 bg-white/50 dark:bg-zinc-950/50"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-16">
        {/* Experience Timeline with Collapsible Cards */}
        {experience.length > 0 && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
                  Career
                </p>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
                  Work Experience
                </h2>
              </div>

              {experience.length > 1 && (
                <button
                  onClick={toggleAll}
                  className="text-xs font-mono font-medium px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:border-blue-500/40 transition-colors cursor-pointer"
                >
                  {allExpanded ? 'Collapse older roles' : `Expand all (${experience.length})`}
                </button>
              )}
            </div>

            <div className="relative space-y-4 before:absolute before:left-[11px] before:top-4 before:bottom-4 before:w-px before:bg-slate-200 dark:before:bg-zinc-800">
              {experience.map((exp, idx) => {
                const isOpen = expandedIds.has(exp.id);
                const isCurrent = idx === 0;
                return (
                  <div key={exp.id} className="relative pl-8 sm:pl-9">
                    <span
                      className={`absolute left-0 top-5 w-6 h-6 rounded-full bg-white dark:bg-zinc-950 border-2 flex items-center justify-center ${
                        isCurrent
                          ? 'border-blue-600 dark:border-blue-400'
                          : 'border-slate-300 dark:border-zinc-700'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isCurrent
                            ? 'bg-blue-600 dark:bg-blue-400'
                            : 'bg-slate-400 dark:bg-zinc-600'
                        }`}
                      />
                    </span>

                    <article className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 shadow-xs hover:border-slate-300 dark:hover:border-zinc-700 transition-colors overflow-hidden">
                      {/* Clickable Card Header */}
                      <button
                        type="button"
                        onClick={() => toggleItem(exp.id)}
                        aria-expanded={isOpen}
                        className="w-full text-left p-4 sm:p-5 flex items-start sm:items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-zinc-100 leading-snug">
                              {exp.position}
                              <span className="text-slate-400 dark:text-zinc-500 font-normal">
                                {' '}
                                at{' '}
                              </span>
                              <span className="text-blue-600 dark:text-blue-400">
                                {exp.company}
                              </span>
                            </h3>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                              {exp.period}
                            </span>
                            {!isOpen && exp.tags.length > 0 && (
                              <span className="hidden sm:inline text-xs font-mono text-slate-400 dark:text-zinc-500 truncate">
                                &middot; {exp.tags.slice(0, 4).join(', ')}
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 bg-slate-50 dark:bg-zinc-950 border border-slate-200/70 dark:border-zinc-800 shrink-0 mt-0.5 sm:mt-0">
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </span>
                      </button>

                      {/* Collapsible Body */}
                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-slate-100 dark:border-zinc-800/80 space-y-4">
                          {exp.details.length > 0 && (
                            <div className="space-y-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed pt-3">
                              {exp.details.map((d, i) => (
                                <p key={i}>{d}</p>
                              ))}
                            </div>
                          )}

                          {exp.checklist.length > 0 && (
                            <div>
                              {exp.checklistTitle && (
                                <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-2">
                                  {exp.checklistTitle}
                                </p>
                              )}
                              <ul className="space-y-2 text-sm text-slate-600 dark:text-zinc-300">
                                {exp.checklist.map((item, i) => (
                                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                                    <span className="text-blue-600 dark:text-blue-400 mt-2 w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {exp.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100 dark:border-zinc-800/80">
                              {exp.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Categorized Skills */}
        {Object.keys(skillGroups).length > 0 && (
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
              Toolbox
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-6">
              Technical Stack &amp; Languages
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(skillGroups).map(([category, items]) => (
                <div
                  key={category}
                  className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5"
                >
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-3">
                    {category}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {items.map((skill) => (
                      <span
                        key={skill.id}
                        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-medium bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-200 border border-slate-200/80 dark:border-zinc-800"
                      >
                        <span>{skill.name}</span>
                        {skill.level && (
                          <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                            &middot; {skill.level}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
