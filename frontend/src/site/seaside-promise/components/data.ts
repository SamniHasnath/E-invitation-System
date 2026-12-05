import { interpolate, str } from '../../theme';
import type { ListItem } from '../../types';

type Values = Record<string, unknown>;

export const list = (v: unknown): ListItem[] => (Array.isArray(v) ? v.filter((x): x is ListItem => !!x && typeof x === 'object') : []);
export const images = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Bride and groom from their fields, falling back to “A & B” in the hero title or host names. */
export function coupleNames(values: Values, heroTitle?: string | null) {
  let bride = str(values.brideName) || str(values.partnerOne);
  let groom = str(values.groomName) || str(values.partnerTwo);
  if (!bride || !groom) {
    const parts = (interpolate(heroTitle, values) || str(values.hostNames) || str(values.title)).split(/\s+&\s+/);
    bride ||= parts[0] ?? '';
    groom ||= parts[1] ?? '';
  }
  return { bride, groom, both: [bride, groom].filter(Boolean).join(' & ') };
}

export const initialsOf = (bride: string, groom: string) =>
  bride && groom ? `${bride[0]}${groom[0]}`.toUpperCase() : (bride || groom || '♥').slice(0, 1).toUpperCase();
