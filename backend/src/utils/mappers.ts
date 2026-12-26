/**
 * Database row interfaces (snake_case) and public/admin API DTO mappers (camelCase).
 * Centralizing mappers ensures password_hash and private username never leak publicly.
 */

export interface ProfileRow {
  id: string;
  full_name: string;
  profession: string;
  description: string;
  bio: string;
  profile_pic: string | null;
  cv_url: string | null;
  contact_email: string | null;
  linkedin: string | null;
  telegram: string | null;
  github: string | null;
  website: string | null;
  address: string | null;
  phone: string | null;
  years_of_experience: string | null;
  username: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export interface ProjectRow {
  id: string;
  title: string;
  description: string;
  tech_stack: string[];
  status: 'Completed' | 'In Progress' | 'Planned';
  github_link: string | null;
  live_link: string | null;
  image_url: string | null;
  problem: string | null;
  solution: string | null;
  features: string[];
  created_at: Date;
  updated_at: Date;
}

export interface TechLogoRow {
  id: string;
  name: string;
  logo_url: string;
  created_at: Date;
  updated_at: Date;
}

export interface MessageRow {
  id: string;
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  is_ignored: boolean;
  replied_at: Date | null;
  reply_text: string | null;
  created_at: Date;
  updated_at: Date;
}

export function mapPublicProfile(row: Omit<ProfileRow, 'username' | 'password_hash'>) {
  return {
    id: row.id,
    fullName: row.full_name,
    profession: row.profession,
    description: row.description,
    bio: row.bio,
    profilePic: row.profile_pic ?? '',
    cvUrl: row.cv_url ?? '',
    contactEmail: row.contact_email ?? '',
    linkedin: row.linkedin ?? '',
    telegram: row.telegram ?? '',
    github: row.github ?? '',
    website: row.website ?? '',
    address: row.address ?? '',
    phone: row.phone ?? '',
    yearsOfExperience: row.years_of_experience ?? '',
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export function mapAdminProfile(row: Omit<ProfileRow, 'password_hash'>) {
  return {
    ...mapPublicProfile(row),
    username: row.username,
  };
}

export function mapProject(row: ProjectRow) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    techStack: row.tech_stack ?? [],
    status: row.status,
    githubLink: row.github_link ?? '',
    liveLink: row.live_link ?? '',
    imageUrl: row.image_url ?? '',
    problem: row.problem ?? '',
    solution: row.solution ?? '',
    features: row.features ?? [],
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export function mapTechLogo(row: TechLogoRow) {
  return {
    id: row.id,
    name: row.name,
    logoUrl: row.logo_url,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export function mapMessage(row: MessageRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    message: row.message,
    isRead: row.is_read,
    isIgnored: row.is_ignored,
    repliedAt: row.replied_at ? row.replied_at.toISOString() : null,
    replyText: row.reply_text ?? '',
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
