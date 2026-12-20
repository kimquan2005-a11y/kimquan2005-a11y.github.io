/* AI Graphic Studio — điều khiển xưởng thiết kế trong trình duyệt.
   Trạng thái dự án nằm trong localStorage (ags.studio.v1); không backend, không upload. */

import {
  MAX_PROJECTS,
  TYPE_ORDER,
  TYPE_META,
  THEME_META,
  STATUS_META,
  SLIDE_LAYOUT_ORDER,
  SLIDE_LAYOUTS,
  LIMITS,
  COUNTS,
  loadState,
  saveState,
  createProject,
  duplicateProject,
  newSlide,
  genId,
  formatClock,
  totalPages,
  clampText
} from './store.js';
import { makeMeasurer, buildScene } from './scenes.js';
import { renderScene } from './render.js';
import { exportPNG, exportPDF, exportPPTX, ensureFonts } from './exporters.js';
import { schemaFor, getByPath, setByPath, newListItem } from './schema.js';
import { h, buildProjectCard, buildThemePicker, buildSlideManager, buildInspectorFields, idPart } from './views.js';

const PREVIEW_SCALE = { poster: 0.62, infographic: 0.5, slides: 0.56 };
const THUMB_SCALE = { poster: 0.4, infographic: 0.4, slides: 0.36 };
const SLIDE_THUMB_SCALE = 0.11;
const SAVE_DEBOUNCE_MS = 450;
const BUSY_TEXT = {
  png: 'Đang vẽ ảnh PNG…',
  pdf: 'Đang nạp bộ xuất PDF và dựng các trang…',
  pptx: 'Đang nạp bộ xuất PPTX và dựng shape, text, ghi chú…'
};

const app = {
  projects: [],
  filter: 'all',
  view: 'dashboard',
  currentId: null,
  slideIndex: 0,
  storage: null,
  storageOk: true,
  storageError: null,
  bannerDismissed: false,
  dirty: false,
  saveTimer: null,
  lastSavedAt: null,
  busyExport: null,
  confirmDeleteSlide: false
};

let measurer = null;
const dom = {};

/* ---------- Tiện ích ---------- */

function byId(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Thiếu phần tử #${id} trong studio.html`);
  return el;
}

function currentProject() {
  return app.projects.find((p) => p.id === app.currentId) || null;
}

function getProject(id) {
  return app.projects.find((p) => p.id === id) || null;
}

