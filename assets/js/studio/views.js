/* AI Graphic Studio — bộ dựng DOM cho xưởng thiết kế.
   Chỉ dùng document.createElement / textContent (không innerHTML với dữ liệu người dùng). */

import {
  TYPE_META,
  THEME_ORDER,
  THEME_META,
  STATUS_META,
  SLIDE_LAYOUT_ORDER,
  SLIDE_LAYOUTS,
  COUNTS,
  SAMPLE_LABEL,
  formatStamp,
  totalPages
} from './store.js';
import { schemaFor, getByPath } from './schema.js';

export function appendChildren(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false || child === '') continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
}

/** Tạo phần tử: h('button', { class, text, dataset, attrs, on }, ...con) */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = String(value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'on') {
      for (const [ev, fn] of Object.entries(value)) node.addEventListener(ev, fn);
    } else if (key === 'attrs') {
      for (const [ak, av] of Object.entries(value)) {
        if (av == null || av === false) continue;
        node.setAttribute(ak, av === true ? '' : String(av));
      }
    } else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  appendChildren(node, children);
  return node;
}

export function idPart(path) {
  return String(path).replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/* ---------- Dashboard ---------- */

export function buildProjectCard(project) {
  const meta = TYPE_META[project.type] || TYPE_META.poster;
  const pages = totalPages(project);
  const safeId = `proj-${project.id}`;
  const nameId = `${safeId}-name`;
  const pageLabel = project.type === 'slides' ? `${pages} slide` : '1 trang';

  const thumb = h(
    'div',
    { class: 'project-thumb', dataset: { type: project.type } },
    h('canvas', { class: 'project-thumb-canvas', attrs: { 'aria-hidden': 'true' } }),
    h('span', { class: 'project-format label', text: `${meta.label} · ${meta.ratio}` })
  );

  const tags = h(
    'div',
    { class: 'project-tags' },
    h('span', { class: 'tag tag-status', dataset: { status: project.status }, text: STATUS_META[project.status] || 'Nháp' }),
    h('span', { class: 'tag tag-type', text: `${meta.size} px` }),
    project.sample ? h('span', { class: 'tag tag-sample', text: 'Dự án mẫu · Hư cấu' }) : null
  );

  const actions = h(
    'div',
    { class: 'project-actions' },
    h('button', { class: 'btn btn-primary btn-sm', type: 'button', dataset: { action: 'open' }, text: 'Mở thiết kế' }),
    h('button', { class: 'btn btn-quiet btn-sm', type: 'button', dataset: { action: 'duplicate' }, text: 'Nhân bản' }),
    h('button', { class: 'btn btn-quiet btn-sm', type: 'button', dataset: { action: 'rename' }, text: 'Đổi tên' }),
    h('button', { class: 'btn btn-quiet btn-sm btn-danger', type: 'button', dataset: { action: 'delete' }, text: 'Xóa' })
  );

  const renameInput = h('input', {
    class: 'studio-input',
    type: 'text',
    dataset: { renameInput: '1' },
    attrs: { maxlength: 60, 'aria-label': `Tên mới cho dự án ${project.name}`, autocomplete: 'off' }
  });
  renameInput.value = project.name;
  const renameForm = h(
    'form',
    { class: 'rename-form', hidden: true, attrs: { novalidate: true } },
    renameInput,
    h(
      'div',
      { class: 'confirm-actions' },
      h('button', { class: 'btn btn-primary btn-sm', type: 'submit', text: 'Lưu tên' }),
      h('button', { class: 'btn btn-quiet btn-sm', type: 'button', dataset: { action: 'rename-cancel' }, text: 'Hủy' })
    )
  );

  const confirmRow = h(
    'div',
    { class: 'confirm-row', hidden: true, attrs: { role: 'group', 'aria-label': `Xác nhận xóa dự án ${project.name}` } },
    h('p', { class: 'confirm-text', text: `Xóa “${project.name}”? Thao tác không thể hoàn tác.` }),
    h(
      'div',
      { class: 'confirm-actions' },
      h('button', { class: 'btn btn-danger-solid btn-sm', type: 'button', dataset: { action: 'delete-confirm' }, text: 'Xóa hẳn' }),
      h('button', { class: 'btn btn-quiet btn-sm', type: 'button', dataset: { action: 'delete-cancel' }, text: 'Hủy' })
    )
  );

  const body = h(
    'div',
    { class: 'project-body' },
    tags,
    h('h3', { class: 'project-name', id: nameId }, h('span', { class: 'name-text', text: project.name })),
    project.sample ? h('p', { class: 'project-sample', text: SAMPLE_LABEL }) : null,
    h('p', {
      class: 'project-meta',
      text: `${meta.label} · ${pageLabel} · Cập nhật ${formatStamp(project.updatedAt)}`
    }),
    actions,
    renameForm,
    confirmRow
  );

  return h('article', { class: 'project-card', dataset: { id: project.id }, attrs: { 'aria-labelledby': nameId } }, thumb, body);
}

export function buildThemePicker() {
  return THEME_ORDER.map((theme) => {
    const meta = THEME_META[theme];
    return h(
      'button',
      {
        class: `theme-btn theme-${theme}`,
        type: 'button',
        dataset: { theme },
        attrs: { 'aria-pressed': 'false', title: meta.note }
      },
      h('span', { class: 'theme-dots', attrs: { 'aria-hidden': 'true' } }, h('i'), h('i'), h('i'), h('i')),
      h(
        'span',
        { class: 'theme-text' },
        h('span', { class: 'theme-name', text: meta.label }),
        h('span', { class: 'theme-note', text: meta.note })
      )
    );
  });
}

/* ---------- Trường nhập liệu ---------- */

function fieldControl({ fullPath, id, limit, control, rows, value }) {
  const attrs = {
    id,
    class: 'studio-input',
    dataset: { path: fullPath, limit: String(limit) },
    maxlength: String(limit),
    autocomplete: 'off'
  };
  const node =
    control === 'textarea'
      ? h('textarea', { ...attrs, rows: rows || 2, spellcheck: 'true' })
      : h('input', { ...attrs, type: 'text', spellcheck: 'true' });
  node.value = value == null ? '' : String(value);
  return node;
}

function buildField({ fullPath, label, limit, control = 'input', rows = 0, hint = '', value }) {
  const id = `f-${idPart(fullPath)}`;
  const countId = `c-${idPart(fullPath)}`;
  const hintId = hint ? `h-${idPart(fullPath)}` : null;
  const describedBy = [hintId, countId].filter(Boolean).join(' ');
  const input = fieldControl({ fullPath, id, limit, control, rows, value });
  input.setAttribute('aria-describedby', describedBy);
  return h(
    'div',
    { class: `studio-field studio-field-${control}` },
    h(
      'div',
      { class: 'studio-field-head' },
      h('label', { class: 'studio-label', for: id, text: label }),
      h(
        'span',
        { class: 'studio-count', id: countId, attrs: { 'aria-hidden': 'true' } },
        h('span', { dataset: { countFor: fullPath }, text: String(value == null ? '' : String(value).length) }),
        `/${limit}`
      )
    ),
    input,
    hint ? h('p', { class: 'studio-hint', id: hintId, text: hint }) : null
  );
}

function buildList(project, schema, block) {
  const listPath = `${schema.root}.${block.path}`;
  const listId = idPart(listPath);
  const items = getByPath(project, listPath);
  const arr = Array.isArray(items) ? items : [];
  const wrap = h('section', { class: 'studio-list', attrs: { 'aria-labelledby': `list-${listId}-title` } });
  wrap.append(
    h(
      'div',
      { class: 'studio-list-head' },
      h('h4', { class: 'studio-list-title', id: `list-${listId}-title`, text: `${block.itemLabel} (${arr.length}/${block.max})` }),
      h('p', { class: 'studio-list-hint', text: `Từ ${block.min} đến ${block.max} mục.` })
    )
  );

  arr.forEach((item, index) => {
    const card = h('div', { class: 'item-card', dataset: { list: listPath, index: String(index) } });
    card.append(
      h(
        'div',
        { class: 'item-head' },
        h('p', { class: 'item-title', text: `${block.itemLabel} ${String(index + 1).padStart(2, '0')}` }),
        h('button', {
          class: 'btn btn-quiet btn-sm btn-remove-item',
          type: 'button',
          dataset: { action: 'remove-item', list: block.path, index: String(index) },
          disabled: arr.length <= block.min,
          attrs: { 'aria-label': `Xóa mục ${block.itemLabel.toLowerCase()} ${index + 1}` },
          text: 'Xóa mục'
        })
      )
    );
    for (const f of block.fields) {
      const subPath = `${listPath}.${index}.${f.key}`;
      card.append(
        buildField({
          fullPath: subPath,
          label: f.label,
          limit: f.limit,
          control: f.control,
          rows: f.rows,
          hint: f.hint || '',
          value: getByPath(project, subPath)
        })
      );
    }
    wrap.append(card);
  });

  wrap.append(
    h(
      'div',
      { class: 'studio-list-foot' },
      h('button', {
        class: 'btn btn-outline btn-sm',
        type: 'button',
        dataset: { action: 'add-item', list: block.path },
        disabled: arr.length >= block.max,
        text: block.addLabel
      }),
      arr.length >= block.max ? h('span', { class: 'studio-hint', text: 'Đã đạt số mục tối đa.' }) : null
    )
  );
  return wrap;
}

/* ---------- Editor: slide manager + form ---------- */

export function buildSlideManager(project, activeIndex) {
  const deck = project.slides.slides;
  const total = deck.length;
  const wrap = h('section', { class: 'slide-manager', attrs: { 'aria-labelledby': 'slide-manager-title' } });

  const list = h('ol', { class: 'slide-list' });
  deck.forEach((slide, i) => {
    const layout = SLIDE_LAYOUTS[slide.layout] || SLIDE_LAYOUTS.points;
    const active = i === activeIndex;
    const titleText = slide.title || 'Chưa có tiêu đề';
    const pick = h(
      'button',
      {
        class: 'slide-pick',
        type: 'button',
        id: `slide-pick-${i}`,
        dataset: { action: 'slide-pick', slide: String(i) },
        attrs: { 'aria-current': active ? 'true' : null }
      },
      h('canvas', { class: 'slide-thumb', attrs: { 'aria-hidden': 'true' } }),
      h(
        'span',
        { class: 'slide-info' },
        h('span', { class: 'slide-num label', text: `Slide ${String(i + 1).padStart(2, '0')}` }),
        h('span', { class: 'slide-kind', text: layout.label }),
        h('span', { class: 'slide-excerpt', text: titleText })
      )
    );
    const up = h('button', {
      class: 'icon-btn',
      type: 'button',
      id: `slide-up-${i}`,
      dataset: { action: 'slide-up', index: String(i) },
      disabled: i === 0,
      attrs: { 'aria-label': `Đưa slide ${i + 1} lên trước` }
    });
    const down = h('button', {
      class: 'icon-btn',
      type: 'button',
      id: `slide-down-${i}`,
      dataset: { action: 'slide-down', index: String(i) },
      disabled: i === total - 1,
      attrs: { 'aria-label': `Đưa slide ${i + 1} xuống sau` }
    });
    list.append(
      h(
        'li',
        { class: `slide-item${active ? ' is-active' : ''}`, dataset: { index: String(i) } },
        pick,
        h('div', { class: 'slide-move' }, up, down)
      )
    );
  });

  const select = h('select', {
    class: 'studio-input studio-select',
    id: 'new-slide-layout',
    attrs: { 'aria-label': 'Bố cục slide mới' }
  });
  for (const key of SLIDE_LAYOUT_ORDER) {
    select.append(h('option', { value: key, text: SLIDE_LAYOUTS[key].label }));
  }
  select.value = 'points';

  appendChildren(wrap, [
    h(
      'div',
      { class: 'slide-manager-head' },
      h('h3', { class: 'inspector-title', id: 'slide-manager-title', text: `Slide (${total}/${COUNTS.slidesMax})` }),
      h('p', { class: 'inspector-intro', text: 'Chọn slide để sửa nội dung; dùng nút mũi tên để đổi thứ tự.' })
    ),
    list,
    h(
      'div',
      { class: 'slide-add' },
      select,
      h('button', {
        class: 'btn btn-outline btn-sm',
        type: 'button',
        id: 'add-slide-btn',
        dataset: { action: 'add-slide' },
        disabled: total >= COUNTS.slidesMax,
        text: 'Thêm slide'
      })
    ),
    total >= COUNTS.slidesMax ? h('p', { class: 'studio-hint', text: `Đã đạt tối đa ${COUNTS.slidesMax} slide.` }) : null
  ]);
  return wrap;
}

function buildSlideDanger(project, slideIndex, confirmDeleteSlide) {
  const deck = project.slides.slides;
  const total = deck.length;
  const slide = deck[slideIndex];
  const layout = SLIDE_LAYOUTS[slide.layout] || SLIDE_LAYOUTS.points;
  const wrap = h('div', { class: 'slide-danger' });
  if (total <= COUNTS.slidesMin) {
    wrap.append(
      h('button', { class: 'btn btn-quiet btn-sm btn-danger', type: 'button', id: 'slide-delete-btn', disabled: true, text: 'Xóa slide này' }),
      h('p', { class: 'studio-hint', text: 'Cần giữ ít nhất 1 slide.' })
    );
    return wrap;
  }
  if (!confirmDeleteSlide) {
    wrap.append(h('button', { class: 'btn btn-quiet btn-sm btn-danger', type: 'button', id: 'slide-delete-btn', dataset: { action: 'slide-delete' }, text: 'Xóa slide này' }));
    return wrap;
  }
  wrap.append(
    h(
      'div',
      { class: 'confirm-row confirm-slide', attrs: { role: 'group', 'aria-label': 'Xác nhận xóa slide' } },
      h('p', {
        class: 'confirm-text',
        text: `Xóa slide ${slideIndex + 1} “${slide.title || layout.label}”? Thao tác không thể hoàn tác.`
      }),
      h(
        'div',
        { class: 'confirm-actions' },
        h('button', { class: 'btn btn-danger-solid btn-sm', type: 'button', id: 'slide-delete-confirm', dataset: { action: 'slide-delete-confirm' }, text: 'Xóa hẳn' }),
        h('button', { class: 'btn btn-quiet btn-sm', type: 'button', id: 'slide-delete-cancel', dataset: { action: 'slide-delete-cancel' }, text: 'Hủy' })
      )
    )
  );
  return wrap;
}

export function buildInspectorFields(project, slideIndex, confirmDeleteSlide) {
  const idx = project.type === 'slides' ? slideIndex : 0;
  const layout = project.type === 'slides' ? project.slides.slides[idx].layout : null;
  const schema = schemaFor(project.type, idx, layout);
  const root = h('div', { class: 'inspector-fields', id: 'inspector-fields' });
  root.append(
    h(
      'div',
      { class: 'inspector-head' },
      h('h3', { class: 'inspector-title', id: 'inspector-title', text: schema.title }),
      h('p', { class: 'inspector-intro', text: schema.intro })
    )
  );

  for (const block of schema.blocks) {
    if (block.kind === 'field') {
      const fullPath = `${schema.root}.${block.path}`;
      root.append(
        buildField({
          fullPath,
          label: block.label,
          limit: block.limit,
          control: block.control,
          rows: block.rows,
          hint: block.hint,
          value: getByPath(project, fullPath)
        })
      );
    } else if (block.kind === 'list') {
      root.append(buildList(project, schema, block));
    }
  }

  if (project.type === 'slides') root.append(buildSlideDanger(project, idx, confirmDeleteSlide));
  return root;
}
