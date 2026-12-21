/* OOXML low-level helpers — zero dependency.
   - Đọc/ghi ZIP (.pptx/.zip) thuần Node (zlib inflateRawSync/deflateRawSync + CRC32).
   - Parser XML well-formed tối giản, đủ dùng cho các part OOXML (không DOCTYPE/entity ngoài).
   Mục đích: kiểm tra và hậu xử lý animation PPTX mà không cần Python hay gói npm bổ sung. */
import { deflateRawSync, inflateRawSync } from 'node:zlib';

/* ========================================================================== */
/* CRC32 + ZIP                                                                */
/* ========================================================================== */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export class ZipError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ZipError';
  }
}

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_EOCD = 0x06054b50;

function findEocd(buf) {
  if (!Buffer.isBuffer(buf)) throw new ZipError('Đầu vào không phải Buffer');
  if (buf.length < 22) throw new ZipError('Tệp quá nhỏ để là ZIP hợp lệ');
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i -= 1) {
    if (buf.readUInt32LE(i) === SIG_EOCD) {
      const commentLen = buf.readUInt16LE(i + 20);
      if (i + 22 + commentLen <= buf.length) return i;
    }
  }
  throw new ZipError('Không tìm thấy End Of Central Directory (không phải ZIP hoặc tệp bị cắt)');
}

/**
 * Đọc toàn bộ ZIP, giải nén và kiểm CRC từng entry.
 * @returns {{entries: Array<object>, byName: Map<string, object>, comment: string}}
 */
export function readZip(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const eocd = findEocd(buf);
  const diskNo = buf.readUInt16LE(eocd + 4);
  const cdDisk = buf.readUInt16LE(eocd + 6);
  const diskEntries = buf.readUInt16LE(eocd + 8);
  const totalEntries = buf.readUInt16LE(eocd + 10);
  const cdSize = buf.readUInt32LE(eocd + 12);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const commentLen = buf.readUInt16LE(eocd + 20);
  if (diskNo !== 0 || cdDisk !== 0 || diskEntries !== totalEntries) {
    throw new ZipError('ZIP nhiều đĩa (multi-disk) không được hỗ trợ');
  }
  if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new ZipError('ZIP64 không được hỗ trợ (PPTX thông thường không dùng ZIP64)');
  }
  if (cdOffset + cdSize > buf.length) throw new ZipError('Central directory vượt quá kích thước tệp');

  const entries = [];
  const byName = new Map();
  let p = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== SIG_CENTRAL) {
      throw new ZipError(`Central directory hỏng tại entry #${i}`);
    }
    const versionMadeBy = buf.readUInt16LE(p + 4);
    const versionNeeded = buf.readUInt16LE(p + 6);
    const flags = buf.readUInt16LE(p + 8);
    const method = buf.readUInt16LE(p + 10);
    const dosTime = buf.readUInt16LE(p + 12);
    const dosDate = buf.readUInt16LE(p + 14);
    const crc = buf.readUInt32LE(p + 16);
    const compSize = buf.readUInt32LE(p + 20);
    const uncompSize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const diskStart = buf.readUInt16LE(p + 34);
    const internalAttrs = buf.readUInt16LE(p + 36);
    const extAttrs = buf.readUInt32LE(p + 38);
    const localOffset = buf.readUInt32LE(p + 42);
    const nameBytes = buf.subarray(p + 46, p + 46 + nameLen);
    const name = nameBytes.toString('utf8');
    p += 46 + nameLen + extraLen + commentLength;

    if (flags & 0x0001) throw new ZipError(`Entry "${name}" được mã hoá — không hỗ trợ`);
    if (diskStart !== 0) throw new ZipError(`Entry "${name}" nằm trên đĩa khác`);
    if (method !== 0 && method !== 8) throw new ZipError(`Entry "${name}" dùng phương thức nén ${method} không hỗ trợ`);
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== SIG_LOCAL) {
      throw new ZipError(`Local header hỏng cho entry "${name}"`);
    }
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > buf.length) throw new ZipError(`Dữ liệu entry "${name}" vượt quá cuối tệp`);
    const raw = buf.subarray(dataStart, dataStart + compSize);

    let data;
    try {
      data = method === 0 ? Buffer.from(raw) : inflateRawSync(raw);
    } catch (e) {
      throw new ZipError(`Không giải nén được "${name}": ${e.message}`);
    }
    if (data.length !== uncompSize) {
      throw new ZipError(`Entry "${name}": kích thước giải nén ${data.length} ≠ ${uncompSize} khai báo`);
    }
    const actualCrc = crc32(data);
    if (actualCrc !== crc) {
      throw new ZipError(`Entry "${name}": CRC sai (tính ${actualCrc.toString(16)}, khai ${crc.toString(16)})`);
    }

    const entry = {
      name, versionMadeBy, versionNeeded, flags, method, dosTime, dosDate,
      crc, compSize, uncompSize, internalAttrs, extAttrs,
      data, raw: Buffer.from(raw), changed: false
    };
    entries.push(entry);
    if (byName.has(name)) throw new ZipError(`Entry trùng tên trong ZIP: "${name}"`);
    if (name.startsWith('/') || name.startsWith('\\') || /^[A-Za-z]:/.test(name)) {
      throw new ZipError(`Entry có đường dẫn tuyệt đối: "${name}"`);
    }
    if (name.split(/[\\/]/).some((seg) => seg === '..')) {
      throw new ZipError(`Entry chứa path traversal "..": "${name}"`);
    }
    byName.set(name, entry);
  }
  if (p > buf.length) throw new ZipError('Central directory vượt quá kích thước tệp');
  const comment = buf.subarray(eocd + 22, eocd + 22 + commentLen).toString('utf8');
  return { entries, byName, comment };
}

