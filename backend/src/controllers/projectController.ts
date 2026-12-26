import type { Request, Response } from 'express';
import { query } from '../config/db.js';
import { assertUuid, AppError } from '../utils/errors.js';
import { escapeLike } from '../utils/escapeLike.js';
import { mapProject, type ProjectRow } from '../utils/mappers.js';

const ALLOWED_STATUSES = new Set(['Completed', 'In Progress', 'Planned']);

export async function listProjects(req: Request, res: Response): Promise<void> {
  const searchRaw = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const statusRaw = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (statusRaw && statusRaw !== 'All') {
    if (!ALLOWED_STATUSES.has(statusRaw)) {
      throw new AppError(400, 'Invalid status filter.');
    }
    values.push(statusRaw);
    conditions.push(`status = $${values.length}`);
  }

  if (searchRaw) {
    values.push(`%${escapeLike(searchRaw)}%`);
    const idx = values.length;
    conditions.push(
      `(title ILIKE $${idx} ESCAPE '\\' OR description ILIKE $${idx} ESCAPE '\\' OR array_to_string(tech_stack, ' ') ILIKE $${idx} ESCAPE '\\')`,
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query<ProjectRow>(
    `SELECT * FROM projects ${whereClause} ORDER BY created_at DESC`,
    values,
  );

  res.json(rows.map(mapProject));
}

export async function getProjectById(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'project ID');
  const { rows } = await query<ProjectRow>('SELECT * FROM projects WHERE id = $1 LIMIT 1', [id]);
  if (!rows[0]) {
    throw new AppError(404, 'Project not found.');
  }
  res.json(mapProject(rows[0]));
}

export async function createProject(req: Request, res: Response): Promise<void> {
  const {
    title,
    description,
    status,
    techStack,
    githubLink,
    liveLink,
    imageUrl,
    problem,
    solution,
    features,
  } = req.body;

  const { rows } = await query<ProjectRow>(
    `INSERT INTO projects
       (title, description, status, tech_stack, github_link, live_link, image_url, problem, solution, features)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [title, description, status, techStack, githubLink, liveLink, imageUrl, problem, solution, features],
  );

  res.status(201).json(mapProject(rows[0]!));
}

export async function updateProject(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'project ID');
  const {
    title,
    description,
    status,
    techStack,
    githubLink,
    liveLink,
    imageUrl,
    problem,
    solution,
    features,
  } = req.body;

  const { rows } = await query<ProjectRow>(
    `UPDATE projects
     SET title = $1,
         description = $2,
         status = $3,
         tech_stack = $4,
         github_link = $5,
         live_link = $6,
         image_url = $7,
         problem = $8,
         solution = $9,
         features = $10
     WHERE id = $11
     RETURNING *`,
    [title, description, status, techStack, githubLink, liveLink, imageUrl, problem, solution, features, id],
  );

  if (!rows[0]) {
    throw new AppError(404, 'Project not found.');
  }
  res.json(mapProject(rows[0]));
}

export async function deleteProject(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'project ID');
  const result = await query('DELETE FROM projects WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'Project not found.');
  }
  res.status(204).send();
}
