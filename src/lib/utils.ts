import { type ClassValue, clsx } from "clsx";
import { Publication } from "@/types/publication";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2025-09" -> "Sep 2025"
export function formatNewsDate(date: string): string {
  const [year, month] = date.split('-');
  const m = parseInt(month, 10);
  return m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${year}` : year;
}

// "Advances in Neural Information Processing Systems (NeurIPS)" -> "NeurIPS 2025"; a `venue` field overrides.
// A Findings paper says so in the same label: "EMNLP 2024 Findings".
export function shortVenue(pub: Publication): string {
  const findings = venueNotes(pub).findings ? ' Findings' : '';
  if (pub.venue) return pub.venue + findings;
  const full = pub.conference || pub.journal || '';
  const abbr = /arxiv/i.test(full) ? 'arXiv' : full.match(/\(([^)]+)\)\s*$/)?.[1];
  return `${abbr || full || 'Preprint'} ${pub.year}`.trim() + findings;
}

const HONOR = /\b(oral|spotlight|best paper(?: award)?|outstanding paper(?: award)?|award)\b/gi;

/**
 * A paper's `note` read as its parts: "Industry Track (Oral)" is a track and an honor.
 *   honors    orals, spotlights and awards, shown with a trophy
 *   track     what kind of paper it is ("Industry Track", "Short Paper"), shown in grey
 *   findings  a Findings paper; this goes into the venue label instead of a label of its own
 * A Datasets and Benchmarks track is not shown at all.
 */
export function venueNotes(pub: Publication): { honors: string[]; track?: string; findings: boolean } {
  const note = pub.note ?? '';
  const honors = note.match(HONOR) ?? [];
  const rest = note
    .replace(HONOR, '')
    .replace(/\(\s*\)/g, '')
    .replace(/^[\s,;:·-]+|[\s,;:·-]+$/g, '')
    .trim();
  const findings = /^findings$/i.test(rest);
  const hidden = findings || /datasets? (and|&) benchmarks?/i.test(rest);
  return { honors, track: rest && !hidden ? rest : undefined, findings };
}

/** What kind of venue a paper appeared in, which sets the color of its badge. */
export type VenueKind = 'conference' | 'workshop' | 'preprint';

export function venueKind(pub: Publication): VenueKind {
  const text = `${pub.venue ?? ''} ${pub.conference ?? ''} ${pub.journal ?? ''}`;
  if (/workshop/i.test(text)) return 'workshop';
  if (/arxiv|preprint/i.test(text) || !text.trim()) return 'preprint';
  return 'conference';
}
