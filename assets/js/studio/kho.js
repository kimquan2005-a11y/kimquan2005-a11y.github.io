/* AI Graphic Studio — Kho sản phẩm: kết nối GitHub (fine-grained PAT) và đưa tệp đã xuất lên kho công khai.
   - Token chỉ nằm trong localStorage của trình duyệt (khóa ags.kho.token.v1) hoặc trong bộ nhớ; không bao giờ
     nằm trong mã nguồn, repo hay thông báo lỗi.
   - Ghi nguyên tử từng nhánh bằng Git Data API (blob → tree → commit → PATCH ref, không force):
       gh-pages → kho/...      (bản đang chạy, GitHub Pages xuất bản)
       main     → src/kho/...  (giữ tệp qua các lần deploy lại từ mã nguồn)
   - Mọi hàm nhận fetchImpl để kiểm thử được trong Node mà không cần mạng thật. */

export const KHO_REPO = 'kimquan2005-a11y/kimquan2005-a11y.github.io';
export const TOKEN_KEY = 'ags.kho.token.v1';

export const KHO_BRANCHES = [
  { branch: 'gh-pages', prefix: 'kho/' },
  { branch: 'main', prefix: 'src/kho/' }
];

const FORMAT_BY_KIND = {
  png: { format: 'PNG', ext: 'png' },
  pdf: { format: 'PDF', ext: 'pdf' },
  pptx: { format: 'PPTX', ext: 'pptx' }
};
const SITE_TYPES = ['poster', 'infographic', 'slides'];
const SAFE_FILENAME_RE = /^[a-z0-9][a-z0-9._-]{0,119}$/;
const FINE_GRAINED_RE = /^github_pat_[A-Za-z0-9_]{20,}$/;
const CLASSIC_RE = /^ghp_[A-Za-z0-9]{20,}$/;

export class KhoError extends Error {
  constructor(code, message, extra = {}) {
    super(message);
    this.name = 'KhoError';
    this.code = code;
    if (extra.status != null) this.status = extra.status;
    if (extra.partial) this.partial = extra.partial;
    if (extra.cause) this.cause = extra.cause;
  }
}

/* ---------- Token (chỉ trong trình duyệt của người dùng) ---------- */

export function normalizeToken(raw) {
  const token = String(raw == null ? '' : raw).trim();
  if (!token) {
    throw new KhoError('token-empty', 'Chưa nhập token GitHub. Dán personal access token fine-grained vào ô token.');
  }
  if (/\s/.test(token)) {
    throw new KhoError('token-format', 'Token không hợp lệ (có khoảng trắng hoặc xuống dòng). Chỉ dán đúng chuỗi token.');
  }
  if (!FINE_GRAINED_RE.test(token) && !CLASSIC_RE.test(token)) {
    throw new KhoError(
      'token-format',
      'Token không đúng định dạng. Cần personal access token fine-grained (bắt đầu bằng github_pat_ — hoặc classic token ghp_) sao chép nguyên chuỗi từ GitHub.'
    );
  }
  return token;
}

export function loadToken(storage) {
  try {
    const raw = storage && storage.getItem(TOKEN_KEY);
    if (!raw) return '';
    return normalizeToken(raw);
  } catch {
    return '';
  }
}

export function saveToken(storage, token) {
  const clean = normalizeToken(token);
  if (storage) storage.setItem(TOKEN_KEY, clean);
  return clean;
}

export function clearToken(storage) {
  try {
    if (storage) storage.removeItem(TOKEN_KEY);
  } catch {
    /* trình duyệt chặn localStorage: không còn gì để xóa */
  }
}

/* ---------- Manifest & tên tệp ---------- */

export function createEmptyManifest(nowIso = '') {
  return { version: 1, updatedAt: nowIso, items: [] };
}

export function sanitizeManifest(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) {
    throw new KhoError('manifest', 'Tệp manifest trong kho không đúng cấu trúc (thiếu mảng items) — dừng để không ghi đè dữ liệu hỏng.');
  }
  const items = raw.items
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.file === 'string')
    .map((item) => ({ ...item }));
  return { version: 1, updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '', items };
}

