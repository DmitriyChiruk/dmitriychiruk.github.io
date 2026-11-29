import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Briefcase,
  Calendar,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  GraduationCap,
  GripVertical,
  Inbox,
  LogOut,
  Mail,
  MailOpen,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type {
  ContactMessage,
  CredentialItem,
  EducationItem,
  ExperienceItem,
  PortfolioData,
  Profile,
  Project,
  ProjectMediaItem,
  SkillItem,
  SocialLink,
} from '@/lib/types';

interface Props {
  initialAuthenticated: boolean;
  authVia: string;
  authUser?: string;
}

type TabKey = 'projects' | 'experience' | 'skills' | 'credentials' | 'profile' | 'messages';

async function uploadToR2(file: File, folder: string): Promise<{ url: string; contentType: string }> {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('folder', folder);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
  const data = (await res.json()) as { url?: string; contentType?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Upload failed');
  }
  return { url: data.url, contentType: data.contentType || file.type };
}

function useDragReorder<T extends { id: number }>(
  items: T[],
  table: 'projects' | 'experience' | 'education' | 'credentials',
  onReload: () => Promise<void>,
  notify: (text: string, type?: 'ok' | 'err') => void
) {
  const [list, setList] = useState<T[]>(items);
  const [dragId, setDragId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);

  useEffect(() => {
    setList(items);
  }, [items]);

  const persistOrder = async (next: T[]) => {
    setList(next);
    try {
      const res = await fetch('/api/admin/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table, ids: next.map((i) => i.id) }),
      });
      if (!res.ok) throw new Error();
      notify('Order saved');
      await onReload();
    } catch {
      notify('Failed to save order', 'err');
      setList(items);
    }
  };

  const handleDropOn = async (targetId: number) => {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      setOverId(null);
      return;
    }
    const fromIdx = list.findIndex((i) => i.id === dragId);
    const toIdx = list.findIndex((i) => i.id === targetId);
    setDragId(null);
    setOverId(null);
    if (fromIdx === -1 || toIdx === -1) return;

    const next = [...list];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    await persistOrder(next);
  };

  const moveBy = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await persistOrder(next);
  };

  const getDragProps = (id: number) => ({
    draggable: true,
    onDragStart: () => setDragId(id),
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      if (overId !== id) setOverId(id);
    },
    onDragLeave: () => {
      if (overId === id) setOverId(null);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      handleDropOn(id);
    },
    onDragEnd: () => {
      setDragId(null);
      setOverId(null);
    },
  });

  return { list, dragId, overId, getDragProps, moveBy };
}

