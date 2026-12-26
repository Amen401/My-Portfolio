import type { Request, Response } from 'express';
import { query } from '../config/db.js';

export async function getPublicStats(_req: Request, res: Response): Promise<void> {
  const [projectsRes, techRes] = await Promise.all([
    query<{ total: string; completed: string }>(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE status = 'Completed')::text AS completed
       FROM projects`,
    ),
    query<{ total: string }>('SELECT COUNT(*)::text AS total FROM tech_logos'),
  ]);

  res.json({
    projects: Number(projectsRes.rows[0]?.total ?? 0),
    completedProjects: Number(projectsRes.rows[0]?.completed ?? 0),
    techStack: Number(techRes.rows[0]?.total ?? 0),
  });
}

export async function getAdminStats(_req: Request, res: Response): Promise<void> {
  const [projectsRes, techRes, messagesRes] = await Promise.all([
    query<{ total: string; completed: string }>(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE status = 'Completed')::text AS completed
       FROM projects`,
    ),
    query<{ total: string }>('SELECT COUNT(*)::text AS total FROM tech_logos'),
    query<{ total: string; unread: string }>(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE is_read = FALSE AND is_ignored = FALSE)::text AS unread
       FROM messages`,
    ),
  ]);

  res.json({
    projects: Number(projectsRes.rows[0]?.total ?? 0),
    completedProjects: Number(projectsRes.rows[0]?.completed ?? 0),
    totalMessages: Number(messagesRes.rows[0]?.total ?? 0),
    unreadMessages: Number(messagesRes.rows[0]?.unread ?? 0),
    techStack: Number(techRes.rows[0]?.total ?? 0),
  });
}
