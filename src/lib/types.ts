export interface SocialLink {
  label: string;
  platform: 'github' | 'gitlab' | 'linkedin' | 'telegram' | 'email' | 'phone' | 'website' | 'x';
  href: string;
  text: string;
  showInHero?: boolean;
}

export interface Profile {
  firstName: string;
  lastName: string;
  title: string;
  tagline: string;
  summary: string[];
  photoUrl: string;
  birthDate: string;
  locationFrom: string;
  locationLiveIn: string;
  cvUrl: string;
  cvFilename: string;
  email: string;
  availabilityStatus: string;
  socialLinks: SocialLink[];
}

export interface ProjectMediaItem {
  type: 'image' | 'video' | 'youtube';
  url: string;
  caption?: string;
}

export interface Project {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  previewUrl: string;
  previewType: 'image' | 'video';
  media: ProjectMediaItem[];
  repoUrl: string;
  demoUrl: string;
  featured: boolean;
  visible: boolean;
  sortOrder: number;
}

export interface ExperienceItem {
  id: number;
  period: string;
  position: string;
  company: string;
  companyUrl: string;
  details: string[];
  checklistTitle: string;
  checklist: string[];
  tags: string[];
  visible: boolean;
  sortOrder: number;
}

export interface SkillItem {
  id: number;
  category: string;
  name: string;
  level: string;
  visible: boolean;
  sortOrder: number;
}

export interface EducationItem {
  id: number;
  kind: 'university' | 'course';
  period: string;
  institution: string;
  title: string;
  description: string;
  credentialId: string;
  visible: boolean;
  sortOrder: number;
}

export interface CredentialItem {
  id: number;
  kind: 'diploma' | 'certificate';
  title: string;
  issuer: string;
  issuedDate: string;
  credentialId: string;
  verifyUrl: string;
  description: string;
  imageUrl: string;
  visible: boolean;
  sortOrder: number;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface PortfolioData {
  profile: Profile;
  projects: Project[];
  experience: ExperienceItem[];
  skills: SkillItem[];
  education: EducationItem[];
  credentials: CredentialItem[];
}