export default function AdminApp({ initialAuthenticated, authVia, authUser }: Props) {
  const [authed, setAuthed] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<TabKey>('projects');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [data, setData] = useState<(PortfolioData & { messages: ContactMessage[] }) | null>(null);

  const notify = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/data');
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const json = (await res.json()) as PortfolioData & { messages: ContactMessage[] };
      setData(json);
    } catch {
      notify('Failed to load admin data', 'err');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (authed) loadData();
  }, [authed, loadData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setLoginError(json.error || 'Login failed');
      return;
    }
    setAuthed(true);
    setPassword('');
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthed(false);
    setData(null);
  };

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-zinc-950">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-4"
        >
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Portfolio v2
            </p>
            <h1 className="text-xl font-bold text-slate-900 dark:text-zinc-100 mt-1">
              Admin Sign In
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              In production, protect /admin with Cloudflare Access. Locally, use ADMIN_PASSWORD.
            </p>
          </div>

          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100"
          />

          {loginError && <p className="text-xs text-red-500">{loginError}</p>}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-sm font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer"
          >
            Sign In
          </button>
        </form>
      </div>
    );
  }

  const unreadCount = (data?.messages || []).filter((m) => !m.isRead).length;

  const tabs: { key: TabKey; label: string; icon: typeof FolderKanban; count?: number; highlight?: boolean }[] = [
    { key: 'projects', label: 'Projects', icon: FolderKanban, count: data?.projects.length },
    { key: 'experience', label: 'Experience', icon: Briefcase, count: data?.experience.length },
    { key: 'skills', label: 'Skills', icon: Wrench, count: data?.skills.length },
    {
      key: 'credentials',
      label: 'Education & Certs',
      icon: Award,
      count: (data?.education.length || 0) + (data?.credentials.length || 0),
    },
    { key: 'profile', label: 'Profile & CV', icon: User },
    {
      key: 'messages',
      label: 'Messages',
      icon: Inbox,
      count: unreadCount > 0 ? unreadCount : data?.messages.length,
      highlight: unreadCount > 0,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-bold text-sm tracking-tight">Portfolio Admin</span>
            <span className="hidden sm:inline text-[11px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              {authVia}
              {authUser ? ` · ${authUser}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <a
              href="/cv"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
              title="Open auto-generated printable CV"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Generate CV</span>
            </a>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              View Site <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {authVia === 'cookie' && (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border ${
              toast.type === 'ok'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-red-600 text-white border-red-500'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-6 border-b border-slate-200 dark:border-zinc-800">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  tab === t.key
                    ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-200/60 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
                {typeof t.count === 'number' && (
                  <span
                    className={`font-mono text-[10px] ${
                      t.highlight
                        ? 'px-1.5 py-0.5 rounded-full bg-blue-600 text-white'
                        : 'opacity-70'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {!data ? (
          <div className="py-16 text-center text-sm text-slate-500">Loading workspace...</div>
        ) : (
          <>
            {tab === 'projects' && (
              <ProjectsManager projects={data.projects} onReload={loadData} notify={notify} />
            )}
            {tab === 'experience' && (
              <ExperienceManager experience={data.experience} onReload={loadData} notify={notify} />
            )}
            {tab === 'skills' && (
              <SkillsManager skills={data.skills} onReload={loadData} notify={notify} />
            )}
            {tab === 'credentials' && (
              <CredentialsManager
                education={data.education}
                credentials={data.credentials}
                onReload={loadData}
                notify={notify}
              />
            )}
            {tab === 'profile' && (
              <ProfileManager profile={data.profile} onReload={loadData} notify={notify} />
            )}
            {tab === 'messages' && (
              <MessagesViewer messages={data.messages} onReload={loadData} notify={notify} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ==================== PROJECTS MANAGER ==================== */
function ProjectsManager({
  projects,
  onReload,
  notify,
}: {
  projects: Project[];
  onReload: () => Promise<void>;
  notify: (text: string, type?: 'ok' | 'err') => void;
}) {
  const emptyForm = (): Partial<Project> => ({
    title: '',
    slug: '',
    subtitle: '',
    description: '',
    tags: [],
    previewUrl: '',
    previewType: 'image',
    media: [],
    repoUrl: '',
    demoUrl: '',
    featured: true,
    visible: true,
    sortOrder: projects.length + 1,
  });

  const [editing, setEditing] = useState<Partial<Project> | null>(null);
  const [tagsText, setTagsText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [ytUrl, setYtUrl] = useState('');
  const { list, dragId, overId, getDragProps, moveBy } = useDragReorder(
    projects,
    'projects',
    onReload,
    notify
  );

  const startEdit = (p: Project | null) => {
    const target = p ? { ...p } : emptyForm();
    setEditing(target);
    setTagsText((target.tags || []).join(', '));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const payload = {
      ...editing,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };
    const res = await fetch('/api/admin/projects', {
      method: editing.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      notify(err.error || 'Failed to save project', 'err');
      return;
    }
    notify('Project saved');
    setEditing(null);
    await onReload();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this project?')) return;
    const res = await fetch(`/api/admin/projects?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('Project deleted');
      await onReload();
    }
  };

  const handlePreviewUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url, contentType } = await uploadToR2(file, 'projects');
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              previewUrl: url,
              previewType: contentType.startsWith('video/') ? 'video' : 'image',
            }
          : prev
      );
      notify('Preview uploaded to R2');
    } catch (e) {
      notify((e as Error).message, 'err');
    } finally {
      setUploading(false);
    }
  };

  const handleGalleryUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url, contentType } = await uploadToR2(file, 'projects');
      const item: ProjectMediaItem = {
        type: contentType.startsWith('video/') ? 'video' : 'image',
        url,
        caption: file.name.replace(/\.[^.]+$/, ''),
      };
      setEditing((prev) => (prev ? { ...prev, media: [...(prev.media || []), item] } : prev));
      notify('Media added to gallery');
    } catch (e) {
      notify((e as Error).message, 'err');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Projects ({projects.length})</h2>
        <button
          onClick={() => startEdit(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Project
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white dark:bg-zinc-900 border border-blue-500/40 p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">
              {editing.id ? `Edit: ${editing.title}` : 'New Project'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-slate-500 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Title *">
              <input
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className={inputCls}
                placeholder="Real-Time Pose Estimation"
              />
            </Field>
            <Field label="URL Slug (auto if empty)">
              <input
                value={editing.slug || ''}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className={inputCls}
                placeholder="pose-estimation"
              />
            </Field>
          </div>

          <Field label="Short Subtitle (shown on card)">
            <input
              value={editing.subtitle || ''}
              onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
              className={inputCls}
              placeholder="30+ FPS 2D/3D human pose estimation pipeline with PyTorch & TensorRT."
            />
          </Field>

          <Field label="Full Description (blank line = new paragraph)">
            <textarea
              rows={5}
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Tech Tags (comma-separated)">
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className={inputCls}
                placeholder="PyTorch, OpenCV, ONNX, FastAPI"
              />
            </Field>
            <Field label="Repository URL (optional)">
              <input
                value={editing.repoUrl || ''}
                onChange={(e) => setEditing({ ...editing, repoUrl: e.target.value })}
                className={inputCls}
                placeholder="https://github.com/..."
              />
            </Field>
            <Field label="Live Demo URL (optional)">
              <input
                value={editing.demoUrl || ''}
                onChange={(e) => setEditing({ ...editing, demoUrl: e.target.value })}
                className={inputCls}
                placeholder="https://..."
              />
            </Field>
          </div>

          {/* Preview Upload */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3 bg-slate-50/50 dark:bg-zinc-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">Card Preview (Image or MP4/WebM Video)</span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer hover:opacity-90">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload to R2'}
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handlePreviewUpload(e.target.files[0])}
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-3">
                <input
                  value={editing.previewUrl || ''}
                  onChange={(e) => setEditing({ ...editing, previewUrl: e.target.value })}
                  className={inputCls}
                  placeholder="/api/media/projects/... or external URL"
                />
              </div>
              <select
                value={editing.previewType || 'image'}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    previewType: e.target.value === 'video' ? 'video' : 'image',
                  })
                }
                className={inputCls}
              >
                <option value="image">Image</option>
                <option value="video">Video (MP4/WebM)</option>
              </select>
            </div>
          </div>

          {/* Gallery Manager */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3 bg-slate-50/50 dark:bg-zinc-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">
                Gallery Media ({(editing.media || []).length} items)
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-zinc-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800">
                <Upload className="w-3.5 h-3.5" /> Add Image / Video
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleGalleryUpload(e.target.files[0])}
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                className={inputCls}
                placeholder="Or paste YouTube URL (https://youtu.be/...)"
              />
              <button
                type="button"
                onClick={() => {
                  if (!ytUrl.trim()) return;
                  setEditing({
                    ...editing,
                    media: [
                      ...(editing.media || []),
                      { type: 'youtube', url: ytUrl.trim(), caption: 'Video Demo' },
                    ],
                  });
                  setYtUrl('');
                }}
                className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-200 dark:bg-zinc-800 hover:opacity-90 shrink-0 cursor-pointer"
              >
                + YouTube
              </button>
            </div>

            {(editing.media || []).length > 0 && (
              <div className="space-y-2">
                {(editing.media || []).map((m, i) => (
                  <div
                    key={`${m.url}-${i}`}
                    className="flex items-center gap-2 text-xs bg-white dark:bg-zinc-900 p-2 rounded-lg border border-slate-200 dark:border-zinc-800"
                  >
                    <span className="font-mono uppercase text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800">
                      {m.type}
                    </span>
                    <span className="truncate flex-1 font-mono text-slate-500">{m.url}</span>
                    <input
                      value={m.caption || ''}
                      onChange={(e) => {
                        const next = [...(editing.media || [])];
                        next[i] = { ...next[i], caption: e.target.value };
                        setEditing({ ...editing, media: next });
                      }}
                      placeholder="Caption"
                      className="w-36 px-2 py-1 rounded border border-slate-200 dark:border-zinc-800 bg-transparent text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          media: (editing.media || []).filter((_, idx) => idx !== i),
                        })
                      }
                      className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editing.visible !== false}
                onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
              />
              Visible on site
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.featured)}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              Featured
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium">
              Sort order:
              <input
                type="number"
                value={editing.sortOrder ?? 0}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-zinc-800 bg-transparent"
              />
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Project
          </button>
        </form>
      )}

      <div className="space-y-2.5">
        <p className="text-[11px] font-mono text-slate-400">
          Drag rows by the handle (or use arrows) to change display order.
        </p>
        {list.map((p, idx) => (
          <div
            key={p.id}
            {...getDragProps(p.id)}
            className={`flex items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900 border transition-all cursor-grab active:cursor-grabbing ${
              dragId === p.id
                ? 'opacity-40 border-blue-500'
                : overId === p.id
                  ? 'border-blue-500 ring-2 ring-blue-500/20'
                  : 'border-slate-200 dark:border-zinc-800'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <GripVertical className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">#{idx + 1}</span>
                  <h3 className="font-semibold text-sm truncate">{p.title}</h3>
                  {p.featured && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300">
                      Featured
                    </span>
                  )}
                  {!p.visible && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">{p.subtitle || p.slug}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => moveBy(idx, -1)}
                disabled={idx === 0}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Move up"
                aria-label="Move up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => moveBy(idx, 1)}
                disabled={idx === list.length - 1}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Move down"
                aria-label="Move down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => startEdit(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(p.id)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                aria-label="Delete project"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== EXPERIENCE MANAGER ==================== */
function ExperienceManager({
  experience,
  onReload,
  notify,
}: {
  experience: ExperienceItem[];
  onReload: () => Promise<void>;
  notify: (text: string, type?: 'ok' | 'err') => void;
}) {
  const [editing, setEditing] = useState<Partial<ExperienceItem> | null>(null);
  const [detailsText, setDetailsText] = useState('');
  const [checklistText, setChecklistText] = useState('');
  const [tagsText, setTagsText] = useState('');

  const startEdit = (item: ExperienceItem | null) => {
    const target = item
      ? { ...item }
      : {
          period: '',
          position: '',
          company: '',
          companyUrl: '',
          details: [],
          checklistTitle: '',
          checklist: [],
          tags: [],
          visible: true,
          sortOrder: experience.length + 1,
        };
    setEditing(target);
    setDetailsText((target.details || []).join('\n\n'));
    setChecklistText((target.checklist || []).join('\n'));
    setTagsText((target.tags || []).join(', '));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const payload = {
      ...editing,
      details: detailsText
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      checklist: checklistText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      tags: tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res = await fetch('/api/admin/experience', {
      method: editing.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      notify('Failed to save experience', 'err');
      return;
    }
    notify('Experience saved');
    setEditing(null);
    await onReload();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this experience entry?')) return;
    await fetch(`/api/admin/experience?id=${id}`, { method: 'DELETE' });
    notify('Experience deleted');
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Work Experience ({experience.length})</h2>
        <button
          onClick={() => startEdit(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Role
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white dark:bg-zinc-900 border border-blue-500/40 p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Position *">
              <input
                required
                value={editing.position || ''}
                onChange={(e) => setEditing({ ...editing, position: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Company *">
              <input
                required
                value={editing.company || ''}
                onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>

          <PeriodPicker
            label="Period *"
            value={editing.period || ''}
            onChange={(next) => setEditing({ ...editing, period: next })}
          />

          <Field label="Summary / Details">
            <textarea
              rows={4}
              value={detailsText}
              onChange={(e) => setDetailsText(e.target.value)}
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Checklist Title (optional)">
              <input
                value={editing.checklistTitle || ''}
                onChange={(e) => setEditing({ ...editing, checklistTitle: e.target.value })}
                className={inputCls}
                placeholder="Key Contributions"
              />
            </Field>
            <Field label="Tech Tags (comma-separated)">
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          <Field label="Bullet Points (one per line)">
            <textarea
              rows={4}
              value={checklistText}
              onChange={(e) => setChecklistText(e.target.value)}
              className={inputCls}
            />
          </Field>

          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.visible !== false}
                onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
              />
              Visible
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              Order:
              <input
                type="number"
                value={editing.sortOrder ?? 0}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-zinc-800 bg-transparent"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-zinc-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        <p className="text-[11px] font-mono text-slate-400">
          Automatically sorted chronologically by start date (newest first).
        </p>
        {experience.map((exp) => (
          <div
            key={exp.id}
            className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800"
          >
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">
                {exp.position} <span className="text-slate-400 font-normal">at</span> {exp.company}
              </p>
              <p className="text-xs font-mono text-slate-500 mt-0.5">{exp.period}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => startEdit(exp)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-zinc-800 cursor-pointer"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(exp.id)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== SKILLS MANAGER ==================== */
function SkillsManager({
  skills,
  onReload,
  notify,
}: {
  skills: SkillItem[];
  onReload: () => Promise<void>;
  notify: (text: string, type?: 'ok' | 'err') => void;
}) {
  const [category, setCategory] = useState('CV & Deep Learning');
  const [name, setName] = useState('');
  const [level, setLevel] = useState('');

  const addSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch('/api/admin/skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, name, level, sortOrder: skills.length + 1 }),
    });
    if (res.ok) {
      setName('');
      setLevel('');
      notify('Skill added');
      await onReload();
    }
  };

  const deleteSkill = async (id: number) => {
    await fetch(`/api/admin/skills?id=${id}`, { method: 'DELETE' });
    notify('Skill removed');
    await onReload();
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={addSkill}
        className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <Field label="Category">
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            list="skill-cats"
            className={inputCls}
          />
          <datalist id="skill-cats">
            <option value="CV & Deep Learning" />
            <option value="LLM & Agents" />
            <option value="Engineering & Cloud" />
            <option value="Languages" />
          </datalist>
        </Field>
        <Field label="Skill Name *">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="TensorRT"
            className={inputCls}
          />
        </Field>
        <Field label="Level (optional)">
          <input
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            placeholder="e.g. Fluent"
            className={inputCls}
          />
        </Field>
        <button
          type="submit"
          className="h-10 px-4 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
        >
          + Add Skill
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {skills.map((s) => (
          <div
            key={s.id}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs"
          >
            <span className="font-mono text-[10px] text-slate-400">{s.category}</span>
            <span className="font-medium">{s.name}</span>
            {s.level && <span className="text-slate-400">({s.level})</span>}
            <button
              onClick={() => deleteSkill(s.id)}
              className="text-red-500 hover:text-red-700 cursor-pointer"
              aria-label={`Remove ${s.name}`}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== CREDENTIALS & EDUCATION MANAGER ==================== */
function CredentialsManager({
  education,
  credentials,
  onReload,
  notify,
}: {
  education: EducationItem[];
  credentials: CredentialItem[];
  onReload: () => Promise<void>;
  notify: (text: string, type?: 'ok' | 'err') => void;
}) {
  const [editingCred, setEditingCred] = useState<Partial<CredentialItem> | null>(null);
  const [editingEdu, setEditingEdu] = useState<Partial<EducationItem> | null>(null);
  const [uploading, setUploading] = useState(false);
  const credDrag = useDragReorder(credentials, 'credentials', onReload, notify);

  const saveCred = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCred) return;
    const res = await fetch('/api/admin/credentials', {
      method: editingCred.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingCred),
    });
    if (res.ok) {
      notify('Document saved');
      setEditingCred(null);
      await onReload();
    }
  };

  const toggleCredVisible = async (c: CredentialItem) => {
    await fetch('/api/admin/credentials', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...c, visible: !c.visible }),
    });
    await onReload();
  };

  const toggleEduVisible = async (e: EducationItem) => {
    await fetch('/api/admin/education', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...e, visible: !e.visible }),
    });
    notify(e.visible ? 'Education hidden' : 'Education visible');
    await onReload();
  };

  const saveEdu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEdu) return;
    const res = await fetch('/api/admin/education', {
      method: editingEdu.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingEdu),
    });
    if (res.ok) {
      notify('Education saved');
      setEditingEdu(null);
      await onReload();
    }
  };

  return (
    <div className="space-y-10">
      {/* Diplomas & Certificates */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Diplomas & Certificates ({credentials.length})</h2>
          <button
            onClick={() =>
              setEditingCred({
                kind: 'diploma',
                title: '',
                issuer: '',
                issuedDate: '',
                credentialId: '',
                verifyUrl: '',
                description: '',
                imageUrl: '',
                visible: true,
                sortOrder: credentials.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Diploma / Certificate
          </button>
        </div>

        {editingCred && (
          <form
            onSubmit={saveCred}
            className="rounded-2xl bg-white dark:bg-zinc-900 border border-blue-500/40 p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Type">
                <select
                  value={editingCred.kind || 'certificate'}
                  onChange={(e) =>
                    setEditingCred({
                      ...editingCred,
                      kind: e.target.value === 'diploma' ? 'diploma' : 'certificate',
                    })
                  }
                  className={inputCls}
                >
                  <option value="diploma">Diploma</option>
                  <option value="certificate">Certificate</option>
                </select>
              </Field>
              <Field label="Title *">
                <input
                  required
                  value={editingCred.title || ''}
                  onChange={(e) => setEditingCred({ ...editingCred, title: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Issuer">
                <input
                  value={editingCred.issuer || ''}
                  onChange={(e) => setEditingCred({ ...editingCred, issuer: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <PeriodPicker
                label="Issued Date"
                value={editingCred.issuedDate || ''}
                onChange={(next) => setEditingCred({ ...editingCred, issuedDate: next })}
                singleDate
              />
              <Field label="Credential ID">
                <input
                  value={editingCred.credentialId || ''}
                  onChange={(e) => setEditingCred({ ...editingCred, credentialId: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Verification URL">
                <input
                  value={editingCred.verifyUrl || ''}
                  onChange={(e) => setEditingCred({ ...editingCred, verifyUrl: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Description">
              <input
                value={editingCred.description || ''}
                onChange={(e) => setEditingCred({ ...editingCred, description: e.target.value })}
                className={inputCls}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-3">
              <input
                value={editingCred.imageUrl || ''}
                onChange={(e) => setEditingCred({ ...editingCred, imageUrl: e.target.value })}
                placeholder="Image URL or upload to R2"
                className={`${inputCls} flex-1`}
              />
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Scan'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploading(true);
                    try {
                      const { url } = await uploadToR2(f, 'credentials');
                      setEditingCred((prev) => (prev ? { ...prev, imageUrl: url } : prev));
                      notify('Scan uploaded to R2');
                    } catch (err) {
                      notify((err as Error).message, 'err');
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingCred(null)}
                className="px-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {credDrag.list.map((c, idx) => (
            <div
              key={c.id}
              {...credDrag.getDragProps(c.id)}
              className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border transition-all cursor-grab active:cursor-grabbing ${
                credDrag.dragId === c.id
                  ? 'opacity-40 border-blue-500'
                  : credDrag.overId === c.id
                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                    : 'border-slate-200 dark:border-zinc-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <GripVertical className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase text-blue-600 dark:text-blue-400">
                    {c.kind}
                  </span>
                  <p className="text-sm font-semibold truncate">{c.title}</p>
                  <p className="text-xs text-slate-500 truncate">{c.issuer}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => credDrag.moveBy(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 rounded-lg border border-slate-200 dark:border-zinc-800 disabled:opacity-30 cursor-pointer"
                  aria-label="Move up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  onClick={() => credDrag.moveBy(idx, 1)}
                  disabled={idx === credDrag.list.length - 1}
                  className="p-1 rounded-lg border border-slate-200 dark:border-zinc-800 disabled:opacity-30 cursor-pointer"
                  aria-label="Move down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  onClick={() => toggleCredVisible(c)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 cursor-pointer"
                  title={c.visible ? 'Hide from public site' : 'Show on public site'}
                >
                  {c.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-500" />}
                </button>
                <button
                  onClick={() => setEditingCred(c)}
                  className="px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-zinc-800 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  onClick={async () => {
                    if (!confirm('Delete document?')) return;
                    await fetch(`/api/admin/credentials?id=${c.id}`, { method: 'DELETE' });
                    await onReload();
                  }}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Education */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold inline-flex items-center gap-2">
            <GraduationCap className="w-5 h-5" /> Education ({education.length})
          </h2>
          <button
            onClick={() =>
              setEditingEdu({
                kind: 'university',
                period: '',
                institution: '',
                title: '',
                description: '',
                credentialId: '',
                visible: true,
                sortOrder: education.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Education
          </button>
        </div>

        {editingEdu && (
          <form
            onSubmit={saveEdu}
            className="rounded-2xl bg-white dark:bg-zinc-900 border border-blue-500/40 p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Kind">
                <select
                  value={editingEdu.kind || 'university'}
                  onChange={(e) =>
                    setEditingEdu({
                      ...editingEdu,
                      kind: e.target.value === 'course' ? 'course' : 'university',
                    })
                  }
                  className={inputCls}
                >
                  <option value="university">University</option>
                  <option value="course">Course</option>
                </select>
              </Field>
              <Field label="Institution *">
                <input
                  required
                  value={editingEdu.institution || ''}
                  onChange={(e) => setEditingEdu({ ...editingEdu, institution: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
            <PeriodPicker
              label="Period"
              value={editingEdu.period || ''}
              onChange={(next) => setEditingEdu({ ...editingEdu, period: next })}
            />
            <Field label="Degree / Course Title *">
              <input
                required
                value={editingEdu.title || ''}
                onChange={(e) => setEditingEdu({ ...editingEdu, title: e.target.value })}
                className={inputCls}
              />
            </Field>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editingEdu.visible !== false}
                onChange={(e) => setEditingEdu({ ...editingEdu, visible: e.target.checked })}
              />
              Visible on public site
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingEdu(null)}
                className="px-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5">
          <p className="text-[11px] font-mono text-slate-400">
            Automatically sorted chronologically by start date (newest first).
          </p>
          {education.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold truncate">{e.title}</p>
                  {!e.visible && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {e.institution} &middot; {e.period}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => toggleEduVisible(e)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 cursor-pointer"
                  title={e.visible ? 'Hide from public site' : 'Show on public site'}
                  aria-label={e.visible ? 'Hide from public site' : 'Show on public site'}
                >
                  {e.visible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-amber-500" />
                  )}
                </button>
                <button
                  onClick={() => setEditingEdu(e)}
                  className="px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-zinc-800 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  onClick={async () => {
                    if (!confirm('Delete education entry?')) return;
                    await fetch(`/api/admin/education?id=${e.id}`, { method: 'DELETE' });
                    await onReload();
                  }}
                  className="p-1.5 rounded-lg text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==================== PROFILE & CV MANAGER ==================== */
function ProfileManager({
  profile,
  onReload,
  notify,
}: {
  profile: Profile;
  onReload: () => Promise<void>;
  notify: (text: string, type?: 'ok' | 'err') => void;
}) {
  const [form, setForm] = useState<Profile>(profile);
  const [summaryText, setSummaryText] = useState((profile.summary || []).join('\n\n'));
  const [uploading, setUploading] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Profile = {
      ...form,
      summary: summaryText
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res = await fetch('/api/admin/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      notify('Profile updated');
      await onReload();
    } else {
      notify('Failed to update profile', 'err');
    }
  };

  const updateSocial = (idx: number, patch: Partial<SocialLink>) => {
    const next = [...form.socialLinks];
    next[idx] = { ...next[idx], ...patch };
    setForm({ ...form, socialLinks: next });
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 space-y-5"
    >
      <h2 className="text-lg font-bold">Profile, Photo &amp; CV</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="First Name">
          <input
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Last Name">
          <input
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Role Title">
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputCls}
          />
        </Field>
      </div>

      <Field label="Hero Tagline">
        <input
          value={form.tagline}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          className={inputCls}
        />
      </Field>

      <Field label="About Summary (blank line = new paragraph)">
        <textarea
          rows={4}
          value={summaryText}
          onChange={(e) => setSummaryText(e.target.value)}
          className={inputCls}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Field label="Availability Badge">
          <input
            value={form.availabilityStatus}
            onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Email">
          <input
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Based In">
          <input
            value={form.locationLiveIn}
            onChange={(e) => setForm({ ...form, locationLiveIn: e.target.value })}
            className={inputCls}
          />
        </Field>
        <Field label="Birth Date (YYYY-MM-DD)">
          <input
            value={form.birthDate}
            onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            className={inputCls}
          />
        </Field>
      </div>

      {/* Photo & CV R2 Uploads */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-2">
          <p className="text-xs font-semibold">Profile Photo</p>
          <input
            value={form.photoUrl}
            onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
            className={inputCls}
          />
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload Photo to R2'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const { url } = await uploadToR2(f, 'profile');
                  setForm((prev) => ({ ...prev, photoUrl: url }));
                  notify('Photo uploaded');
                } catch (err) {
                  notify((err as Error).message, 'err');
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold">Resume PDF (Download CV)</p>
            <a
              href="/cv"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Auto-generated /cv &rarr;
            </a>
          </div>
          <input
            value={form.cvUrl}
            onChange={(e) => setForm({ ...form, cvUrl: e.target.value })}
            className={inputCls}
          />
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload PDF to R2'}
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const { url } = await uploadToR2(f, 'cv');
                  setForm((prev) => ({ ...prev, cvUrl: url, cvFilename: f.name }));
                  notify('CV uploaded — click Save Profile to publish');
                } catch (err) {
                  notify((err as Error).message, 'err');
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
        </div>
      </div>

      {/* Social Links */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold">Social Links</p>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                socialLinks: [
                  ...form.socialLinks,
                  { label: 'GitHub', platform: 'github', href: 'https://', text: '', showInHero: true },
                ],
              })
            }
            className="text-xs text-blue-600 hover:underline cursor-pointer"
          >
            + Add Link
          </button>
        </div>
        {form.socialLinks.map((s, idx) => (
          <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <input
              value={s.label}
              onChange={(e) => updateSocial(idx, { label: e.target.value })}
              placeholder="Label"
              className={`${inputCls} sm:col-span-2`}
            />
            <input
              value={s.text}
              onChange={(e) => updateSocial(idx, { text: e.target.value })}
              placeholder="Display text"
              className={`${inputCls} sm:col-span-3`}
            />
            <input
              value={s.href}
              onChange={(e) => updateSocial(idx, { href: e.target.value })}
              placeholder="https://..."
              className={`${inputCls} sm:col-span-5`}
            />
            <label className="sm:col-span-1 text-xs inline-flex items-center gap-1">
              <input
                type="checkbox"
                checked={s.showInHero !== false}
                onChange={(e) => updateSocial(idx, { showInHero: e.target.checked })}
              />
              Hero
            </label>
            <button
              type="button"
              onClick={() =>
                setForm({ ...form, socialLinks: form.socialLinks.filter((_, i) => i !== idx) })
              }
              className="sm:col-span-1 text-red-500 text-xs cursor-pointer"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
      >
        <Check className="w-4 h-4" /> Save Profile
      </button>
    </form>
  );
}

/* ==================== MESSAGES INBOX ==================== */
function MessagesViewer({
  messages,
  onReload,
  notify,
}: {
  messages: ContactMessage[];
  onReload: () => Promise<void>;
  notify: (text: string, type?: 'ok' | 'err') => void;
}) {
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const readCount = messages.filter((m) => m.isRead).length;
  const unreadCount = messages.length - readCount;

  const setReadStatus = async (msg: ContactMessage, isRead: boolean) => {
    const res = await fetch('/api/admin/messages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: msg.id, isRead }),
    });
    if (res.ok) {
      setSelected((prev) => (prev && prev.id === msg.id ? { ...prev, isRead } : prev));
      await onReload();
    }
  };

  const openMessage = async (msg: ContactMessage) => {
    setSelected(msg);
    if (!msg.isRead) {
      await setReadStatus(msg, true);
    }
  };

  const deleteMessage = async (id: number) => {
    if (!confirm('Delete this message?')) return;
    const res = await fetch(`/api/admin/messages?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (selected?.id === id) setSelected(null);
      notify('Message deleted');
      await onReload();
    }
  };

  const deleteAllRead = async () => {
    if (!readCount) return;
    if (!confirm(`Delete all ${readCount} read message(s)?`)) return;
    const res = await fetch('/api/admin/messages?mode=read', { method: 'DELETE' });
    if (res.ok) {
      if (selected?.isRead) setSelected(null);
      notify(`Deleted ${readCount} read message(s)`);
      await onReload();
    }
  };

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  if (!messages.length) {
    return (
      <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-10 text-center text-sm text-slate-500">
        Inbox is empty.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Inbox Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold">Inbox ({messages.length})</h2>
          {unreadCount > 0 && (
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400">
              {unreadCount} unread
            </span>
          )}
        </div>

        {readCount > 0 && (
          <button
            onClick={deleteAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-red-600 border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/20 hover:bg-red-100/70 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete all read ({readCount})
          </button>
        )}
      </div>

      {/* Compact Inbox List */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 divide-y divide-slate-100 dark:divide-zinc-800 overflow-hidden">
        {messages.map((m) => (
          <div
            key={m.id}
            onClick={() => openMessage(m)}
            className={`group flex items-center gap-3 px-4 py-3.5 transition-colors cursor-pointer ${
              m.isRead
                ? 'bg-slate-50/40 dark:bg-zinc-950/30 hover:bg-slate-100/70 dark:hover:bg-zinc-800/50'
                : 'bg-white dark:bg-zinc-900 hover:bg-blue-50/40 dark:hover:bg-blue-950/20'
            }`}
          >
            {/* Unread / Read Status Indicator */}
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                m.isRead ? 'bg-slate-300 dark:bg-zinc-700' : 'bg-blue-600 dark:bg-blue-400'
              }`}
              title={m.isRead ? 'Read' : 'Unread'}
            />

            {/* Main Row Content */}
            <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline">
              <span
                className={`sm:col-span-3 text-xs sm:text-sm truncate ${
                  m.isRead
                    ? 'font-normal text-slate-500 dark:text-zinc-400'
                    : 'font-semibold text-slate-900 dark:text-zinc-50'
                }`}
              >
                {m.name}
              </span>
              <div className="sm:col-span-7 flex items-baseline gap-2 min-w-0">
                <span
                  className={`text-xs sm:text-sm truncate shrink-0 max-w-[55%] ${
                    m.isRead
                      ? 'font-medium text-slate-600 dark:text-zinc-400'
                      : 'font-semibold text-slate-900 dark:text-zinc-100'
                  }`}
                >
                  {m.subject}
                </span>
                <span className="text-xs text-slate-400 dark:text-zinc-500 truncate">
                  &mdash; {m.message.replace(/\s+/g, ' ')}
                </span>
              </div>
              <span className="sm:col-span-2 text-[11px] font-mono text-slate-400 sm:text-right shrink-0">
                {m.createdAt.slice(0, 16)}
              </span>
            </div>

            {/* Quick Row Actions */}
            <div
              className="flex items-center gap-1 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setReadStatus(m, !m.isRead)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-200/60 dark:hover:bg-zinc-800 cursor-pointer"
                title={m.isRead ? 'Mark as unread' : 'Mark as read'}
                aria-label={m.isRead ? 'Mark as unread' : 'Mark as read'}
              >
                {m.isRead ? <Mail className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => deleteMessage(m.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                title="Delete message"
                aria-label="Delete message"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Message Detail Card Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selected.subject}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/70">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100">
                  {selected.subject}
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  From{' '}
                  <strong className="text-slate-800 dark:text-zinc-200">{selected.name}</strong>{' '}
                  &lt;
                  <a
                    href={`mailto:${selected.email}`}
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {selected.email}
                  </a>
                  &gt; &middot; <span className="font-mono">{selected.createdAt}</span>
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-200/60 dark:hover:bg-zinc-800 cursor-pointer"
                aria-label="Close message"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 text-sm text-slate-700 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
              {selected.message}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 border-t border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/50">
              <a
                href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90"
              >
                <Mail className="w-3.5 h-3.5" /> Reply via Email
              </a>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setReadStatus(selected, !selected.isRead)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {selected.isRead ? (
                    <>
                      <Mail className="w-3.5 h-3.5" /> Mark unread
                    </>
                  ) : (
                    <>
                      <MailOpen className="w-3.5 h-3.5" /> Mark read
                    </>
                  )}
                </button>
                <button
                  onClick={() => deleteMessage(selected.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500';

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 26 }, (_, i) => CURRENT_YEAR + 4 - i);

function formatMonthValue(ym: string): string {
  if (!ym) return '';
  if (/^\d{4}$/.test(ym)) return ym;
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return '';
  return `${MONTHS_SHORT[m - 1]} ${y}`;
}

function parseMonthToken(token: string): string {
  const t = token.trim();
  const mMatch = /^([A-Za-z]{3,9})\s+(\d{4})$/.exec(t);
  if (mMatch) {
    const idx = MONTHS_SHORT.findIndex(
      (m) => m.toLowerCase() === mMatch[1].slice(0, 3).toLowerCase()
    );
    if (idx !== -1) {
      return `${mMatch[2]}-${String(idx + 1).padStart(2, '0')}`;
    }
  }
  const yMatch = /^(\d{4})$/.exec(t);
  if (yMatch) {
    return yMatch[1];
  }
  return '';
}

function parsePeriodString(period: string): {
  start: string;
  end: string;
  isPresent: boolean;
} {
  const raw = (period || '').trim();
  if (!raw) return { start: '', end: '', isPresent: false };
  const parts = raw.split(/\s*[–—-]\s*/);
  const start = parseMonthToken(parts[0] || '');
  if (parts.length < 2) {
    return { start, end: '', isPresent: false };
  }
  const second = (parts[1] || '').trim();
  if (/^present$/i.test(second)) {
    return { start, end: '', isPresent: true };
  }
  return { start, end: parseMonthToken(second), isPresent: false };
}

function compareYearMonth(a: string, b: string): number {
  if (!a || !b) return 0;
  const parse = (v: string) => {
    const [y, m] = v.split('-').map(Number);
    return (y || 0) * 100 + (m || 1);
  };
  return parse(a) - parse(b);
}

function MonthYearDropdown({
  value,
  onChange,
  placeholder,
  disabled = false,
  minValue = '',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  disabled?: boolean;
  minValue?: string;
}) {
  const [open, setOpen] = useState(false);
  const minYear = minValue ? Number(minValue.slice(0, 4)) || null : null;
  const minMonth = minValue && minValue.includes('-') ? Number(minValue.split('-')[1]) : null;
  const initialYear = Math.max(
    minYear ?? 0,
    value ? Number(value.slice(0, 4)) || CURRENT_YEAR : CURRENT_YEAR
  );
  const selectedMonth = value.includes('-') ? Number(value.split('-')[1]) : null;
  const [viewYear, setViewYear] = useState(initialYear);

  useEffect(() => {
    const targetYear = value ? Number(value.slice(0, 4)) || CURRENT_YEAR : viewYear;
    setViewYear(minYear ? Math.max(minYear, targetYear) : targetYear);
  }, [value, minYear]);

  const availableYears = minYear ? YEAR_OPTIONS.filter((y) => y >= minYear) : YEAR_OPTIONS;
  const displayLabel = formatMonthValue(value);

  const isMonthBeforeMin = (y: number, mNum: number) => {
    if (!minYear) return false;
    if (y < minYear) return true;
    if (y === minYear && minMonth !== null && mNum < minMonth) return true;
    return false;
  };

  return (
    <div className="relative flex-1 min-w-[140px]">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`${inputCls} flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        <span className={displayLabel ? '' : 'text-slate-400'}>
          {displayLabel || placeholder}
        </span>
        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && !disabled && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1.5 z-50 w-64 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-xl p-3 space-y-3">
            {/* Year Selector Header */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={minYear !== null && viewYear <= minYear}
                onClick={() => setViewYear((y) => (minYear !== null ? Math.max(minYear, y - 1) : y - 1))}
                className="px-2 py-1 rounded-lg text-xs border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Previous year"
              >
                &larr;
              </button>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="flex-1 px-2 py-1 rounded-lg text-xs font-semibold text-center bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-zinc-100 cursor-pointer"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                className="px-2 py-1 rounded-lg text-xs border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                aria-label="Next year"
              >
                &rarr;
              </button>
            </div>

            {/* 4x3 Month Grid */}
            <div className="grid grid-cols-3 gap-1.5">
              {MONTHS_SHORT.map((mName, idx) => {
                const mNum = idx + 1;
                const blocked = isMonthBeforeMin(viewYear, mNum);
                const isSelected =
                  selectedMonth === mNum && value.startsWith(String(viewYear));
                return (
                  <button
                    key={mName}
                    type="button"
                    disabled={blocked}
                    onClick={() => {
                      onChange(`${viewYear}-${String(mNum).padStart(2, '0')}`);
                      setOpen(false);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      blocked
                        ? 'opacity-30 cursor-not-allowed bg-slate-50 dark:bg-zinc-950 text-slate-400'
                        : isSelected
                          ? 'bg-blue-600 text-white cursor-pointer'
                          : 'bg-slate-50 dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer'
                    }`}
                  >
                    {mName}
                  </button>
                );
              })}
            </div>

            {/* Footer: Year only / Clear */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
              <button
                type="button"
                disabled={minYear !== null && viewYear < minYear}
                onClick={() => {
                  onChange(String(viewYear));
                  setOpen(false);
                }}
                className="font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-30 cursor-pointer"
              >
                Use year only ({viewYear})
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className="text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PeriodPicker({
  label = 'Period',
  value,
  onChange,
  singleDate = false,
}: {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  singleDate?: boolean;
}) {
  const parsed = parsePeriodString(value);
  const [start, setStart] = useState(parsed.start);
  const [end, setEnd] = useState(parsed.end);
  const [isPresent, setIsPresent] = useState(parsed.isPresent);
  const [customMode, setCustomMode] = useState(false);

  useEffect(() => {
    const p = parsePeriodString(value);
    setStart(p.start);
    setEnd(p.end);
    setIsPresent(p.isPresent);
  }, [value]);

  const emit = (nextStart: string, nextEnd: string, nextPresent: boolean) => {
    const s = formatMonthValue(nextStart);
    if (singleDate) {
      onChange(s);
      return;
    }
    if (!s) {
      onChange('');
      return;
    }
    if (nextPresent) {
      onChange(`${s} – Present`);
      return;
    }
    const e = formatMonthValue(nextEnd);
    onChange(e ? `${s} – ${e}` : s);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          {label}
          {value && (
            <span className="ml-2 font-mono text-[10px] text-blue-600 dark:text-blue-400">
              ({value})
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => setCustomMode((v) => !v)}
          className="text-[10px] font-mono text-slate-400 hover:text-blue-600 cursor-pointer"
        >
          {customMode ? 'Use picker' : 'Custom text'}
        </button>
      </div>

      {customMode ? (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={singleDate ? 'e.g. Oct 2025 or 2023' : 'e.g. Oct 2025 – Present'}
          className={inputCls}
        />
      ) : singleDate ? (
        <MonthYearDropdown
          value={start}
          placeholder="Select month / year"
          onChange={(v) => {
            setStart(v);
            emit(v, '', false);
          }}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <MonthYearDropdown
            value={start}
            placeholder="Start (e.g. Oct 2025)"
            onChange={(v) => {
              setStart(v);
              const nextEnd = v && end && compareYearMonth(end, v) < 0 ? '' : end;
              if (nextEnd !== end) setEnd(nextEnd);
              emit(v, nextEnd, isPresent);
            }}
          />
          <span className="text-xs text-slate-400">&ndash;</span>
          <MonthYearDropdown
            value={end}
            minValue={start}
            disabled={isPresent}
            placeholder={isPresent ? 'Present' : 'End (e.g. Aug 2026)'}
            onChange={(v) => {
              setEnd(v);
              emit(start, v, false);
            }}
          />
          <label className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={isPresent}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsPresent(checked);
                if (checked) setEnd('');
                emit(start, checked ? '' : end, checked);
              }}
            />
            Present
          </label>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-medium text-slate-500 dark:text-zinc-400">
        {label}
      </span>
      {children}
    </label>
  );
}