export function assertSafeFilename(filename) {
  const name = String(filename || '');
  if (!SAFE_FILENAME_RE.test(name) || name.includes('..') || !/\.(png|pdf|pptx)$/.test(name)) {
    throw new KhoError('filename', 'Tên tệp xuất không hợp lệ để đưa lên kho (chỉ nhận chữ thường không dấu, số, dấu chấm, gạch; đuôi .png/.pdf/.pptx).');
  }
  return name;
}

export function entryIdFor(filename, format) {
  const stem = String(filename).replace(/\.[^.]+$/, '').toLowerCase();
  const base = stem.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'tep';
  return `${base}-${String(format).toLowerCase()}`;
}

export function entryFromExport({ exportResult, kind, project, now = new Date().toISOString(), includeThumb = true }) {
  const meta = FORMAT_BY_KIND[kind];
  if (!meta) throw new KhoError('kind', 'Định dạng xuất không hỗ trợ đưa lên kho.');
  if (!exportResult || typeof exportResult !== 'object') throw new KhoError('export', 'Thiếu kết quả xuất tệp.');
  const filename = assertSafeFilename(exportResult.filename);
  if (!project || !SITE_TYPES.includes(project.type)) throw new KhoError('project', 'Dự án không hợp lệ để đưa lên kho.');
  const bytes = Number(exportResult.bytes);
  const width = Math.round(Number(exportResult.width));
  const height = Math.round(Number(exportResult.height));
  const pages = Math.max(1, Math.round(Number(exportResult.pages) || 1));
  if (!(bytes > 0) || !(width > 0) || !(height > 0)) {
    throw new KhoError('export', 'Kết quả xuất thiếu kích thước hoặc dung lượng.');
  }
  const stem = filename.replace(/\.[^.]+$/, '');
  const title = (typeof project.name === 'string' && project.name.trim() ? project.name.trim() : 'Dự án chưa đặt tên').slice(0, 120);
  return {
    id: entryIdFor(filename, meta.format),
    title,
    project: title,
    type: project.type,
    format: meta.format,
    file: `files/${filename}`,
    thumb: includeThumb ? `thumbs/${stem}.jpg` : '',
    bytes,
    width,
    height,
    pages,
    createdAt: now,
    sample: false,
    note: ''
  };
}

export function mergeManifestEntry(manifest, entry, nowIso = new Date().toISOString()) {
  const base = sanitizeManifest(manifest || createEmptyManifest(nowIso));
  const items = base.items.filter((item) => item.id !== entry.id && item.file !== entry.file);
  items.unshift({ ...entry });
  return { version: 1, updatedAt: nowIso, items };
}