function fallbackName(project) {
  if (project.type === 'infographic') return 'Infographic chưa đặt tên';
  if (project.type === 'slides') return 'Bài trình bày chưa đặt tên';
  return 'Poster chưa đặt tên';
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function setStatus(text) {
  dom.status.textContent = text;
}

function setDashNotice(text) {
  dom.dashNotice.textContent = text || '';
  dom.dashNotice.hidden = !text;
}

function setExportStatus(text, state) {
  dom.exportStatus.textContent = text || '';
  dom.exportStatus.dataset.state = state || '';
}

function setSaveState(state) {
  dom.saveState.dataset.state = state;
  if (state === 'saving') dom.saveState.textContent = 'Đang lưu…';
  else if (state === 'error') dom.saveState.textContent = 'Chưa lưu được';
  else dom.saveState.textContent = app.lastSavedAt ? `Đã lưu · ${formatClock(app.lastSavedAt)}` : 'Đã lưu';
}

/* ---------- Lưu trữ ---------- */

function updateStorageBanner() {
  let message = '';
  if (!app.storageOk && app.storageError === 'quota') {
    message = 'Bộ nhớ lưu trữ của trình duyệt đã đầy. Hãy xuất tệp cần giữ rồi xóa bớt dự án; thay đổi mới có thể chưa được lưu.';
  } else if (!app.storageOk) {
    message = 'Trình duyệt đang chặn lưu trữ cục bộ (localStorage). Bạn vẫn thiết kế và xuất tệp được, nhưng thay đổi sẽ mất khi tải lại trang.';
  } else if (app.storageError === 'quota') {
    message = 'Bộ nhớ lưu trữ của trình duyệt đã đầy. Hãy xuất tệp cần giữ rồi xóa bớt dự án; thay đổi mới có thể chưa được lưu.';
  } else if (app.storageError === 'corrupt') {
    message = 'Dữ liệu xưởng đã lưu bị hỏng nên đã được bỏ qua an toàn. Bạn có thể tạo dự án mới; lần lưu tới sẽ thay thế dữ liệu hỏng.';
  }
  if (!message || app.bannerDismissed) {
    dom.banner.hidden = true;
    dom.banner.replaceChildren();
    return;
  }
  dom.banner.replaceChildren(
    h('p', { class: 'studio-banner-text', text: message }),
    h('button', {
      class: 'btn btn-quiet btn-sm',
      type: 'button',
      text: 'Đã hiểu',
      on: {
        click: () => {
          app.bannerDismissed = true;
          updateStorageBanner();
        }
      }
    })
  );
  dom.banner.hidden = false;
}

function flushSave() {
  if (app.saveTimer) {
    clearTimeout(app.saveTimer);
    app.saveTimer = null;
  }
  if (!app.dirty) return true;
  app.dirty = false;
  const res = saveState({ version: 1, seeded: true, projects: app.projects }, app.storage);
  if (res.ok) {
    app.lastSavedAt = Date.now();
    app.storageOk = true;
    app.storageError = null;
    setSaveState('saved');
    updateStorageBanner();
    return true;
  }
  app.storageOk = false;
  if (app.storageError !== res.error) {
    app.storageError = res.error || 'blocked';
    app.bannerDismissed = false;
  }
  setSaveState('error');
  updateStorageBanner();
  return false;
}

function markDirty() {
  app.dirty = true;
  setSaveState('saving');
  if (app.saveTimer) clearTimeout(app.saveTimer);
  app.saveTimer = setTimeout(() => {
    app.saveTimer = null;
    flushSave();
  }, SAVE_DEBOUNCE_MS);
}

/* ---------- Dashboard ---------- */

function paintProjectThumb(project, canvas) {
  try {
    const scene = buildScene(project, 0, measurer);
    renderScene(scene, canvas, THUMB_SCALE[project.type] || 0.26);
  } catch {
    /* ảnh thu nhỏ lỗi không được làm hỏng bàn làm việc */
  }
}

function renderDashboard() {
  const counts = { all: app.projects.length, poster: 0, infographic: 0, slides: 0 };
  for (const p of app.projects) counts[p.type] = (counts[p.type] || 0) + 1;

  for (const key of ['all', ...TYPE_ORDER]) {
    const countEl = dom.filters.querySelector(`[data-count-for="${key}"]`);
    if (countEl) countEl.textContent = String(counts[key] || 0);
    const btn = dom.filters.querySelector(`[data-filter="${key}"]`);
    if (btn) btn.setAttribute('aria-pressed', app.filter === key ? 'true' : 'false');
  }

  const list = app.filter === 'all' ? app.projects : app.projects.filter((p) => p.type === app.filter);
  const frag = document.createDocumentFragment();
  for (const project of list) {
    const card = buildProjectCard(project);
    const canvas = card.querySelector('.project-thumb-canvas');
    if (canvas) paintProjectThumb(project, canvas);
    frag.append(card);
  }
  dom.grid.replaceChildren(frag);
  dom.grid.hidden = list.length === 0;
  dom.empty.hidden = list.length !== 0;

  const hasSamples = app.projects.some((p) => p.sample);
  dom.sampleNote.hidden = !hasSamples;
  dom.dashCount.textContent = `${app.projects.length} dự án đã lưu trong trình duyệt này (tối đa ${MAX_PROJECTS}).`;
  if (list.length === 0) {
    if (app.projects.length === 0) {
      dom.emptyText.textContent =
        'Chưa có dự án nào. Chọn Poster, Infographic hoặc Bài trình bày ở trên để bắt đầu — hoặc xem lại hướng dẫn ở đầu trang.';
    } else {
      const label = app.filter === 'slides' ? 'Bài trình bày' : TYPE_META[app.filter].label;
      dom.emptyText.textContent = `Không có dự án ${label} nào. Chuyển bộ lọc sang “Tất cả” hoặc tạo dự án mới.`;
    }
  }
}

function setCardMode(card, mode) {
  card.dataset.mode = mode;
  const actions = card.querySelector('.project-actions');
  const rename = card.querySelector('.rename-form');
  const confirm = card.querySelector('.confirm-row');
  if (actions) actions.hidden = mode !== 'actions';
  if (rename) rename.hidden = mode !== 'rename';
  if (confirm) confirm.hidden = mode !== 'confirm';
}

function focusCardAction(id, action) {
  if (!id) return;
  const card = dom.grid.querySelector(`.project-card[data-id="${id}"]`);
  if (!card) return;
  const btn = card.querySelector(`[data-action="${action}"]`);
  if (btn) btn.focus({ preventScroll: true });
}

function createNewProject(type) {
  if (!TYPE_ORDER.includes(type)) return;
  if (app.projects.length >= MAX_PROJECTS) {
    const msg = `Đã đủ ${MAX_PROJECTS} dự án — hãy xóa bớt trước khi tạo thêm.`;
    setDashNotice(msg);
    setStatus(msg);
    return;
  }
  const project = createProject(type, app.projects);
  app.projects.unshift(project);
  app.filter = 'all';
  app.dirty = true;
  flushSave();
  setDashNotice('');
  openEditor(project.id);
  setStatus(`Đã tạo dự án mới: ${project.name}.`);
}

function duplicateProjectFlow(project) {
  if (app.projects.length >= MAX_PROJECTS) {
    const msg = `Đã đủ ${MAX_PROJECTS} dự án — hãy xóa bớt trước khi nhân bản.`;
    setDashNotice(msg);
    setStatus(msg);
    return;
  }
  const copy = duplicateProject(project, app.projects);
  app.projects.unshift(copy);
  if (app.filter !== 'all' && app.filter !== copy.type) app.filter = 'all';
  app.dirty = true;
  flushSave();
  renderDashboard();
  focusCardAction(copy.id, 'open');
  const msg = `Đã nhân bản thành “${copy.name}”.`;
  setDashNotice(msg);
  setStatus(msg);
}

function deleteProject(id) {
  const idx = app.projects.findIndex((p) => p.id === id);
  if (idx < 0) return;
  const [removed] = app.projects.splice(idx, 1);
  app.dirty = true;
  flushSave();
  renderDashboard();
  const next =
    dom.grid.querySelector('.project-card [data-action="open"]') || dom.dashboard.querySelector('button[data-new]');
  if (next) next.focus();
  const msg = `Đã xóa dự án “${removed.name}”.`;
  setDashNotice(msg);
  setStatus(msg);
}

function setFilter(filter) {
  if (filter !== 'all' && !TYPE_ORDER.includes(filter)) return;
  if (app.filter === filter) return;
  app.filter = filter;
  setDashNotice('');
  renderDashboard();
  const label = filter === 'all' ? 'tất cả' : filter === 'slides' ? 'Bài trình bày' : TYPE_META[filter].label;
  setStatus(`Đang lọc: ${label} (${app.filter === 'all' ? app.projects.length : app.projects.filter((p) => p.type === filter).length} dự án).`);
}

/* ---------- Editor ---------- */

function showView(view) {
  app.view = view;
  dom.dashboard.hidden = view !== 'dashboard';
  dom.editor.hidden = view !== 'editor';
}

function openEditor(id) {
  const project = getProject(id);
  if (!project) return;
  flushSave();
  app.currentId = project.id;
  app.slideIndex = 0;
  app.confirmDeleteSlide = false;
  app.busyExport = null;
  setExportStatus('', '');
  showView('editor');
  dom.name.value = project.name;
  renderEditor();
  dom.app.scrollIntoView({ block: 'start' });
  dom.editorHeading.focus({ preventScroll: true });
  setStatus(`Đang mở ${project.name}.`);
}

function backToDashboard() {
  if (app.busyExport) {
    setStatus('Đang xuất tệp — vui lòng đợi hoàn tất rồi quay lại bàn làm việc.');
    return;
  }
  const project = currentProject();
  const id = app.currentId;
  if (project) {
    const clean = clampText(project.name, LIMITS.name, { multiline: false }).slice(0, LIMITS.name) || fallbackName(project);
    if (clean !== project.name) {
      project.name = clean;
      app.dirty = true;
    }
    dom.name.value = clean;
    flushSave();
  }
  app.currentId = null;
  app.confirmDeleteSlide = false;
  showView('dashboard');
  renderDashboard();
  dom.app.scrollIntoView({ block: 'start' });
  focusCardAction(id, 'open');
  setStatus('Đã quay lại bàn làm việc.');
}

function updateStatusBadge(project) {
  dom.editorStatus.dataset.status = project.status;
  dom.editorStatus.textContent = STATUS_META[project.status] || 'Nháp';
}

function renderEditor() {
  const project = currentProject();
  if (!project) return;
  const meta = TYPE_META[project.type];
  const pages = totalPages(project);
  dom.name.value = project.name;
  dom.editorMeta.textContent = `${meta.label} · ${meta.size} px (${meta.ratio}) · ${pages} ${
    project.type === 'slides' ? 'slide' : 'trang'
  } · ${project.sample ? 'Dự án mẫu · Thương hiệu hư cấu' : 'Dự án của bạn'}`;
  updateStatusBadge(project);

  for (const btn of dom.themePicker.querySelectorAll('[data-theme]')) {
    btn.setAttribute('aria-pressed', btn.dataset.theme === project.theme ? 'true' : 'false');
  }

  dom.exportPptx.hidden = project.type !== 'slides';
  dom.exportPng.setAttribute('aria-label', project.type === 'slides' ? 'Xuất PNG slide đang chọn' : 'Xuất PNG trang hiện tại');
  dom.exportPdf.setAttribute('aria-label', project.type === 'slides' ? 'Xuất PDF toàn bộ slide (ảnh raster)' : 'Xuất PDF (ảnh raster)');
  dom.exportPptx.setAttribute('aria-label', 'Xuất PPTX toàn bộ slide kèm ghi chú');
  dom.exportHint.textContent =
    project.type === 'slides'
      ? 'PNG = slide đang chọn · PDF = toàn bộ slide dạng ảnh raster · PPTX = shape & text native kèm ghi chú (font thay thế Georgia · Arial · Consolas).'
      : 'PNG = ảnh độ phân giải gốc · PDF = ảnh raster 1 trang. PPTX chỉ mở cho dự án Bài trình bày.';
  dom.slideNav.hidden = project.type !== 'slides';

  setExportBusy(null);
  setSaveState(app.dirty ? 'saving' : app.storageOk || app.storageError === 'corrupt' ? 'saved' : 'error');
  setExportStatus('', '');
  renderInspector();
  updatePreview();
}

function paintSlideThumbnails(project) {
  if (project.type !== 'slides') return;
  const picks = dom.panel.querySelectorAll('.slide-pick');
  picks.forEach((pick) => {
    const index = Number(pick.dataset.slide);
    const canvas = pick.querySelector('.slide-thumb');
    if (!canvas || !Number.isFinite(index)) return;
    try {
      renderScene(buildScene(project, index, measurer), canvas, SLIDE_THUMB_SCALE);
    } catch {
      /* bỏ qua ảnh thu nhỏ lỗi */
    }
  });
}

function renderInspector() {
  const project = currentProject();
  if (!project) return;
  const fields = buildInspectorFields(project, app.slideIndex, app.confirmDeleteSlide);
  if (project.type === 'slides') {
    const manager = buildSlideManager(project, app.slideIndex);
    dom.panel.replaceChildren(manager, fields);
    paintSlideThumbnails(project);
  } else {
    dom.panel.replaceChildren(fields);
  }
}

function refreshFields(project, focusSelector) {
  const host = dom.panel.querySelector('#inspector-fields');
  const fresh = buildInspectorFields(project, app.slideIndex, app.confirmDeleteSlide);
  if (host) host.replaceWith(fresh);
  else dom.panel.append(fresh);
  if (focusSelector) {
    const target = fresh.querySelector(focusSelector);
    if (target) target.focus();
  }
}

function updateSlideNav() {
  const project = currentProject();
  if (!project || project.type !== 'slides') {
    dom.slideNav.hidden = true;
    return;
  }
  const total = project.slides.slides.length;
  const active = document.activeElement;
  dom.slideNav.hidden = false;
  dom.slidePos.textContent = `Slide ${app.slideIndex + 1} / ${total}`;
  dom.prevSlide.disabled = app.slideIndex <= 0;
  dom.nextSlide.disabled = app.slideIndex >= total - 1;
  if (active === dom.prevSlide && dom.prevSlide.disabled) (dom.nextSlide.disabled ? dom.slidePos : dom.nextSlide).focus();
  if (active === dom.nextSlide && dom.nextSlide.disabled) (dom.prevSlide.disabled ? dom.slidePos : dom.prevSlide).focus();
}

function updatePreview() {
  const project = currentProject();
  if (!project) return;
  const deck = project.type === 'slides' ? project.slides.slides : null;
  const pageIndex = deck ? Math.max(0, Math.min(app.slideIndex, deck.length - 1)) : 0;
  const scene = buildScene(project, pageIndex, measurer);
  renderScene(scene, dom.canvas, PREVIEW_SCALE[project.type] || 0.56);
  dom.canvas.setAttribute('aria-label', `Xem trước ${scene.pageLabel} của dự án ${project.name || 'chưa đặt tên'}`);
  const notes = scene.notes && scene.notes.trim() ? ' · có ghi chú thuyết trình' : '';
  dom.previewCaption.textContent = `${scene.pageLabel} · ${scene.width}×${scene.height} px${notes}`;
  updateSlideNav();
}

function updateSlideThumb(project) {
  if (project.type !== 'slides') return;
  const btn = dom.panel.querySelector(`#slide-pick-${app.slideIndex}`);
  if (!btn) return;
  const slide = project.slides.slides[app.slideIndex];
  if (!slide) return;
  const canvas = btn.querySelector('canvas');
  if (canvas) {
    try {
      renderScene(buildScene(project, app.slideIndex, measurer), canvas, SLIDE_THUMB_SCALE);
    } catch {
      /* bỏ qua */
    }
  }
  const titleText = slide.title || 'Chưa có tiêu đề';
  const excerpt = btn.querySelector('.slide-excerpt');
  if (excerpt) excerpt.textContent = titleText;
}

/* ---------- Danh sách số liệu / luận điểm ---------- */

function currentSchema(project) {
  const idx = project.type === 'slides' ? app.slideIndex : 0;
  const layout = project.type === 'slides' ? project.slides.slides[idx].layout : null;
  return schemaFor(project.type, idx, layout);
}

function addListItem(project, schema, listPath) {
  const block = schema.blocks.find((b) => b.kind === 'list' && b.path === listPath);
  if (!block) return;
  const fullListPath = `${schema.root}.${block.path}`;
  const arr = getByPath(project, fullListPath);
  if (!Array.isArray(arr) || arr.length >= block.max) return;
  arr.push(newListItem(block));
  project.updatedAt = Date.now();
  markDirty();
  renderInspector();
  updatePreview();
  const newIndex = arr.length - 1;
  const target = dom.panel.querySelector(`[data-path="${fullListPath}.${newIndex}.${block.fields[0].key}"]`);
  if (target) {
    target.focus();
    target.scrollIntoView({ block: 'nearest' });
  }
  setStatus(`Đã thêm ${block.itemLabel.toLowerCase()} ${newIndex + 1}.`);
}

function removeListItem(project, schema, listPath, index) {
  const block = schema.blocks.find((b) => b.kind === 'list' && b.path === listPath);
  if (!block) return;
  const fullListPath = `${schema.root}.${block.path}`;
  const arr = getByPath(project, fullListPath);
  if (!Array.isArray(arr) || arr.length <= block.min || !arr[index]) return;
  arr.splice(index, 1);
  project.updatedAt = Date.now();
  markDirty();
  renderInspector();
  updatePreview();
  const title = dom.panel.querySelector(`#list-${idPart(fullListPath)}-title`);
  if (title) {
    title.setAttribute('tabindex', '-1');
    title.focus();
  }
  setStatus(`Đã xóa ${block.itemLabel.toLowerCase()} ${index + 1}. Còn ${arr.length} mục.`);
}

/* ---------- Slide ---------- */

function selectSlide(index) {
  const project = currentProject();
  if (!project || project.type !== 'slides') return;
  const deck = project.slides.slides;
  const i = Math.max(0, Math.min(index, deck.length - 1));
  if (i === app.slideIndex && !app.confirmDeleteSlide) {
    updateSlideNav();
    return;
  }
  app.slideIndex = i;
  app.confirmDeleteSlide = false;
  dom.panel.querySelectorAll('.slide-item').forEach((li) => {
    const active = Number(li.dataset.index) === i;
    li.classList.toggle('is-active', active);
    const pick = li.querySelector('.slide-pick');
    if (pick) {
      if (active) pick.setAttribute('aria-current', 'true');
      else pick.removeAttribute('aria-current');
    }
  });
  refreshFields(project);
  updatePreview();
  setStatus(`Đang sửa slide ${i + 1}: ${(SLIDE_LAYOUTS[deck[i].layout] || SLIDE_LAYOUTS.points).label}.`);
}

function addSlide(project) {
  const deck = project.slides.slides;
  if (deck.length >= COUNTS.slidesMax) return;
  const select = dom.panel.querySelector('#new-slide-layout');
  const layout = select && SLIDE_LAYOUT_ORDER.includes(select.value) ? select.value : 'points';
  deck.push(newSlide(layout, genId('s')));
  app.slideIndex = deck.length - 1;
  app.confirmDeleteSlide = false;
  project.updatedAt = Date.now();
  markDirty();
  renderInspector();
  updatePreview();
  const pick = dom.panel.querySelector(`#slide-pick-${app.slideIndex}`);
  if (pick) {
    pick.focus();
    pick.scrollIntoView({ block: 'nearest' });
  }
  setStatus(`Đã thêm slide ${app.slideIndex + 1}: ${SLIDE_LAYOUTS[layout].label}.`);
}

function moveSlide(project, index, dir) {
  const deck = project.slides.slides;
  const target = index + dir;
  if (!deck[index] || target < 0 || target >= deck.length) return;
  const activeId = deck[app.slideIndex] ? deck[app.slideIndex].id : null;
  [deck[index], deck[target]] = [deck[target], deck[index]];
  project.updatedAt = Date.now();
  app.slideIndex = Math.max(0, deck.findIndex((s) => s.id === activeId));
  app.confirmDeleteSlide = false;
  markDirty();
  renderInspector();
  updatePreview();
  const btn = dom.panel.querySelector(dir < 0 ? `#slide-up-${target}` : `#slide-down-${target}`);
  const pick = dom.panel.querySelector(`#slide-pick-${app.slideIndex}`);
  if (btn && !btn.disabled) btn.focus();
  else if (pick) pick.focus();
  setStatus(`Đã chuyển slide sang vị trí ${target + 1}.`);
}

function deleteSlide(project) {
  const deck = project.slides.slides;
  if (deck.length <= COUNTS.slidesMin) return;
  const removedNo = app.slideIndex + 1;
  deck.splice(app.slideIndex, 1);
  app.slideIndex = Math.min(app.slideIndex, deck.length - 1);
  app.confirmDeleteSlide = false;
  project.updatedAt = Date.now();
  markDirty();
  renderInspector();
  updatePreview();
  const pick = dom.panel.querySelector(`#slide-pick-${app.slideIndex}`);
  if (pick) pick.focus();
  setStatus(`Đã xóa slide ${removedNo}. Còn ${deck.length} slide.`);
}

/* ---------- Xuất tệp ---------- */

function setExportBusy(kind) {
  const entries = [
    ['png', dom.exportPng, 'Xuất PNG'],
    ['pdf', dom.exportPdf, 'Xuất PDF'],
    ['pptx', dom.exportPptx, 'Xuất PPTX']
  ];
  for (const [key, btn, base] of entries) {
    const busy = kind === key;
    const label = btn.querySelector('[data-export-label]');
    btn.disabled = Boolean(kind);
    btn.setAttribute('aria-busy', busy ? 'true' : 'false');
    if (label) label.textContent = busy ? `Đang xuất ${key.toUpperCase()}…` : base;
  }
  dom.exportBar.setAttribute('aria-busy', kind ? 'true' : 'false');
  dom.backBtn.disabled = Boolean(kind);
}

function resultMessage(kind, result) {
  const size = formatBytes(result.bytes);
  if (kind === 'png') return `Đã tải ${result.filename} · ${result.width}×${result.height} px · ${size}.`;
  if (kind === 'pdf') return `Đã tải ${result.filename} · ${result.pages} trang ảnh raster · ${size}.`;
  return `Đã tải ${result.filename} · ${result.pages} slide native kèm ghi chú · ${size}.`;
}

async function handleExport(kind) {
  if (app.busyExport) return;
  const project = currentProject();
  if (!project) return;
  if (kind === 'pptx' && project.type !== 'slides') return;
  const snapshot = JSON.parse(JSON.stringify(project));
  const slideIndex = project.type === 'slides' ? app.slideIndex : 0;
  app.busyExport = kind;
  setExportBusy(kind);
  setExportStatus(BUSY_TEXT[kind] || 'Đang chuẩn bị tệp…', 'busy');
  try {
    let result;
    if (kind === 'png') result = await exportPNG(snapshot, slideIndex);
    else if (kind === 'pdf') result = await exportPDF(snapshot);
    else result = await exportPPTX(snapshot);
    project.status = 'ready';
    project.updatedAt = Date.now();
    app.dirty = true;
    flushSave();
    updateStatusBadge(project);
    setExportStatus(resultMessage(kind, result), 'ok');
  } catch (error) {
    const reason = error && error.message ? error.message : 'lỗi không xác định';
    setExportStatus(`Không xuất được ${kind.toUpperCase()}: ${reason} Hãy thử lại.`, 'error');
  } finally {
    app.busyExport = null;
    setExportBusy(null);
  }
}

/* ---------- Gắn sự kiện ---------- */

function wireEvents() {
  dom.backBtn.addEventListener('click', backToDashboard);
  dom.prevSlide.addEventListener('click', () => {
    if (app.slideIndex > 0) selectSlide(app.slideIndex - 1);
  });
  dom.nextSlide.addEventListener('click', () => {
    const project = currentProject();
    if (project && project.type === 'slides' && app.slideIndex < project.slides.slides.length - 1) {
      selectSlide(app.slideIndex + 1);
    }
  });

  dom.name.addEventListener('input', () => {
    const project = currentProject();
    if (!project) return;
    let value = dom.name.value;
    if (value.length > LIMITS.name) {
      value = value.slice(0, LIMITS.name);
      dom.name.value = value;
    }
    project.name = value;
    project.updatedAt = Date.now();
    markDirty();
  });
  dom.name.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      dom.name.blur();
    }
  });
  dom.name.addEventListener('blur', () => {
    const project = currentProject();
    if (!project) return;
    const clean = clampText(project.name, LIMITS.name, { multiline: false }).slice(0, LIMITS.name) || fallbackName(project);
    if (clean !== project.name) {
      project.name = clean;
      project.updatedAt = Date.now();
      markDirty();
    }
    if (dom.name.value !== clean) dom.name.value = clean;
  });

  dom.themePicker.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-theme]');
    if (!btn) return;
    const project = currentProject();
    if (!project || project.theme === btn.dataset.theme) return;
    project.theme = btn.dataset.theme;
    project.updatedAt = Date.now();
    for (const b of dom.themePicker.querySelectorAll('[data-theme]')) {
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    }
    markDirty();
    updatePreview();
    setStatus(`Đã đổi bảng màu sang ${THEME_META[project.theme].label}.`);
  });

  dom.exportPng.addEventListener('click', () => handleExport('png'));
  dom.exportPdf.addEventListener('click', () => handleExport('pdf'));
  dom.exportPptx.addEventListener('click', () => handleExport('pptx'));

  dom.panel.addEventListener('input', (e) => {
    const target = e.target;
    if (!target || typeof target.matches !== 'function' || !target.matches('[data-path]')) return;
    const project = currentProject();
    if (!project) return;
    const limit = Number(target.dataset.limit) || 100000;
    let value = target.value;
    if (value.length > limit) {
      value = value.slice(0, limit);
      target.value = value;
    }
    setByPath(project, target.dataset.path, value);
    project.updatedAt = Date.now();
    const fieldEl = target.closest('.studio-field');
    if (fieldEl) {
      const counter = fieldEl.querySelector('[data-count-for]');
      if (counter) counter.textContent = String(value.length);
    }
    if (project.type === 'slides') updateSlideThumb(project);
    markDirty();
    updatePreview();
  });

  dom.panel.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const project = currentProject();
    if (!project) return;
    const schema = currentSchema(project);
    const action = btn.dataset.action;
    switch (action) {
      case 'slide-pick':
        selectSlide(Number(btn.dataset.slide));
        break;
      case 'slide-up':
        moveSlide(project, Number(btn.dataset.index), -1);
        break;
      case 'slide-down':
        moveSlide(project, Number(btn.dataset.index), 1);
        break;
      case 'add-slide':
        addSlide(project);
        break;
      case 'slide-delete':
        app.confirmDeleteSlide = true;
        refreshFields(project, '#slide-delete-cancel');
        break;
      case 'slide-delete-cancel':
        app.confirmDeleteSlide = false;
        refreshFields(project, '#slide-delete-btn');
        setStatus('Đã hủy xóa slide.');
        break;
      case 'slide-delete-confirm':
        deleteSlide(project);
        break;
      case 'add-item':
        addListItem(project, schema, btn.dataset.list);
        break;
      case 'remove-item':
        removeListItem(project, schema, btn.dataset.list, Number(btn.dataset.index));
        break;
      default:
        break;
    }
  });

  dom.panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !app.confirmDeleteSlide) return;
    const project = currentProject();
    if (!project) return;
    e.preventDefault();
    app.confirmDeleteSlide = false;
    refreshFields(project, '#slide-delete-btn');
    setStatus('Đã hủy xóa slide.');
  });

  dom.dashboard.addEventListener('click', (e) => {
    const newBtn = e.target.closest('button[data-new]');
    if (newBtn) {
      createNewProject(newBtn.dataset.new);
      return;
    }
    const filterBtn = e.target.closest('button[data-filter]');
    if (filterBtn) setFilter(filterBtn.dataset.filter);
  });

  dom.grid.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const card = btn.closest('.project-card');
    if (!card) return;
    const project = getProject(card.dataset.id);
    if (!project) return;
    const action = btn.dataset.action;
    if (action === 'open') {
      openEditor(project.id);
    } else if (action === 'duplicate') {
      duplicateProjectFlow(project);
    } else if (action === 'rename') {
      setCardMode(card, 'rename');
      const input = card.querySelector('[data-rename-input]');
      if (input) {
        input.value = project.name;
        input.focus();
        input.select();
      }
    } else if (action === 'rename-cancel') {
      setCardMode(card, 'actions');
      focusCardAction(project.id, 'rename');
      setStatus('Đã hủy đổi tên.');
    } else if (action === 'delete') {
      setCardMode(card, 'confirm');
      const cancel = card.querySelector('[data-action="delete-cancel"]');
      if (cancel) cancel.focus();
    } else if (action === 'delete-cancel') {
      setCardMode(card, 'actions');
      focusCardAction(project.id, 'delete');
      setStatus('Đã hủy xóa dự án.');
    } else if (action === 'delete-confirm') {
      deleteProject(project.id);
    }
  });

  dom.grid.addEventListener('submit', (e) => {
    const form = e.target.closest('.rename-form');
    if (!form) return;
    e.preventDefault();
    const card = form.closest('.project-card');
    const project = card ? getProject(card.dataset.id) : null;
    if (!project) return;
    const input = form.querySelector('[data-rename-input]');
    const clean = clampText(input ? input.value : '', LIMITS.name, { multiline: false }).slice(0, LIMITS.name);
    if (!clean) {
      setStatus('Tên dự án không được để trống.');
      if (input) input.focus();
      return;
    }
    if (clean !== project.name) {
      project.name = clean;
      project.updatedAt = Date.now();
      app.dirty = true;
      flushSave();
    }
    renderDashboard();
    focusCardAction(project.id, 'rename');
    const msg = `Đã đổi tên dự án thành “${clean}”.`;
    setDashNotice(msg);
    setStatus(msg);
  });

  dom.grid.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const form = e.target.closest('.rename-form');
    const confirm = e.target.closest('.confirm-row');
    const card = (form || confirm) ? (form || confirm).closest('.project-card') : null;
    if (!card) return;
    e.preventDefault();
    const project = getProject(card.dataset.id);
    setCardMode(card, 'actions');
    if (project) focusCardAction(project.id, form ? 'rename' : 'delete');
    setStatus(form ? 'Đã hủy đổi tên.' : 'Đã hủy xóa dự án.');
  });

  window.addEventListener('pagehide', () => {
    if (app.dirty) flushSave();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && app.dirty) flushSave();
  });
}

