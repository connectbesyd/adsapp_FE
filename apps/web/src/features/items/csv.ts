import { type ImportItemsInput } from '@adsapp/shared';

type Row = ImportItemsInput['items'][number];

export const CSV_HEADER = 'name,price,offer_price,category,description,in_stock';

/**
 * Splits CSV text into rows of cells, honouring "quoted, values", doubled
 * quotes ("") and line breaks inside quotes (Excel writes a cell with a new
 * line in it that way). Rows whose cells are all empty are dropped.
 */
function splitRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let quoted = false;
  const endCell = () => {
    row.push(cur.trim());
    cur = '';
  };
  const endRow = () => {
    endCell();
    if (row.some((c) => c !== '')) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') endCell();
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else cur += ch;
  }
  endRow();
  return rows;
}

/** "Offer Price", "offer-price" and "OFFER_PRICE" all mean offer_price. */
const headerKey = (h: string) => h.toLowerCase().trim().replace(/[\s-]+/g, '_');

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
  const lines = splitRows(text.replace(/^\uFEFF/, ''));
  if (lines.length < 2) return { rows: [], error: 'The file needs a header row and at least one item.' };
  const header = lines[0]!.map(headerKey);
  const col = (name: string) => header.indexOf(name);
  if (col('name') < 0 || col('price') < 0) return { rows: [], error: `The first row must have the columns: ${CSV_HEADER}` };
  const rows = lines.slice(1).map((c): Row => {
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