/* ---------- Base64 an toàn cho tệp lớn ---------- */

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function blobToBase64(blob) {
  if (!blob || typeof blob.arrayBuffer !== 'function') throw new KhoError('export', 'Thiếu nội dung tệp để tải lên.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (!bytes.length) throw new KhoError('export', 'Tệp xuất rỗng, không thể tải lên.');
  return bytesToBase64(bytes);
}

export function textToBase64(text) {
  return bytesToBase64(new TextEncoder().encode(String(text)));
}

export function decodeBase64Utf8(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/* ---------- Địa chỉ công khai ---------- */

export function resolveSiteBase(repo = KHO_REPO) {
  const [owner, name] = String(repo).split('/');
  if (!owner || !name) return '';
  const lowerOwner = owner.toLowerCase();
  if (name.toLowerCase() === `${lowerOwner}.github.io`) return `https://${lowerOwner}.github.io`;
  return `https://${lowerOwner}.github.io/${name}`;
}

/* ---------- Lỗi GitHub → thông báo tiếng Việt ---------- */

export function classifyKhoError(status, payload, repo = KHO_REPO) {
  const ghMessage = payload && typeof payload.message === 'string' ? payload.message : '';
  const rateLimited = status === 429 || (status === 403 && /rate limit|abuse/i.test(ghMessage));
  if (status === 401) {
    return new KhoError('auth', 'GitHub từ chối token (401). Token sai, hết hạn hoặc đã bị thu hồi — hãy tạo token mới rồi kết nối lại.', { status });
  }
  if (rateLimited) {
    return new KhoError('rate-limit', `GitHub đang giới hạn tần suất tạm thời (${status}). Chờ vài phút rồi thử lại.`, { status });
  }
  if (status === 403) {
    return new KhoError('forbidden', `Token chưa đủ quyền ghi vào ${repo} (403). Kiểm tra token fine-grained: Repository access chọn đúng repo này và Contents: Read and write.`, { status });
  }
  if (status === 404) {
    return new KhoError('not-found', `Không tìm thấy repo hoặc nhánh (404). Token fine-grained phải được cấp quyền cho đúng repo ${repo}.`, { status });
  }
  if (status === 409 || status === 422) {
    return new KhoError('conflict', `GitHub từ chối cập nhật (${status}). Có thể nhánh vừa thay đổi hoặc tên tệp không hợp lệ — thử lại.`, { status });
  }
  if (status >= 500) {
    return new KhoError('server', `GitHub đang lỗi tạm thời (${status}). Thử lại sau ít phút.`, { status });
  }
  const detail = ghMessage ? `: ${ghMessage.slice(0, 120)}` : '';
  return new KhoError('http', `GitHub trả lỗi ${status}${detail}.`, { status });
}

/* ---------- Client GitHub tối giản ---------- */

function createClient({ token, repo, fetchImpl, apiBase }) {
  async function request(method, apiPath, { body, allow404 = false } = {}) {
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };
    const init = { method, headers, cache: 'no-store' };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetchImpl(`${apiBase}${apiPath}`, init);
    } catch {
      throw new KhoError('network', 'Không kết nối được tới api.github.com. Kiểm tra mạng hoặc trình chặn quảng cáo rồi thử lại.');
    }
    let payload = null;
    const text = await res.text().catch(() => '');
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    if (allow404 && res.status === 404) return { status: 404, payload: null };
    if (!res.ok) throw classifyKhoError(res.status, payload, repo);
    return { status: res.status, payload };
  }
  return { request, repo, token };
}

/* ---------- Kiểm tra token ---------- */

export async function checkToken({ token, repo = KHO_REPO, fetchImpl = globalThis.fetch, apiBase = 'https://api.github.com' } = {}) {
  const clean = normalizeToken(token);
  const client = createClient({ token: clean, repo, fetchImpl, apiBase });
  const repoRes = await client.request('GET', `/repos/${repo}`);
  const data = repoRes.payload || {};
  const canPush = Boolean(data.permissions && data.permissions.push === true);
  if (!canPush) {
    throw new KhoError(
      'forbidden',
      `Token đọc được ${repo} nhưng chưa có quyền ghi. Trong token fine-grained, đặt Repository permissions → Contents: Read and write cho repo này.`,
      { status: 403 }
    );
  }
  let login = data.owner && typeof data.owner.login === 'string' ? data.owner.login : '';
  try {
    const userRes = await client.request('GET', '/user');
    if (userRes.payload && typeof userRes.payload.login === 'string') login = userRes.payload.login;
  } catch (error) {
    if (error instanceof KhoError && error.code === 'auth') throw error;
    /* /user lỗi khác không chặn: quyền ghi repo đã được xác nhận ở trên */
  }
  return {
    login,
    repo: typeof data.full_name === 'string' ? data.full_name : repo,
    defaultBranch: typeof data.default_branch === 'string' ? data.default_branch : '',
    canPush: true
  };
}

/* ---------- Ghi một nhánh bằng Git Data API ---------- */

