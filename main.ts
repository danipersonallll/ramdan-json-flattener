// Flatten a JSON array of objects into one dotted-column CSV table.
//
// Reads /input/<id>.in, writes /output/<id>.out. Nested plain objects
// flatten into dotted column names; every other value is one cell
// (null is empty, arrays are compact JSON). Columns are sorted in
// JavaScript's default string order, fields are quoted only when they
// hold a comma, quote, LF or CR, and every line ends with one LF.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';

// The only file in /input is the JSON; the table mirrors its name.
const name = readdirSync('/input')[0];
const rows = JSON.parse(readFileSync('/input/' + name, 'utf8'));

const colSet = new Set();
const flat = new Array(rows.length);

function walk(obj, prefix, out) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    const key = prefix ? prefix + '.' + k : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, key, out);
    } else {
      out.set(key, v === null ? '' : Array.isArray(v) ? JSON.stringify(v) : String(v));
      colSet.add(key);
    }
  }
}

for (let i = 0; i < rows.length; i++) {
  const m = new Map();
  walk(rows[i], '', m);
  flat[i] = m;
}

const cols = [...colSet].sort();

function esc(s) {
  return s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')
    ? '"' + s.replace(/"/g, '""') + '"'
    : s;
}

const lines = [cols.map(esc).join(',')];
for (const m of flat) {
  const cells = new Array(cols.length);
  for (let i = 0; i < cols.length; i++) {
    const v = m.get(cols[i]);
    cells[i] = v === undefined ? '' : esc(v);
  }
  lines.push(cells.join(','));
}

mkdirSync('/output', { recursive: true });
writeFileSync('/output/' + name.slice(0, -2) + 'out', lines.join('\n') + '\n');
