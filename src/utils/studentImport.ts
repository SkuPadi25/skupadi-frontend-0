// ── Bulk-student import helpers ─────────────────────────────────────────────

// Minimal CSV parser (handles quoted fields, commas, CRLF).
export function parseCSV(text) {
  const rows: any[] = [];
  let row: any[] = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (inQ) {
      if (c === '"' && n === '"') { field += '"'; i++; }
      else if (c === '"') inQ = false;
      else field += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (c === '\r') { /* skip */ }
      else field += c;
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

export function toCSV(rows) {
  return rows.map(r => r.map(cell => {
    const s = String(cell ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
}

// The canonical import columns. Subclass only matters in class-subclass model.
export const IMPORT_FIELDS = [
  { key: 'firstName',      label: 'First name',       required: true },
  { key: 'lastName',       label: 'Last name',        required: true },
  { key: 'cls',            label: 'Class',            required: true },
  { key: 'subclass',       label: 'Subclass',         required: false, modelOnly: 'class-subclass' },
  { key: 'guardian',       label: 'Parent/Guardian name', required: true },
  { key: 'relationship',   label: 'Relationship',     required: false },
  { key: 'phone',          label: 'Parent/Guardian phone', required: true },
  { key: 'email',          label: 'Parent/Guardian email', required: false },
  { key: 'address',        label: 'Home address',     required: false },
  { key: 'boarding',       label: 'Boarding (yes/no)',required: false },
  { key: 'openingBalance', label: 'Opening balance',  required: false },
  { key: 'amountPaid',     label: 'Amount already paid', required: false },
];

// Build a CSV template that respects the active academic setup: header row +
// 2 example rows using the school's real class (and subclass) names.
export function buildTemplate({ structureModel, classList, groups, tiers }) {
  const hasSub = structureModel === 'class-subclass';
  const fields = IMPORT_FIELDS.filter(f => !f.modelOnly || f.modelOnly === structureModel);
  const header = fields.map(f => f.label);

  const firstClass = classList[0] || 'JSS 1';
  const secondClass = classList[1] || firstClass;
  // find a subclass under the first class, if any
  let exampleSub = 'A';
  if (hasSub && groups) {
    for (const g of groups) {
      const c = g.classes.find(c => c.name === firstClass);
      if (c && c.subclasses[0]) { exampleSub = c.subclasses[0].name; break; }
    }
  }

  const example1 = { firstName: 'Adaeze', lastName: 'Okonkwo', cls: firstClass, subclass: exampleSub, guardian: 'Mr. Chuka Okonkwo', relationship: 'Father', phone: '08031112222', email: 'chuka@example.com', address: '14 Admiralty Way, Lekki, Lagos', boarding: 'no', openingBalance: '0', amountPaid: '0' };
  const example2 = { firstName: 'Emeka', lastName: 'Okonkwo', cls: secondClass, subclass: exampleSub, guardian: 'Mr. Chuka Okonkwo', relationship: 'Father', phone: '08031112222', email: 'chuka@example.com', address: '14 Admiralty Way, Lekki, Lagos', boarding: 'yes', openingBalance: '50000', amountPaid: '0' };

  const rows = [header, fields.map(f => example1[f.key] ?? ''), fields.map(f => example2[f.key] ?? '')];
  return toCSV(rows);
}

// Normalise a phone to a comparable key (strip +234 / leading 0 / spaces).
export function normalisePhone(p) {
  let s = String(p || '').replace(/[^\d]/g, '');
  if (s.startsWith('234')) s = '0' + s.slice(3);
  if (s.length === 10 && !s.startsWith('0')) s = '0' + s;
  return s;
}

// Fuzzy-match a raw class string to one of the configured class names.
export function matchClass(raw, classList) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = norm(raw);
  if (!target) return null;
  // exact normalised match
  for (const c of classList) if (norm(c) === target) return c;
  // contains / startsWith
  for (const c of classList) if (norm(c).includes(target) || target.includes(norm(c))) return c;
  return null;
}

const truthy = (v) => /^(y|yes|true|1|boarding)$/i.test(String(v || '').trim());

/**
 * Validate parsed rows against the active config + existing students.
 * mapping: { fieldKey: columnIndex }  classMap: { rawClassValue: realClassName }
 * Returns rows with { data, status: 'valid'|'warning'|'error', issues: [] }.
 */
export function validateRows({ dataRows, mapping, classMap, structureModel, existingStudents, existingPhones }) {
  const hasSub = structureModel === 'class-subclass';
  const seenKeys = new Set();           // within-file dup detection
  const existingKeys = new Set(existingStudents.map(s => (s.name + '|' + normalisePhone(s.phone)).toLowerCase()));
  const familyPhones = new Set(existingStudents.map(s => normalisePhone(s.phone)));

  return dataRows.map((cells, i) => {
    const get = (k) => (mapping[k] != null ? (cells[mapping[k]] || '').trim() : '');
    const firstName = get('firstName'), lastName = get('lastName');
    const rawClass = get('cls'), guardian = get('guardian'), phone = get('phone');
    const cls = classMap[rawClass] || null;
    const name = `${firstName} ${lastName}`.trim();
    const phoneKey = normalisePhone(phone);
    const dupKey = (name + '|' + phoneKey).toLowerCase();

    const issues: any[] = [];
    let status = 'valid';

    if (!firstName || !lastName) { issues.push('Missing name'); status = 'error'; }
    if (!rawClass) { issues.push('Missing class'); status = 'error'; }
    else if (!cls) { issues.push(`Class "${rawClass}" isn’t mapped to a configured class`); status = 'error'; }
    if (!guardian) { issues.push('Missing guardian'); status = 'error'; }
    if (!phoneKey || phoneKey.length < 10) { issues.push('Invalid phone'); status = 'error'; }

    if (hasSub && !get('subclass')) { issues.push('No subclass given (required in Class+Subclass model)'); if (status !== 'error') status = 'warning'; }

    // duplicates
    if (existingKeys.has(dupKey)) { issues.push('Already exists — will be skipped'); status = 'error'; }
    if (seenKeys.has(dupKey)) { issues.push('Duplicate row in file'); status = 'error'; }
    seenKeys.add(dupKey);

    // family link (informational)
    const familyKnown = familyPhones.has(phoneKey) || [...seenKeys].some((k: any) => k.endsWith('|' + phoneKey));

    const ob = Number(get('openingBalance')) || 0;
    const ap = Number(get('amountPaid')) || 0;

    return {
      n: i + 1,
      status,
      issues,
      familyKnown,
      data: {
        name, cls, guardian, phone,
        relationship: get('relationship') || 'Guardian',
        email: get('email') || null,
        address: get('address') || null,
        boarding: truthy(get('boarding')),
        subclass: get('subclass') || null,
        openingBalance: ob,
        amountPaid: ap,
      },
      raw: { firstName, lastName, rawClass, phoneKey },
    };
  });
}