async function commitBranchOnce({ client, spec, filename, stem, entry, fileBase64, thumbBase64, includeThumb, message, nowIso, onProgress }) {
  const { branch, prefix } = spec;
  const base = `/repos/${client.repo}`;

  onProgress('ref', branch);
  const refRes = await client.request('GET', `${base}/git/ref/heads/${encodeURIComponent(branch)}`);
  const refSha = refRes.payload && refRes.payload.object && refRes.payload.object.sha;
  if (!refSha) throw new KhoError('ref', `Không đọc được nhánh ${branch}.`);
  const commitRes = await client.request('GET', `${base}/git/commits/${refSha}`);
  const treeSha = commitRes.payload && commitRes.payload.tree && commitRes.payload.tree.sha;
  if (!treeSha) throw new KhoError('ref', `Không đọc được commit đầu nhánh ${branch}.`);

  onProgress('manifest', branch);
  const manifestPath = `${prefix}manifest.json`;
  const existing = await client.request('GET', `${base}/contents/${manifestPath}?ref=${encodeURIComponent(branch)}`, { allow404: true });
  let current = createEmptyManifest('');
  if (existing.status !== 404 && existing.payload) {
    if (existing.payload.encoding !== 'base64' || typeof existing.payload.content !== 'string' || !existing.payload.content) {
      throw new KhoError('manifest', 'Manifest hiện tại trong kho quá lớn hoặc không đọc được qua API nội dung GitHub (> 1 MB) — dừng để không ghi đè.');
    }
    let parsed;
    try {
      parsed = JSON.parse(decodeBase64Utf8(existing.payload.content));
    } catch {
      throw new KhoError('manifest', `Manifest kho trên nhánh ${branch} không phải JSON hợp lệ — dừng để không ghi đè dữ liệu hỏng.`);
    }
    current = sanitizeManifest(parsed);
  }
  const nextManifest = mergeManifestEntry(current, entry, nowIso);
  const nextText = `${JSON.stringify(nextManifest, null, 2)}\n`;

  onProgress('blobs', branch);
  const treeEntries = [];
  const fileBlob = await client.request('POST', `${base}/git/blobs`, { body: { content: fileBase64, encoding: 'base64' } });
  if (!fileBlob.payload || !fileBlob.payload.sha) throw new KhoError('blob', 'GitHub không trả về SHA cho tệp.');
  treeEntries.push({ path: `${prefix}files/${filename}`, mode: '100644', type: 'blob', sha: fileBlob.payload.sha });
  if (includeThumb && thumbBase64) {
    const thumbBlob = await client.request('POST', `${base}/git/blobs`, { body: { content: thumbBase64, encoding: 'base64' } });
    if (!thumbBlob.payload || !thumbBlob.payload.sha) throw new KhoError('blob', 'GitHub không trả về SHA cho ảnh xem trước.');
    treeEntries.push({ path: `${prefix}thumbs/${stem}.jpg`, mode: '100644', type: 'blob', sha: thumbBlob.payload.sha });
  }
  const manifestBlob = await client.request('POST', `${base}/git/blobs`, { body: { content: textToBase64(nextText), encoding: 'base64' } });
  if (!manifestBlob.payload || !manifestBlob.payload.sha) throw new KhoError('blob', 'GitHub không trả về SHA cho manifest.');
  treeEntries.push({ path: manifestPath, mode: '100644', type: 'blob', sha: manifestBlob.payload.sha });

  onProgress('tree', branch);
  const treeRes = await client.request('POST', `${base}/git/trees`, { body: { base_tree: treeSha, tree: treeEntries } });
  if (!treeRes.payload || !treeRes.payload.sha) throw new KhoError('tree', 'GitHub không trả về SHA cây tệp mới.');
  const newCommit = await client.request('POST', `${base}/git/commits`, { body: { message, tree: treeRes.payload.sha, parents: [refSha] } });
  const newSha = newCommit.payload && newCommit.payload.sha;
  if (!newSha) throw new KhoError('commit', 'GitHub không trả về SHA commit mới.');

  onProgress('ref-update', branch);
  try {
    await client.request('PATCH', `${base}/git/refs/heads/${encodeURIComponent(branch)}`, { body: { sha: newSha, force: false } });
  } catch (error) {
    if (error instanceof KhoError && (error.status === 409 || error.status === 422)) {
      throw new KhoError('non-fast-forward', 'Nhánh vừa được cập nhật từ nơi khác.', { status: error.status, cause: error });
    }
    throw error;
  }
  const url = (newCommit.payload && typeof newCommit.payload.html_url === 'string' && newCommit.payload.html_url) || `https://github.com/${client.repo}/commit/${newSha}`;
  return { branch, sha: newSha, url, manifest: nextManifest };
}

