/**
 * Escapes PostgreSQL LIKE/ILIKE wildcard characters (%, _, \) so user search
 * input is matched literally without pattern injection.
 */
export function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, (char) => `\\${char}`);
}
