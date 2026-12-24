#!/usr/bin/env node
// Runs after packages/shared is built (its `build` script). Splits each built ES module in two:
//
//   dist/esm/media.values.js   constants and helpers that don't need zod
//   dist/esm/media.schemas.js  zod schemas, and whatever uses them
//   dist/esm/media.js          re-exports both, so nothing that imports it changes
//
// Why: a page that needs one helper (`imageSrcSet`) got the whole module, with its schemas and zod
// itself: ~70 KB (gzip) and ~0.5 s of start-up work on a phone, on every customer page (speed
// review 23 Dec 2026). Now only screens with forms load them. Types and the source are untouched.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const shared = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../packages/shared');
const ts = createRequire(path.join(shared, 'package.json'))('typescript');
const dir = path.join(shared, 'dist/esm');

/** Every identifier used inside a node (property names too: too many is safe, too few is not). */
function names(node, into = new Set()) {
  if (ts.isIdentifier(node)) into.add(node.text);
  ts.forEachChild(node, (c) => void names(c, into));
  return into;
}

/** A module's imports and top-level declarations; null when it has anything else (left whole). */
function read(file) {
  const text = readFileSync(path.join(dir, file), 'utf8');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const imports = [];
  const decls = [];
  for (const s of source.statements) {
    if (ts.isImportDeclaration(s)) {
      const bound = s.importClause?.namedBindings;
      if (!bound || !ts.isNamedImports(bound) || s.importClause.name) return null;
      for (const e of bound.elements)
        imports.push({ from: s.moduleSpecifier.text, name: e.name.text, spec: e.getText(source) });
    } else if (
      ts.isVariableStatement(s) ||
      ts.isFunctionDeclaration(s) ||
      ts.isClassDeclaration(s)
    ) {
      const own = ts.isVariableStatement(s)
        ? s.declarationList.declarations.map((d) => (ts.isIdentifier(d.name) ? d.name.text : null))
        : [s.name?.text ?? null];
      if (own.includes(null)) return null;
      const exported = !!ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      decls.push({ own, exported, text: text.slice(s.getFullStart(), s.end), uses: names(s) });
    } else return null;
  }
  return { imports, decls };
}

const files = readdirSync(dir).filter((f) => /^[\w-]+\.js$/.test(f) && f !== 'index.js');
const modules = new Map(files.map((f) => [f, read(f)]).filter(([, m]) => m));

// A name needs zod when it uses zod, or another name (here or imported) that does.
const tainted = new Set();
const key = (file, name) => `${file}:${name}`;
const importTainted = (i) =>
  i.from === 'zod' ||
  (i.from.startsWith('./') &&
    (!modules.has(i.from.slice(2)) || tainted.has(key(i.from.slice(2), i.spec.split(' as ')[0]))));
for (let changed = true; changed;) {
  changed = false;
  for (const [file, m] of modules) {
    const bad = new Set(m.imports.filter(importTainted).map((i) => i.name));
    for (const d of m.decls) for (const n of d.own) if (tainted.has(key(file, n))) bad.add(n);
    for (const d of m.decls) {
      if (d.own.some((n) => tainted.has(key(file, n))) || ![...d.uses].some((n) => bad.has(n)))
        continue;
      d.own.forEach((n) => tainted.add(key(file, n)));
      changed = true;
    }
  }
}

let split = 0;
for (const [file, m] of modules) {
  const base = file.slice(0, -3);
  const isSchema = (d) => d.own.some((n) => tainted.has(key(file, n)));
  const schemas = m.decls.filter(isSchema);
  const values = m.decls.filter((d) => !isSchema(d));
  if (!schemas.length || !values.length) continue;
  const head = (part) => {
    const used = new Set(part.flatMap((d) => [...d.uses]));
    const by = Map.groupBy(
      m.imports.filter((i) => used.has(i.name)),
      (i) => i.from,
    );
    return [...by].map(
      ([from, list]) => `import { ${list.map((i) => i.spec).join(', ')} } from '${from}';`,
    );
  };
  // The schemas half may need private helpers of the values half, so that one exports everything.
  const used = new Set(schemas.flatMap((d) => [...d.uses]));
  const priv = values
    .filter((d) => !d.exported)
    .flatMap((d) => d.own)
    .filter((n) => used.has(n));
  const need = values.flatMap((d) => d.own).filter((n) => used.has(n));
  const shown = (part) => part.filter((d) => d.exported).flatMap((d) => d.own);
  const reexport = (part, from) =>
    shown(part).length ? [`export { ${shown(part).join(', ')} } from './${base}.${from}.js';`] : [];
  const write = (name, lines) => writeFileSync(path.join(dir, name), `${lines.join('\n')}\n`);
  write(`${base}.values.js`, [
    ...head(values),
    ...values.map((d) => d.text.trim()),
    ...(priv.length ? [`export { ${priv.join(', ')} };`] : []),
  ]);
  write(`${base}.schemas.js`, [
    ...head(schemas),
    ...(need.length ? [`import { ${need.join(', ')} } from './${base}.values.js';`] : []),
    ...schemas.map((d) => d.text.trim()),
  ]);
  write(file, [...reexport(values, 'values'), ...reexport(schemas, 'schemas')]);
  split += 1;
}
console.log(`shared: ${split} of ${files.length} modules split into values and schemas`);
