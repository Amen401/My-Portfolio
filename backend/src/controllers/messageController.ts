import type { Request, Response } from 'express';
import { query } from '../config/db.js';
import { assertUuid, AppError } from '../utils/errors.js';
import { escapeLike } from '../utils/escapeLike.js';
import { mapMessage, type MessageRow } from '../utils/mappers.js';
import {
  isEmailConfigured,
  sendContactNotification,
  sendReplyEmail,
} from '../services/emailService.js';

export function getEmailStatus(_req: Request, res: Response): void {
  res.json({ configured: isEmailConfigured() });
}

export async function listMessages(req: Request, res: Response): Promise<void> {
  const searchRaw = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const { rows } = searchRaw
    ? await query<MessageRow>(
        `SELECT * FROM messages
         WHERE name ILIKE $1 ESCAPE '\\'
            OR email ILIKE $1 ESCAPE '\\'
            OR message ILIKE $1 ESCAPE '\\'
         ORDER BY created_at DESC`,
        [`%${escapeLike(searchRaw)}%`],
      )
    : await query<MessageRow>('SELECT * FROM messages ORDER BY created_at DESC');

  res.json(rows.map(mapMessage));
}

export async function createMessage(req: Request, res: Response): Promise<void> {
  const { name, email, message } = req.body as {
    name: string;
    email: string;
    message: string;
  };

  const { rows } = await query<MessageRow>(
    `INSERT INTO messages (name, email, message) VALUES ($1, $2, $3) RETURNING *`,
    [name, email, message],
  );

  // Best-effort email notification — DB write is already committed.
  const emailSent = await sendContactNotification({ name, email, message });

  res.status(201).json({
    ...mapMessage(rows[0]!),
    emailSent,
  });
}

export async function markMessageRead(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'message ID');
  const { rows } = await query<MessageRow>(
    `UPDATE messages SET is_read = TRUE WHERE id = $1 RETURNING *`,
    [id],
  );
  if (!rows[0]) {
    throw new AppError(404, 'Message not found.');
  }
  res.json(mapMessage(rows[0]));
}

export async function toggleMessageIgnore(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'message ID');
  const { rows } = await query<MessageRow>(
    `UPDATE messages SET is_ignored = NOT is_ignored WHERE id = $1 RETURNING *`,
    [id],
  );
  if (!rows[0]) {
    throw new AppError(404, 'Message not found.');
  }
  res.json(mapMessage(rows[0]));
}

export async function replyToMessage(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'message ID');
  const { replyText } = req.body as { replyText: string };

  const { rows: found } = await query<MessageRow>(
    'SELECT * FROM messages WHERE id = $1 LIMIT 1',
    [id],
  );
  const existing = found[0];
  if (!existing) {
    throw new AppError(404, 'Message not found.');
  }

  try {
    await sendReplyEmail({
      to: existing.email,
      recipientName: existing.name,
      replyText,
    });
  } catch (err) {
    throw new AppError(
      503,
      err instanceof Error ? err.message : 'Unable to send email reply right now.',
    );
  }

  const { rows } = await query<MessageRow>(
    `UPDATE messages
     SET reply_text = $1,
         replied_at = NOW(),
         is_read = TRUE
     WHERE id = $2
     RETURNING *`,
    [replyText, id],
  );

  res.json(mapMessage(rows[0]!));
}

export async function deleteMessage(req: Request, res: Response): Promise<void> {
  const id = assertUuid(req.params.id, 'message ID');
  const result = await query('DELETE FROM messages WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    throw new AppError(404, 'Message not found.');
  }
  res.status(204).send();
}
