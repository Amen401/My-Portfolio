import { z } from 'zod';
import { isSafeAssetUrl, isSafeHttpUrl } from '../utils/urlValidation.js';

const optionalHttpUrl = z
  .string()
  .trim()
  .max(2048)
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .refine((v) => v === null || isSafeHttpUrl(v), {
    message: 'URL must start with http:// or https://',
  });

const optionalAssetUrl = z
  .string()
  .trim()
  .max(2048)
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .refine((v) => v === null || isSafeAssetUrl(v), {
    message: 'Image URL must be http(s):// or a safe relative path like /media/cover.png',
  });

const requiredHttpUrl = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .max(2048)
  .refine(isSafeHttpUrl, { message: 'URL must start with http:// or https://' });

const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable();

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .refine((v) => v === null || z.string().email().safeParse(v).success, {
    message: 'Enter a valid email address',
  });

const stringList = z
  .array(z.string().trim().min(1).max(200))
  .max(50)
  .default([]);

// Auth
export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required').max(150),
  password: z.string().min(1, 'Password is required').max(200),
});

// Profile section updates
export const profileIdentitySchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(150),
  profession: z.string().trim().min(1, 'Profession is required').max(150),
  yearsOfExperience: optionalText(20),
  address: optionalText(255),
  profilePic: optionalAssetUrl,
  cvUrl: optionalAssetUrl,
});

export const profileNarrativesSchema = z.object({
  description: z.string().trim().min(1, 'Headline description is required').max(2000),
  bio: z.string().trim().min(1, 'Supporting bio is required').max(5000),
});

export const profileConnectionsSchema = z.object({
  contactEmail: optionalEmail,
  phone: optionalText(50),
  github: optionalHttpUrl,
  linkedin: optionalHttpUrl,
  telegram: optionalHttpUrl,
  website: optionalHttpUrl,
});

export const profileCredentialsSchema = z
  .object({
    username: z.string().trim().min(1, 'Username is required').max(150),
    currentPassword: z.string().min(1, 'Current password is required').max(200),
    newPassword: z
      .string()
      .max(200)
      .optional()
      .transform((v) => (v === undefined || v === '' ? undefined : v))
      .refine((v) => v === undefined || v.length >= 8, {
        message: 'New password must be at least 8 characters',
      }),
    confirmPassword: z.string().max(200).optional(),
  })
  .refine((data) => !data.newPassword || data.newPassword === data.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  });

// Projects
export const projectStatusEnum = z.enum(['Completed', 'In Progress', 'Planned']);

export const projectWriteSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().min(1, 'Description is required').max(3000),
  status: projectStatusEnum.default('In Progress'),
  techStack: stringList,
  githubLink: optionalHttpUrl.optional().transform((v) => v ?? null),
  liveLink: optionalHttpUrl.optional().transform((v) => v ?? null),
  imageUrl: optionalAssetUrl.optional().transform((v) => v ?? null),
  problem: optionalText(5000).optional().transform((v) => v ?? null),
  solution: optionalText(5000).optional().transform((v) => v ?? null),
  features: stringList,
});

// Tech Logos
export const techLogoWriteSchema = z.object({
  name: z.string().trim().min(1, 'Technology name is required').max(100),
  logoUrl: requiredHttpUrl,
});

// Messages
export const createMessageSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(254),
  message: z.string().trim().min(1, 'Message is required').max(5000),
});

export const replyMessageSchema = z.object({
  replyText: z.string().trim().min(1, 'Reply text is required').max(5000),
});