/* ---------- Khởi động ---------- */

function cacheDom() {
  dom.app = byId('studio-app');
  dom.fallback = byId('app-fallback');
  dom.banner = byId('storage-banner');
  dom.status = byId('studio-status');
  dom.dashboard = byId('view-dashboard');
  dom.dashCount = byId('dash-count');
  dom.dashNotice = byId('dash-notice');
  dom.newButtons = byId('new-buttons');
  dom.filters = byId('project-filters');
  dom.grid = byId('project-grid');
  dom.empty = byId('dash-empty');
  dom.emptyText = byId('dash-empty-text');
  dom.sampleNote = byId('sample-note');
  dom.editor = byId('view-editor');
  dom.editorHeading = byId('editor-heading');
  dom.backBtn = byId('back-btn');
  dom.name = byId('project-name');
  dom.editorMeta = byId('editor-meta');
  dom.editorStatus = byId('editor-status');
  dom.saveState = byId('save-state');
  dom.themePicker = byId('theme-picker');
  dom.exportBar = byId('export-bar');
  dom.exportPng = byId('export-png');
  dom.exportPdf = byId('export-pdf');
  dom.exportPptx = byId('export-pptx');
  dom.exportHint = byId('export-hint');
  dom.exportStatus = byId('export-status');
  dom.panel = byId('editor-panel');
  dom.canvas = byId('preview-canvas');
  dom.previewCaption = byId('preview-caption');
  dom.slideNav = byId('slide-nav');
  dom.prevSlide = byId('prev-slide');
  dom.nextSlide = byId('next-slide');
  dom.slidePos = byId('slide-pos');
}

