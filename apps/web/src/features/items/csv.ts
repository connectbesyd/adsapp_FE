import { type ImportItemsInput } from '@adsapp/shared';

type Row = ImportItemsInput['items'][number];

export const CSV_HEADER = 'name,price,offer_price,category,description,in_stock';

/** Splits one CSV line, honouring "quoted, values". */
function splitLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const rupeesToPaise = (s: string | undefined) => {
  if (!s) return undefined;
  const n = Number(s.replace(/[₹,\s]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
};

/**
 * Turns the owner's CSV into import rows (S-06). Only shape is handled
 * here; the rules (price > offer price, lengths, max 200 rows) are the
 * server's, which answers per-row issues as `items.<n>.<field>`.
 */
export function parseItemsCsv(text: string): { rows: Row[]; error: string | null } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) return { rows: [], error: 'The file needs a header row and at least one item.' };
  const header = splitLine(lines[0]!.toLowerCase());
  const col = (name: string) => header.indexOf(name);
  if (col('name') < 0 || col('price') < 0) return { rows: [], error: `The first row must have the columns: ${CSV_HEADER}` };
  const rows = lines.slice(1).map((line): Row => {
    const c = splitLine(line);
    const get = (name: string) => (col(name) >= 0 ? c[col(name)] : undefined) || undefined;
    const stock = get('in_stock')?.toLowerCase();
    return {
      name: get('name') ?? '',
      price: rupeesToPaise(get('price')) ?? NaN,
      offerPrice: rupeesToPaise(get('offer_price')) ?? null,
      category: get('category') ?? null,
      description: get('description') ?? null,
      inStock: stock ? !['no', 'false', '0', 'n'].includes(stock) : true,
    };
  });
  return { rows, error: null };
}
