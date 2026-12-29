// Reads a spreadsheet or text file into plain text, on the phone. Nothing is uploaded to open it.
const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
async function unzip(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf), out = {}; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('not a zip'); let at = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n && i < 400; i++) { const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), nl = v.getUint16(at + 28, true), xl = v.getUint16(at + 30, true), cl = v.getUint16(at + 32, true), lo = v.getUint32(at + 42, true); const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nl)); at += 46 + nl + xl + cl;
    if (!/^xl\/(sharedStrings|workbook|worksheets\/sheet\d+)\.xml$/.test(name)) continue; const from = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true); const raw = b.subarray(from, from + size); out[name] = how ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(raw); }
  return out;
}
const asDate = (n) => { const d = new Date(Date.UTC(1899, 11, 30) + n * 864e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}`; };
export async function fileText(file) {
  if (file.size > 8e6) throw new Error('big'); if (!/\.xlsx$/i.test(file.name)) { if (/\.(xls|pdf|docx?|pages|numbers|png|jpe?g|heic)$/i.test(file.name)) throw new Error('kind'); const t = await file.text(); if (t.includes('\u0000')) throw new Error('kind'); return /\.csv$/i.test(file.name) ? t.replace(/"((?:[^"]|"")*)"/g, (m, q) => q.replace(/""/g, '"').replace(/[\r\n]+/g, ' ').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/,/g, ';')).replace(/,/g, '\t') : t; }
  const z = await unzip(await file.arrayBuffer()); const strings = z['xl/sharedStrings.xml'] ? [...xml(z['xl/sharedStrings.xml']).getElementsByTagName('si')].map((s) => [...s.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
  return Object.keys(z).filter((k) => /sheet\d+\.xml$/.test(k)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((k) => [...xml(z[k]).getElementsByTagName('row')].map((r) => [...r.getElementsByTagName('c')].map((c) => { const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent ?? ''; if (t === 's') return strings[+v] || ''; if (t === 'inlineStr') return c.textContent; if (t !== 'str' && /^\d{5}(\.0+)?$/.test(v) && +v > 45000 && +v < 48500) return asDate(+v); return v; }).map((x) => x.replace(/[\t\n]+/g, ' ')).join('\t')).join('\n')).join('\n\n');
}
