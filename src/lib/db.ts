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
} from './types';

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const DEFAULT_PROFILE: Profile = {
  firstName: 'Dmytro',
  lastName: 'Chyruk',
  title: 'AI/ML & Computer Vision Engineer',
  tagline:
    'Building real-time Computer Vision, Deep Learning, and Multimodal AI systems from research to production.',
  summary: [
    'AI/ML Engineer specializing in Computer Vision, Deep Learning, and applied AI. Experienced in designing, training, and deploying perception and multimodal pipelines.',
  ],
  photoUrl: '/img/Profile_pic.jpg',
  birthDate: '2003-10-01',
  locationFrom: 'Kharkiv, Ukraine',
  locationLiveIn: 'Kyiv, Ukraine',
  cvUrl: '/downloads/Dmytro Chyruk Resume.pdf',
  cvFilename: 'Dmytro_Chyruk_CV.pdf',
  email: '',
  availabilityStatus: 'Open to AI/ML & CV roles',
  socialLinks: [
    {
      label: 'GitHub',
      platform: 'github',
      href: 'https://github.com/DmitriyChiruk',
      text: 'DmitriyChiruk',
      showInHero: true,
    },
    {
      label: 'GitLab',
      platform: 'gitlab',
      href: 'https://gitlab.com/m9953',
      text: 'm9953',
      showInHero: true,
    },
    {
      label: 'LinkedIn',
      platform: 'linkedin',
      href: 'https://www.linkedin.com/in/dmytro-chyruk/',
      text: 'Dmytro Chyruk',
      showInHero: true,
    },
    {
      label: 'Telegram',
      platform: 'telegram',
      href: 'https://t.me/chiruk_dimasik',
      text: '@chiruk_dimasik',
      showInHero: true,
    },
  ],
};

const MONTHS_SHORT = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];

export function getPeriodStartSortKey(period: string): number {
  const raw = (period || '').trim();
  if (!raw) return 0;
  const startPart = raw.split(/\s*[–—-]\s*/)[0]?.trim() || '';

  const mMatch = /^([A-Za-z]{3,9})\s+(\d{4})$/.exec(startPart);
  if (mMatch) {
    const idx = MONTHS_SHORT.indexOf(mMatch[1].slice(0, 3).toLowerCase());
    if (idx !== -1) return Number(mMatch[2]) * 100 + (idx + 1);
  }

  const yMatch = /(\d{4})/.exec(startPart);
  if (yMatch) return Number(yMatch[1]) * 100;

  return 0;
}

export function calculateAge(birthDate: string): number | null {
  if (!birthDate) return null;
  const parts = birthDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  const today = new Date();
  let age = today.getFullYear() - y;
  const hasPassed =
    today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d);
  if (!hasPassed) age -= 1;
  return age;
}