/** Đánh dấu entry đã đổi nội dung (sẽ nén lại khi ghi). */
export function setEntryData(entry, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  entry.data = buf;
  entry.changed = true;
  entry.raw = null;
  entry.stored = null;
  return entry;
}

/** Đổi tên entry (giữ nội dung). */
export function renameEntry(entry, newName) {
  entry.name = newName;
  return entry;
}

/**
 * Ghi ZIP từ danh sách entry (entry lấy từ readZip hoặc {name, data}).
 * Entry không đổi được giữ nguyên byte nén gốc; entry đổi/mới được nén deflate.
 */
export function writeZip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const entry of entries) {
    const name = entry.name;
    if (typeof name !== 'string' || !name) throw new ZipError('Entry thiếu tên');
    const nameBuf = Buffer.from(name, 'utf8');
    const nonAscii = /[^\x00-\x7f]/.test(name);
    let data = entry.data;
    let method;
    let compressed;
    let crc;
    let uncompSize;
    let dosTime = entry.dosTime ?? 0;
    let dosDate = entry.dosDate ?? 0x21; // 1980-01-01 nếu entry mới không có metadata
    const flags = ((entry.flags || 0) & ~0x0008) | (nonAscii ? 0x0800 : 0);

    if (entry.changed !== true && entry.raw && typeof entry.method === 'number') {
      method = entry.method;
      compressed = entry.raw;
      crc = entry.crc;
      uncompSize = entry.uncompSize;
    } else {
      if (!Buffer.isBuffer(data)) data = Buffer.from(data ?? '');
      method = data.length === 0 ? 0 : 8;
      compressed = method === 0 ? data : deflateRawSync(data, { level: 6 });
      crc = crc32(data);
      uncompSize = data.length;
      if (method === 0) compressed = data;
    }
    const compSize = compressed.length;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(SIG_LOCAL, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(dosTime & 0xffff, 10);
    local.writeUInt16LE(dosDate & 0xffff, 12);
    local.writeUInt32LE(crc >>> 0, 14);
    local.writeUInt32LE(compSize >>> 0, 18);
    local.writeUInt32LE(uncompSize >>> 0, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, compressed);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(SIG_CENTRAL, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(flags, 8);
    cen.writeUInt16LE(method, 10);
    cen.writeUInt16LE(dosTime & 0xffff, 12);
    cen.writeUInt16LE(dosDate & 0xffff, 14);
    cen.writeUInt32LE(crc >>> 0, 16);
    cen.writeUInt32LE(compSize >>> 0, 20);
    cen.writeUInt32LE(uncompSize >>> 0, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt16LE(0, 30);
    cen.writeUInt16LE(0, 32);
    cen.writeUInt16LE(0, 34);
    cen.writeUInt16LE(entry.internalAttrs ?? 0, 36);
    cen.writeUInt32LE((entry.extAttrs ?? 0) >>> 0, 38);
    cen.writeUInt32LE(offset >>> 0, 42);
    central.push(cen, nameBuf);

    offset += 30 + nameBuf.length + compSize;
    if (offset > 0xffffffff) throw new ZipError('Kết quả ZIP vượt 4 GB — không hỗ trợ');
  }
  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(SIG_EOCD, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, cdBuf, eocd]);
}

/* ========================================================================== */
/* XML parser (well-formed, non-validating)                                   */
/* ========================================================================== */

export class XmlError extends Error {
  constructor(message, pos) {
    super(`${message} (vị trí ${pos})`);
    this.name = 'XmlError';
    this.pos = pos;
  }
}

const NAME_START = /[A-Za-z_:\u00C0-\u02FF\u0370-\u1FFF\u200C\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/;
const NAME_CHAR = /[A-Za-z0-9_:.\-\u00B7\u00C0-\u02FF\u0370-\u1FFF\u200C\u200D\u203F\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/;

function decodeEntities(raw, basePos) {
  if (!raw.includes('&')) return raw;
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch !== '&') { out += ch; continue; }
    const semi = raw.indexOf(';', i + 1);
    if (semi < 0) throw new XmlError('Entity "&" thiếu dấu ";"', basePos + i);
    const ent = raw.slice(i + 1, semi);
    let decoded = null;
    if (ent === 'amp') decoded = '&';
    else if (ent === 'lt') decoded = '<';
    else if (ent === 'gt') decoded = '>';
    else if (ent === 'quot') decoded = '"';
    else if (ent === 'apos') decoded = "'";
    else if (ent.startsWith('#x') || ent.startsWith('#X')) {
      if (!/^#[xX][0-9a-fA-F]+$/.test(ent)) throw new XmlError(`Entity số không hợp lệ &${ent};`, basePos + i);
      const cp = Number.parseInt(ent.slice(2), 16);
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) throw new XmlError(`Code point ngoài phạm vi &${ent};`, basePos + i);
      decoded = String.fromCodePoint(cp);
    } else if (ent.startsWith('#')) {
      if (!/^#[0-9]+$/.test(ent)) throw new XmlError(`Entity số không hợp lệ &${ent};`, basePos + i);
      const cp = Number.parseInt(ent.slice(1), 10);
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) throw new XmlError(`Code point ngoài phạm vi &${ent};`, basePos + i);
      decoded = String.fromCodePoint(cp);
    } else {
      throw new XmlError(`Entity không hỗ trợ &${ent}; (OOXML không dùng DTD/entity tự định nghĩa)`, basePos + i);
    }
    out += decoded;
    i = semi;
  }
  return out;
}

/**
 * Parse XML well-formed. Trả về node gốc:
 * { type:'element', name, prefix, local, attrs, children, parent }
 * Text node là string trong children.
 */
export function parseXml(input) {
  let s = String(input);
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  let pos = 0;
  const len = s.length;

  const fail = (msg, at = pos) => { throw new XmlError(msg, at); };
  const ws = () => { while (pos < len && /\s/.test(s[pos])) pos += 1; };
  const readName = () => {
    if (pos >= len || !NAME_START.test(s[pos])) fail('Tên phần tử/thuộc tính không hợp lệ');
    const start = pos;
    pos += 1;
    while (pos < len && NAME_CHAR.test(s[pos])) pos += 1;
    return s.slice(start, pos);
  };
  const skipComment = () => {
    const end = s.indexOf('-->', pos + 4);
    if (end < 0) fail('Comment "<!--" không có kết thúc "-->")');
    if (s.slice(pos + 4, end).includes('--')) fail('Comment chứa "--" không hợp lệ');
    pos = end + 3;
  };
  const skipPi = () => {
    const end = s.indexOf('?>', pos + 2);
    if (end < 0) fail('Processing instruction "<?...?>" không có kết thúc');
    pos = end + 2;
  };
  const parseElement = (parent) => {
    const startPos = pos;
    if (s[pos] !== '<') fail('Mong đợi "<"');
    pos += 1;
    const name = readName();
    const colon = name.indexOf(':');
    const el = {
      type: 'element',
      name,
      prefix: colon >= 0 ? name.slice(0, colon) : '',
      local: colon >= 0 ? name.slice(colon + 1) : name,
      attrs: Object.create(null),
      children: [],
      parent: parent || null,
      pos: startPos
    };
    // attributes
    for (;;) {
      const beforeWs = pos;
      ws();
      if (pos >= len) fail(`Thẻ <${name}> chưa đóng`);
      if (s.startsWith('/>', pos)) { pos += 2; return el; }
      if (s[pos] === '>') { pos += 1; break; }
      if (pos === beforeWs) fail(`Thiếu khoảng trắng giữa các thuộc tính trong <${name}>`);
      const aName = readName();
      ws();
      if (s[pos] !== '=') fail(`Thuộc tính "${aName}" thiếu "="`);
      pos += 1;
      ws();
      const quote = s[pos];
      if (quote !== '"' && quote !== "'") fail(`Giá trị thuộc tính "${aName}" phải đặt trong ngoặc kép`);
      pos += 1;
      const vStart = pos;
      const vEnd = s.indexOf(quote, pos);
      if (vEnd < 0) fail(`Giá trị thuộc tính "${aName}" chưa đóng`);
      const rawVal = s.slice(vStart, vEnd);
      if (rawVal.includes('<')) fail(`Giá trị thuộc tính "${aName}" chứa "<"`);
      if (aName in el.attrs) fail(`Thuộc tính "${aName}" bị lặp trong <${name}>`);
      el.attrs[aName] = decodeEntities(rawVal, vStart);
      pos = vEnd + 1;
    }
    // content
    for (;;) {
      if (pos >= len) fail(`Thẻ <${name}> chưa có thẻ đóng`);
      if (s[pos] === '<') {
        if (s.startsWith('<!--', pos)) { skipComment(); continue; }
        if (s.startsWith('<![CDATA[', pos)) {
          const end = s.indexOf(']]>', pos + 9);
          if (end < 0) fail('CDATA chưa đóng');
          el.children.push(s.slice(pos + 9, end));
          pos = end + 3;
          continue;
        }
        if (s.startsWith('<?', pos)) { skipPi(); continue; }
        if (s.startsWith('<!DOCTYPE', pos) || s.startsWith('<!ENTITY', pos)) fail('DOCTYPE/ENTITY không được phép trong OOXML');
        if (s.startsWith('</', pos)) {
          pos += 2;
          const closeName = readName();
          ws();
          if (s[pos] !== '>') fail(`Thẻ đóng </${closeName}> thiếu ">"`);
          pos += 1;
          if (closeName !== name) fail(`Thẻ đóng </${closeName}> không khớp <${name}>`, startPos);
          return el;
        }
        if (s.startsWith('<!', pos)) fail('Khai báo "<!...>" không hợp lệ trong nội dung');
        el.children.push(parseElement(el));
      } else {
        const next = s.indexOf('<', pos);
        const raw = next < 0 ? s.slice(pos) : s.slice(pos, next);
        if (raw.includes(']]>')) fail('Văn bản chứa "]]>" không hợp lệ');
        const decoded = decodeEntities(raw, pos);
        if (decoded) el.children.push(decoded);
        pos = next < 0 ? len : next;
      }
    }
  };

  // prolog
  ws();
  if (s.startsWith('<?xml', pos) && /[\s?]/.test(s[pos + 5] || '')) {
    const end = s.indexOf('?>', pos + 5);
    if (end < 0) fail('Khai báo <?xml ...?> chưa đóng');
    pos = end + 2;
  }
  let root = null;
  for (;;) {
    ws();
    if (pos >= len) break;
    if (s.startsWith('<!--', pos)) { skipComment(); continue; }
    if (s.startsWith('<?', pos)) { skipPi(); continue; }
    if (s.startsWith('<!DOCTYPE', pos)) fail('DOCTYPE không được hỗ trợ');
    if (s[pos] === '<') {
      if (root) fail('XML có nhiều hơn một phần tử gốc');
      root = parseElement(null);
      continue;
    }
    fail('Có nội dung văn bản ngoài phần tử gốc');
  }
  if (!root) fail('XML rỗng — không có phần tử gốc');
  return root;
}

/* ========================================================================== */
/* DOM helpers (namespace-aware tối thiểu)                                    */
/* ========================================================================== */

export function elementChildren(el) {
  return el && el.children ? el.children.filter((c) => typeof c !== 'string') : [];
}

export function child(el, local) {
  if (!el || !el.children) return null;
  for (const c of el.children) if (typeof c !== 'string' && c.local === local) return c;
  return null;
}

export function childrenLocal(el, local) {
  if (!el || !el.children) return [];
  return el.children.filter((c) => typeof c !== 'string' && c.local === local);
}

export function descendants(el, local, out = []) {
  if (!el || !el.children) return out;
  for (const c of el.children) {
    if (typeof c === 'string') continue;
    if (!local || c.local === local) out.push(c);
    descendants(c, local, out);
  }
  return out;
}

export function firstDescendant(el, local) {
  if (!el || !el.children) return null;
  for (const c of el.children) {
    if (typeof c === 'string') continue;
    if (c.local === local) return c;
    const found = firstDescendant(c, local);
    if (found) return found;
  }
  return null;
}

export function textOf(el) {
  if (!el) return '';
  if (!el.children) return '';
  let out = '';
  for (const c of el.children) out += typeof c === 'string' ? c : textOf(c);
  return out;
}

export function lookupNs(el, prefix) {
  const attr = prefix ? `xmlns:${prefix}` : 'xmlns';
  for (let cur = el; cur; cur = cur.parent) {
    if (cur.attrs && attr in cur.attrs) return cur.attrs[attr];
  }
  return null;
}

export function prefixForNs(root, nsUri) {
  for (const [k, v] of Object.entries(root.attrs || {})) {
    if (v === nsUri && k.startsWith('xmlns:')) return k.slice(6);
  }
  if (root.attrs && root.attrs.xmlns === nsUri) return '';
  return null;
}

/** Lấy giá trị thuộc tính theo namespace URI + local name (ví dụ r:id, r:embed). */
export function attrNs(el, nsUri, localName) {
  for (const [k, v] of Object.entries(el.attrs || {})) {
    const colon = k.indexOf(':');
    if (colon < 0) {
      if (localName === k && lookupNs(el, '') === nsUri) return v;
    } else {
      const pfx = k.slice(0, colon);
      if (k.slice(colon + 1) === localName && lookupNs(el, pfx) === nsUri) return v;
    }
  }
  return null;
}

export function escapeXmlAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function escapeXmlText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
