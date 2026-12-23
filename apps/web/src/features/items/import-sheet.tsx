'use client';

import { errorMessage, isApiError } from '@adsapp/api';
import { type ImportItemsInput } from '@adsapp/shared';
import { Button, cn, Dropzone, FileStatus, Notice, Sheet } from '@adsapp/ui';
import { Download, Upload } from 'lucide-react';
import { FileText } from '@/components/solid-icons';
import { useState } from 'react';
import { plural, rupees } from '@/lib/format';
import { CSV_HEADER, parseItemsCsv } from './csv';

/** Columns of the CSV, as chips; name and price are required (21 Dec 2026 design). */
const CSV_COLUMNS = CSV_HEADER.split(',');
const REQUIRED_COLUMNS = new Set(['name', 'price']);
const MAX_ROWS = 200; // importItemsSchema's max: the server checks it too.

/**
 * Import items (S-06), 21 Dec 2026 design: icon header, drop box, the file's columns as chips,
 * sample file, then Cancel / Import items in the footer. All rows are added, or none.
 */
export function ImportSheet({
  onImport,
  onClose,
}: {
  onImport: (v: ImportItemsInput) => Promise<number>;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<ImportItemsInput['items']>([]);
  const [error, setError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Map<number, string>>(new Map());
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<number | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [wrongType, setWrongType] = useState(false);

  function reset() {
    setFileName(null);
    setWrongType(false);
    setRows([]);
    setError(null);
    setRowErrors(new Map());
  }

  async function read(file: File | undefined) {
    if (!file) return;
    reset();
    setFileName(file.name);
    // Say it plainly before reading: only CSV files work here (form kit).
    const isCsv = /\.csv$/i.test(file.name) || file.type === 'text/csv';
    if (!isCsv) {
      setWrongType(true);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('This file is over 2 MB. Split it into smaller files.');
      return;
    }
    const parsed = parseItemsCsv(await file.text());
    setRows(parsed.rows);
    setError(
      parsed.error ??
        (parsed.rows.length > MAX_ROWS
          ? `Up to ${MAX_ROWS} items per file. Split it into smaller files.`
          : null),
    );
  }

  async function send() {
    setBusy(true);
    setError(null);
    try {
      setAdded(await onImport({ items: rows }));
    } catch (e) {
      if (isApiError(e, 'VALIDATION_FAILED')) {
        const map = new Map<number, string>();
        const other: string[] = [];
        for (const i of e.issues) {
          const m = /^items\.(\d+)\.?(.*)$/.exec(i.path);
          // A row can have several problems: keep them all.
          if (m)
            map.set(
              Number(m[1]),
              [map.get(Number(m[1])), `${m[2] || 'row'}: ${i.message}`].filter(Boolean).join(' · '),
            );
          else other.push(i.message);
        }
        setRowErrors(map);
        // Issues not tied to a row (e.g. too many rows) are shown as they are.
        setError(
          map.size > 0
            ? `${map.size} row${map.size === 1 ? ' has' : 's have'} problems. Nothing was added — fix them and import again.`
            : other.join(' · ') || errorMessage(e),
        );
      } else setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const footer =
    added !== null ? (
      <Button size="lg" className="flex-1" onClick={onClose}>
        Done
      </Button>
    ) : (
      <>
        <Button size="lg" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="lg"
          className="flex-1 sm:flex-[1.6]"
          leftIcon={<Upload className="size-4" />}
          disabled={rows.length === 0 || rows.length > MAX_ROWS || !!error}
          loading={busy}
          onClick={() => void send()}
        >
          Import {rows.length ? plural(rows.length, 'item') : 'items'}
        </Button>
      </>
    );

  return (
    <Sheet
      open
      onClose={onClose}
      dismissible={!busy}
      icon={<FileText />}
      title="Import items"
      description="Add many items at once from a CSV file"
      footer={footer}
    >
      {added !== null ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <p className="text-lg font-bold">{plural(added, 'item')} added</p>
          <p className="text-muted text-sm">They are in your items list now.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {!fileName ? (
            <Dropzone
              accept=".csv,text/csv"
              onFile={(f) => void read(f)}
              title={
                <>
                  <span className="sm:hidden">Upload your CSV file</span>
                  <span className="hidden sm:inline">Drag your CSV file here</span>
                </>
              }
              note={
                <>
                  <span className="sm:hidden">Up to {MAX_ROWS} items · 2 MB</span>
                  <span className="hidden sm:inline">
                    or choose it from your computer · up to {MAX_ROWS} items · 2 MB
                  </span>
                </>
              }
            />
          ) : wrongType ? (
            <FileStatus
              name={fileName}
              state="error"
              detail="Only CSV files work here"
              action={
                <Button variant="link" size="sm" onClick={reset}>
                  Try again
                </Button>
              }
            />
          ) : (
            <FileStatus
              name={fileName}
              state={error || rowErrors.size > 0 ? 'error' : 'done'}
              detail={error ? 'This file needs fixing' : `${plural(rows.length, 'item')} ready`}
              action={
                <Button variant="link" size="sm" disabled={busy} onClick={reset}>
                  Change
                </Button>
              }
            />
          )}
          {error && <Notice tone="danger">{error}</Notice>}
          {rows.length > 0 && (
            <div className="rounded-card border-line max-h-72 overflow-auto border">
              <table className="w-full text-sm">
                <thead className="bg-subtle sticky top-0 text-left">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Price</th>
                    <th className="px-3 py-2">Offer</th>
                    <th className="px-3 py-2">Problem</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, n) => (
                    <tr
                      key={n}
                      className={rowErrors.has(n) ? 'bg-danger-soft' : 'border-line border-t'}
                    >
                      <td className="text-muted px-3 py-1.5">{n + 1}</td>
                      <td className="px-3 py-1.5">{r.name}</td>
                      <td className="px-3 py-1.5">
                        {Number.isFinite(r.price) ? rupees(r.price) : '?'}
                      </td>
                      <td className="px-3 py-1.5">
                        {r.offerPrice != null && Number.isFinite(r.offerPrice)
                          ? rupees(r.offerPrice)
                          : '—'}
                      </td>
                      <td className="text-danger px-3 py-1.5">{rowErrors.get(n) ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <section className="flex flex-col gap-2.5">
            <h3 className="text-base font-bold">Columns in your file</h3>
            <ul className="flex flex-wrap gap-2">
              {CSV_COLUMNS.map((c) => (
                <li
                  key={c}
                  className={cn(
                    'rounded-[8px] px-2.5 py-1 font-mono text-sm font-semibold',
                    REQUIRED_COLUMNS.has(c)
                      ? 'bg-primary-soft text-primary-ink'
                      : 'bg-canvas text-ink',
                  )}
                >
                  {c}
                  {REQUIRED_COLUMNS.has(c) && (
                    <>
                      <span aria-hidden className="text-danger ml-1">
                        *
                      </span>
                      <span className="sr-only"> (required)</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <p className="text-muted text-sm">
              <span aria-hidden className="text-danger">
                *
              </span>{' '}
              required · one item per row · prices in rupees · in_stock is yes or no
            </p>
          </section>
          <a
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(`${CSV_HEADER}\nCotton kurti,699,499,Kurtis,Size S to XL,yes\n`)}`}
            download="adsapp-items.csv"
            className="text-primary-ink inline-flex items-center gap-2 self-start text-base font-semibold hover:underline"
          >
            <Download className="size-5" aria-hidden /> Download a sample file
          </a>
        </div>
      )}
    </Sheet>
  );
}