export async function getPortfolioData(
  db: D1Database | undefined,
  options: { includeHidden?: boolean } = {}
): Promise<PortfolioData> {
  if (!db) {
    return {
      profile: DEFAULT_PROFILE,
      projects: [],
      experience: [],
      skills: [],
      education: [],
      credentials: [],
    };
  }

  const visWhere = options.includeHidden ? '' : 'WHERE visible = 1';

  try {
    const [profileRes, projectsRes, expRes, skillsRes, eduRes, credRes] = await db.batch([
      db.prepare('SELECT * FROM profile WHERE id = 1'),
      db.prepare(`SELECT * FROM projects ${visWhere} ORDER BY sort_order ASC, id DESC`),
      db.prepare(`SELECT * FROM experience ${visWhere} ORDER BY sort_order ASC, id DESC`),
      db.prepare(`SELECT * FROM skills ${visWhere} ORDER BY sort_order ASC, id ASC`),
      db.prepare(`SELECT * FROM education ${visWhere} ORDER BY sort_order ASC, id DESC`),
      db.prepare(`SELECT * FROM credentials ${visWhere} ORDER BY sort_order ASC, id DESC`),
    ]);

    const pRow = (profileRes.results?.[0] ?? null) as Record<string, unknown> | null;
    const profile: Profile = pRow
      ? {
          firstName: String(pRow.first_name ?? DEFAULT_PROFILE.firstName),
          lastName: String(pRow.last_name ?? DEFAULT_PROFILE.lastName),
          title: String(pRow.title ?? DEFAULT_PROFILE.title),
          tagline: String(pRow.tagline ?? ''),
          summary: safeJsonParse<string[]>(pRow.summary_json, []),
          photoUrl: String(pRow.photo_url ?? ''),
          birthDate: String(pRow.birth_date ?? ''),
          locationFrom: String(pRow.location_from ?? ''),
          locationLiveIn: String(pRow.location_live_in ?? ''),
          cvUrl: String(pRow.cv_url ?? ''),
          cvFilename: String(pRow.cv_filename ?? 'Dmytro_Chyruk_CV.pdf'),
          email: String(pRow.email ?? ''),
          availabilityStatus: String(pRow.availability_status ?? ''),
          socialLinks: safeJsonParse<SocialLink[]>(pRow.social_links_json, []),
        }
      : DEFAULT_PROFILE;

    const projects: Project[] = ((projectsRes.results ?? []) as Record<string, unknown>[]).map(
      (r) => ({
        id: Number(r.id),
        slug: String(r.slug ?? ''),
        title: String(r.title ?? ''),
        subtitle: String(r.subtitle ?? ''),
        description: String(r.description ?? ''),
        tags: safeJsonParse<string[]>(r.tags_json, []),
        previewUrl: String(r.preview_url ?? ''),
        previewType: r.preview_type === 'video' ? 'video' : 'image',
        media: safeJsonParse<ProjectMediaItem[]>(r.media_json, []),
        repoUrl: String(r.repo_url ?? ''),
        demoUrl: String(r.demo_url ?? ''),
        featured: Boolean(r.featured),
        visible: Boolean(r.visible),
        sortOrder: Number(r.sort_order ?? 0),
      })
    );

    const experience: ExperienceItem[] = ((expRes.results ?? []) as Record<string, unknown>[]).map(
      (r) => ({
        id: Number(r.id),
        period: String(r.period ?? ''),
        position: String(r.position ?? ''),
        company: String(r.company ?? ''),
        companyUrl: String(r.company_url ?? ''),
        details: safeJsonParse<string[]>(r.details_json, []),
        checklistTitle: String(r.checklist_title ?? ''),
        checklist: safeJsonParse<string[]>(r.checklist_json, []),
        tags: safeJsonParse<string[]>(r.tags_json, []),
        visible: Boolean(r.visible),
        sortOrder: Number(r.sort_order ?? 0),
      })
    );
    experience.sort((a, b) => {
      const diff = getPeriodStartSortKey(b.period) - getPeriodStartSortKey(a.period);
      return diff !== 0 ? diff : a.sortOrder - b.sortOrder;
    });

    const skills: SkillItem[] = ((skillsRes.results ?? []) as Record<string, unknown>[]).map(
      (r) => ({
        id: Number(r.id),
        category: String(r.category ?? 'Other'),
        name: String(r.name ?? ''),
        level: String(r.level ?? ''),
        visible: Boolean(r.visible),
        sortOrder: Number(r.sort_order ?? 0),
      })
    );

    const education: EducationItem[] = ((eduRes.results ?? []) as Record<string, unknown>[]).map(
      (r) => ({
        id: Number(r.id),
        kind: r.kind === 'course' ? 'course' : 'university',
        period: String(r.period ?? ''),
        institution: String(r.institution ?? ''),
        title: String(r.title ?? ''),
        description: String(r.description ?? ''),
        credentialId: String(r.credential_id ?? ''),
        visible: Boolean(r.visible),
        sortOrder: Number(r.sort_order ?? 0),
      })
    );
    education.sort((a, b) => {
      const diff = getPeriodStartSortKey(b.period) - getPeriodStartSortKey(a.period);
      return diff !== 0 ? diff : a.sortOrder - b.sortOrder;
    });

    const credentials: CredentialItem[] = (
      (credRes.results ?? []) as Record<string, unknown>[]
    ).map((r) => ({
      id: Number(r.id),
      kind: r.kind === 'diploma' ? 'diploma' : 'certificate',
      title: String(r.title ?? ''),
      issuer: String(r.issuer ?? ''),
      issuedDate: String(r.issued_date ?? ''),
      credentialId: String(r.credential_id ?? ''),
      verifyUrl: String(r.verify_url ?? ''),
      description: String(r.description ?? ''),
      imageUrl: String(r.image_url ?? ''),
      visible: Boolean(r.visible),
      sortOrder: Number(r.sort_order ?? 0),
    }));

    return { profile, projects, experience, skills, education, credentials };
  } catch (err) {
    console.error('[DB] Failed to load portfolio data:', err);
    return {
      profile: DEFAULT_PROFILE,
      projects: [],
      experience: [],
      skills: [],
      education: [],
      credentials: [],
    };
  }
}

export async function ensureMessagesReadColumn(db: D1Database): Promise<void> {
  try {
    await db
      .prepare('ALTER TABLE contact_messages ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0')
      .run();
  } catch {
    // Column already exists
  }
}

export async function getContactMessages(db: D1Database | undefined): Promise<ContactMessage[]> {
  if (!db) return [];
  try {
    await ensureMessagesReadColumn(db);
    const res = await db
      .prepare('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 100')
      .all();
    return ((res.results ?? []) as Record<string, unknown>[]).map((r) => ({
      id: Number(r.id),
      name: String(r.name ?? ''),
      email: String(r.email ?? ''),
      subject: String(r.subject ?? ''),
      message: String(r.message ?? ''),
      isRead: Boolean(r.is_read),
      createdAt: String(r.created_at ?? ''),
    }));
  } catch {
    return [];
  }
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
  );
}
