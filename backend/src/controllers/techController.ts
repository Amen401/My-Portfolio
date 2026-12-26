import type { Request, Response } from 'express';
import { query } from '../config/db.js';
import { assertUuid, AppError } from '../utils/errors.js';
import { escapeLike } from '../utils/escapeLike.js';
import { mapTechLogo, type TechLogoRow } from '../utils/mappers.js';

export async function listTechLogos(req: Request, res: Response): Promise<void> {
  const searchRaw = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const { rows } = searchRaw
    ? await query<TechLogoRow>(
        `SELECT * FROM tech_logos WHERE name ILIKE $1 ESCAPE '\\' ORDER BY name ASC`,
        [`%${escapeLike(searchRaw)}%`],
      )
    : await query<TechLogoRow>('SELECT * FROM tech_logos ORDER BY name ASC');

  res.json(rows.map(mapTechLogo));
}

export async function createTechLogo(req: Request, res: Response): Promise<void> {
  const { name, logoUrl } = req.body;
  const { rows } = await query<TechLogoRow>(
    `INSERT INTO tech_logos (name, logo_url) VALUES ($1, $2) RETURNING *`,
    [name, logoUrl],
  );
  res.status(201).json(mapTechLogo(rows[0]!));
}

export async function updateTechLogo(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'tech logo ID');
  const { name, logoUrl } = req.body;
  const { rows } = await query<TechLogoRow>(
    `UPDATE tech_logos SET name = $1, logo_url = $2 WHERE id = $3 RETURNING *`,
    [name, logoUrl, id],
  );
  if (!rows[0]) {
    throw new AppError(404, 'Technology entry not found.');
  }
  res.json(mapTechLogo(rows[0]));
}

export async function deleteTechLogo(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'tech logo ID');
  const result = await query('DELETE FROM tech_logos WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'Technology entry not found.');
  }
  res.status(204).send();
}
