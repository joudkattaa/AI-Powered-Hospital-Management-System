import fs from 'node:fs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

// Creates only a static synthetic fixture. No database, email, or AI calls.
const pdf = await PDFDocument.create();
pdf.setTitle('Synthetic laboratory demonstration - not a medical record');
pdf.setCreationDate(new Date('2000-01-01T00:00:00Z'));
pdf.setModificationDate(new Date('2000-01-01T00:00:00Z'));
const page = pdf.addPage([595, 842]);
const font = await pdf.embedFont(StandardFonts.Helvetica);
const lines = [
  'SYNTHETIC DEMONSTRATION ONLY',
  'This document contains invented test values.',
  'It does not describe a real person and is not medical advice.',
  '',
  'Sample reference: SYNTHETIC-001',
  'Vitamin D: 18 ng/mL (invented reference: 20-50)',
  'Hemoglobin: 14 g/dL (invented reference: 12-17)',
  'Glucose: 90 mg/dL (invented reference: 70-100)',
  '',
  'Use this fixture to test PDF analysis in the public demo.',
  'Never upload real patient records or personal identifiers.',
];
lines.forEach((line, index) => page.drawText(line, { x: 45, y: 785 - index * 28, size: index === 0 ? 18 : 11,
  font, color: index === 0 ? rgb(0.1, 0.35, 0.4) : rgb(0.1, 0.1, 0.1) }));
fs.mkdirSync('public/demo', { recursive: true });
fs.writeFileSync('public/demo/synthetic-lab.pdf', await pdf.save({ useObjectStreams: false }));
