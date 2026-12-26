export type ProjectStatus = 'Completed' | 'In Progress' | 'Planned';

export interface PublicProfile {
  id: string;
  fullName: string;
  profession: string;
  description: string;
  bio: string;
  profilePic: string;
  cvUrl: string;
  contactEmail: string;
  linkedin: string;
  telegram: string;
  github: string;
  website: string;
  address: string;
  phone: string;
  yearsOfExperience: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProfile extends PublicProfile {
  username: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  status: ProjectStatus;
  githubLink: string;
  liveLink: string;
  imageUrl: string;
  problem: string;
  solution: string;
  features: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectInput {
  title: string;
  description: string;
  status: ProjectStatus;
  techStack: string[];
  githubLink: string;
  liveLink: string;
  imageUrl: string;
  problem: string;
  solution: string;
  features: string[];
}

export interface TechLogo {
  id: string;
  name: string;
  logoUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  isIgnored: boolean;
  repliedAt: string | null;
  replyText: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicStats {
  projects: number;
  completedProjects: number;
  techStack: number;
}

export interface AdminStats extends PublicStats {
  totalMessages: number;
  unreadMessages: number;
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}