async function boot() {
  cacheDom();
  try {
    app.storage = window.localStorage;
  } catch {
    app.storage = null;
  }
  const loaded = loadState(app.storage);
  app.projects = loaded.state.projects;
  app.storageOk = loaded.storageOk;
  app.storageError = loaded.error || null;
  if (app.storageError === 'blocked') app.storageOk = false;
  wireEvents();
  await ensureFonts();
  measurer = makeMeasurer();
  dom.themePicker.replaceChildren(...buildThemePicker());
  dom.app.hidden = false;
  dom.fallback.hidden = true;
  updateStorageBanner();
  renderDashboard();
  if (loaded.seededNow) {
    setStatus(`Đã tạo ${app.projects.length} dự án mẫu Trà Mây (thương hiệu hư cấu) để bạn bắt đầu.`);
  } else {
    setStatus(`Xưởng đã sẵn sàng · ${app.projects.length} dự án.`);
  }
  document.documentElement.dataset.studioReady = '1';
}

boot().catch((error) => {
  console.error('[studio] Không khởi động được xưởng thiết kế:', error);
  const fallback = document.getElementById('app-fallback');
  if (fallback) {
    fallback.hidden = false;
    fallback.textContent =
      'Không khởi động được xưởng thiết kế trong trình duyệt này. Hãy thử Chrome, Edge hoặc Firefox phiên bản mới hơn — hoặc dùng trang Lập brief và Hồ sơ mẫu ở menu.';
  }
});
