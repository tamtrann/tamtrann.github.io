// Converts the Archivo Black (900) WOFF into a three.js typeface JSON holding only the glyphs the 3D scene needs.
// Run: node scripts/make-typeface.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import opentype from 'opentype.js';

const source = 'node_modules/@fontsource/archivo/files/archivo-latin-900-normal.woff';
const target = 'src/scene/archivo-900.typeface.json';
const chars = 'TAMRNHI!';

const buffer = readFileSync(source);
const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
const round = Math.round;
const scale = 100000 / ((font.unitsPerEm || 2048) * 72);
const glyphs = {};

for (const char of chars) {
  const glyph = font.charToGlyph(char);
  const token = { ha: round(glyph.advanceWidth * scale), x_min: round(glyph.xMin * scale), x_max: round(glyph.xMax * scale), o: '' };
  for (const c of glyph.path.commands) {
    const type = c.type === 'C' ? 'b' : c.type.toLowerCase();
    token.o += `${type} `;
    if (c.x !== undefined) token.o += `${round(c.x * scale)} ${round(c.y * scale)} `;
    if (c.x1 !== undefined) token.o += `${round(c.x1 * scale)} ${round(c.y1 * scale)} `;
    if (c.x2 !== undefined) token.o += `${round(c.x2 * scale)} ${round(c.y2 * scale)} `;
  }
  glyphs[char] = token;
}

const json = {
  glyphs,
  familyName: font.getEnglishName('fullName'),
  ascender: round(font.ascender * scale),
  descender: round(font.descender * scale),
  underlinePosition: font.tables.post.underlinePosition,
  underlineThickness: font.tables.post.underlineThickness,
  boundingBox: { xMin: font.tables.head.xMin, xMax: font.tables.head.xMax, yMin: font.tables.head.yMin, yMax: font.tables.head.yMax },
  resolution: 1000,
  original_font_information: font.tables.name,
};
writeFileSync(target, JSON.stringify(json));
console.log(`${target}: ${Object.keys(glyphs).join('')} (${JSON.stringify(json).length} bytes)`);