async function probeLive(url, fetchImpl) {
  try {
    const res = await fetchImpl(`${url}?v=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
    return res.status;
  } catch {
    return 0;
  }
}

/* ---------- Đưa một tệp đã xuất lên kho ---------- */

export async function uploadExportToKho(options = {}) {
  const {
    token,
    repo = KHO_REPO,
    exportResult,
    kind,
    project,
    thumbBlob = null,
    fetchImpl = globalThis.fetch,
    apiBase = 'https://api.github.com',
    branches = KHO_BRANCHES,
    siteBase,
    waitForLive = true,
    pollMs = 3000,
    maxPolls = 20,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    onProgress = () => {},
    now = () => new Date().toISOString()
  } = options;

  const cleanToken = normalizeToken(token);
  if (!exportResult || !exportResult.blob) {
    throw new KhoError('export', 'Chưa có nội dung tệp xuất để đưa lên kho. Hãy xuất PNG, PDF hoặc PPTX trước.');
  }
  const nowIso = now();
  const filename = assertSafeFilename(exportResult.filename);
  const stem = filename.replace(/\.[^.]+$/, '');
  const includeThumb = Boolean(thumbBlob && Number(thumbBlob.size) > 0);
  const entry = entryFromExport({ exportResult, kind, project, now: nowIso, includeThumb });
  if (!Array.isArray(branches) || branches.length === 0) throw new KhoError('branch', 'Thiếu cấu hình nhánh đích cho kho.');

  const client = createClient({ token: cleanToken, repo, fetchImpl, apiBase });
  const base = (siteBase || resolveSiteBase(repo)).replace(/\/+$/, '');
  const liveUrl = `${base}/kho/${entry.file}`;
  const manifestUrl = `${base}/kho/manifest.json`;

  onProgress('encode', '');
  const fileBase64 = await blobToBase64(exportResult.blob);
  const thumbBase64 = includeThumb ? await blobToBase64(thumbBlob) : '';
  const message = `feat(kho): đưa ${filename} lên Kho sản phẩm\n\nTệp công khai do chủ repo xuất và đưa lên từ Xưởng thiết kế AI Graphic Studio.\nKhông chứa token hay thông tin bí mật.`;

  const commits = [];
  for (const spec of branches) {
    let attempt = 0;
    let done = null;
    try {
      for (;;) {
        try {
          done = await commitBranchOnce({ client, spec, filename, stem, entry, fileBase64, thumbBase64, includeThumb, message, nowIso, onProgress });
          break;
        } catch (error) {
          if (error instanceof KhoError && error.code === 'non-fast-forward' && attempt < 2) {
            attempt += 1;
            onProgress('retry', spec.branch);
            continue;
          }
          throw error;
        }
      }
    } catch (error) {
      if (commits.length > 0) {
        const doneCommits = commits.map((item) => ({ branch: item.branch, sha: item.sha, url: item.url }));
        const wrapped = new KhoError(
          'partial',
          `Tệp đã lên nhánh ${doneCommits[0].branch} (bản công khai) nhưng chưa cập nhật được nhánh ${spec.branch}: ${error.message} Bấm “Đưa lên kho” lần nữa để đồng bộ nốt — thao tác lặp lại an toàn.`,
          { status: error.status, cause: error }
        );
        wrapped.partial = { commits: doneCommits, failedBranch: spec.branch, liveUrl, manifestUrl, entry };
        throw wrapped;
      }
      throw error;
    }
    commits.push(done);
  }

  let liveReady = false;
  let liveStatus = 0;
  if (waitForLive) {
    onProgress('wait', '');
    const attempts = Math.max(1, Number(maxPolls) || 1);
    for (let i = 0; i < attempts; i += 1) {
      liveStatus = await probeLive(liveUrl, fetchImpl);
      if (liveStatus === 200 || liveStatus === 206) {
        liveReady = true;
        break;
      }
      if (i < attempts - 1) await sleep(pollMs);
    }
  }
  onProgress('done', '');

  return {
    ok: true,
    repo,
    filename,
    entry,
    thumbUploaded: includeThumb,
    liveUrl,
    manifestUrl,
    liveReady,
    liveStatus,
    commits: commits.map((item) => ({ branch: item.branch, sha: item.sha, url: item.url }))
  };
}
