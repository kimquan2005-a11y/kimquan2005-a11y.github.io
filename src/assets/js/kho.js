/* AI Graphic Studio — Kho sản phẩm: đọc manifest tĩnh (kho/manifest.json) và vẽ thẻ tải tệp.
   Dữ liệu manifest là nội dung công khai trong repo — vẫn kiểm tra whitelist và chỉ dùng textContent
   (không innerHTML) để không bao giờ chèn HTML từ dữ liệu. */
(function () {
  'use strict';

  var TYPE_LABEL = { poster: 'Poster', infographic: 'Infographic', slides: 'Bài trình bày' };
  var FORMAT_EXT = { PNG: 'png', PDF: 'pdf', PPTX: 'pptx' };
  var MANIFEST_URL = 'kho/manifest.json';

  var state = { items: [], updatedAt: '', filter: 'all', loaded: false };

  var el = {
    grid: document.getElementById('kho-grid'),
    status: document.getElementById('kho-status'),
    error: document.getElementById('kho-error'),
    errorText: document.getElementById('kho-error-text'),
    retry: document.getElementById('kho-retry'),
    filters: document.getElementById('kho-filters'),
    count: document.getElementById('kho-count'),
    updated: document.getElementById('kho-updated'),
    visible: document.getElementById('kho-visible-count'),
    empty: document.getElementById('kho-empty')
  };

  function setText(node, text) {
    if (node) node.textContent = text;
  }

  function formatBytes(bytes) {
    if (!isFinite(bytes) || bytes <= 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1).replace('.', ',') + ' KB';
    return (bytes / 1024 / 1024).toFixed(2).replace('.', ',') + ' MB';
  }

  function formatDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
    if (!m) return '';
    return m[3] + '/' + m[2] + '/' + m[1];
  }

  function isSafePath(value, folder) {
    if (typeof value !== 'string') return false;
    if (!value.startsWith(folder + '/')) return false;
    if (value.indexOf('..') !== -1 || value.indexOf('\\') !== -1) return false;
    return /^[a-z0-9][a-z0-9._/-]*$/i.test(value);
  }

  function isSafeId(value) {
    return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/i.test(value);
  }

  function normalizeManifest(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.items)) {
      throw new Error('manifest-sai-cau-truc');
    }
    var items = [];
    var seenIds = {};
    var seenFiles = {};
    data.items.forEach(function (raw) {
      if (!raw || typeof raw !== 'object') return;
      var format = String(raw.format || '').toUpperCase();
      var ext = FORMAT_EXT[format];
      if (!ext) return;
      if (!Object.prototype.hasOwnProperty.call(TYPE_LABEL, raw.type)) return;
      if (!isSafePath(raw.file, 'files') || !raw.file.toLowerCase().endsWith('.' + ext)) return;
      if (seenFiles[raw.file]) return;
      if (!isSafeId(raw.id)) return;
      var id = raw.id.toLowerCase();
      if (seenIds[id]) return;
      var title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 160) : '';
      if (!title) return;
      var width = Number(raw.width);
      var height = Number(raw.height);
      var bytes = Number(raw.bytes);
      var pages = Number(raw.pages) || 1;
      if (!(width > 0) || !(height > 0) || !(bytes > 0)) return;
      var thumb = isSafePath(raw.thumb, 'thumbs') && /\.(jpe?g|png|webp)$/i.test(raw.thumb) ? raw.thumb : '';
      items.push({
        id: id,
        title: title,
        project: typeof raw.project === 'string' ? raw.project.trim().slice(0, 160) : '',
        type: raw.type,
        format: format,
        file: raw.file,
        thumb: thumb,
        bytes: bytes,
        width: Math.round(width),
        height: Math.round(height),
        pages: Math.max(1, Math.round(pages)),
        createdAt: formatDate(raw.createdAt),
        sample: raw.sample === true,
        note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 200) : ''
      });
      seenIds[id] = true;
      seenFiles[raw.file] = true;
    });
    return { items: items, updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '' };
  }

  function fileNameOf(item) {
    return item.file.slice(item.file.lastIndexOf('/') + 1);
  }

  function metaLine(item) {
    var parts = [item.format, item.width + '×' + item.height + ' px'];
    if (item.format === 'PDF' && item.pages > 1) parts.push(item.pages + ' trang');
    else if (item.format === 'PPTX') parts.push(item.pages + ' slide kèm ghi chú');
    var size = formatBytes(item.bytes);
    if (size) parts.push(size);
    if (item.createdAt) parts.push(item.createdAt);
    return parts.join(' · ');
  }

  function buildCard(item, index) {
    var titleId = 'kho-item-' + item.id;
    var li = document.createElement('li');
    li.className = 'kho-card';
    li.dataset.type = item.type;
    li.dataset.format = item.format;

    var article = document.createElement('article');
    article.className = 'kho-card-inner';
    article.setAttribute('aria-labelledby', titleId);

    var media = document.createElement('div');
    media.className = item.thumb ? 'kho-card-media' : 'kho-card-media kho-card-media--noimg';
    if (item.thumb) {
      var img = document.createElement('img');
      img.src = 'kho/' + item.thumb;
      img.width = 560;
      img.height = Math.max(1, Math.round((560 * item.height) / item.width));
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = 'Xem trước ' + item.title + ' (' + item.type + ', ' + item.format + ')';
      media.appendChild(img);
    }
    var plate = document.createElement('span');
    plate.className = 'kho-plate';
    plate.setAttribute('aria-hidden', 'true');
    plate.textContent = 'PLATE ' + String(index + 1).padStart(2, '0');
    media.appendChild(plate);
    var badge = document.createElement('span');
    badge.className = 'kho-format kho-format--' + item.format.toLowerCase();
    badge.textContent = item.format;
    media.appendChild(badge);

    var body = document.createElement('div');
    body.className = 'kho-card-body';

    var kicker = document.createElement('p');
    kicker.className = 'kho-card-kicker';
    kicker.textContent = TYPE_LABEL[item.type] + (item.sample ? ' · Dự án mẫu' : ' · Tệp đã đưa lên kho');

    var title = document.createElement('h3');
    title.className = 'kho-card-title';
    title.id = titleId;
    title.textContent = item.title;

    var meta = document.createElement('p');
    meta.className = 'kho-card-meta';
    meta.textContent = metaLine(item);

    var name = document.createElement('p');
    name.className = 'kho-card-file';
    var code = document.createElement('code');
    code.textContent = fileNameOf(item);
    name.appendChild(code);

    body.appendChild(kicker);
    body.appendChild(title);
    body.appendChild(meta);

    if (item.note) {
      var note = document.createElement('p');
      note.className = 'kho-card-note';
      note.textContent = item.note;
      body.appendChild(note);
    }
    body.appendChild(name);

    var size = formatBytes(item.bytes);
    var link = document.createElement('a');
    link.className = 'btn btn-primary btn-sm kho-download';
    link.href = 'kho/' + item.file;
    link.setAttribute('download', fileNameOf(item));
    var visibleLabel = 'Tải ' + item.format + (size ? ' · ' + size : '');
    // Tên truy cập phải chứa nguyên văn nhãn nhìn thấy (WCAG 2.5.3) rồi mới thêm tên tệp.
    link.setAttribute('aria-label', visibleLabel + ' — ' + fileNameOf(item));
    var label = document.createElement('span');
    label.textContent = visibleLabel;
    var arrow = document.createElement('span');
    arrow.className = 'btn-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↓';
    link.appendChild(label);
    link.appendChild(arrow);
    body.appendChild(link);

    article.appendChild(media);
    article.appendChild(body);
    li.appendChild(article);
    return li;
  }

  function updateCounts() {
    var counts = { all: state.items.length, poster: 0, infographic: 0, slides: 0 };
    state.items.forEach(function (item) { counts[item.type] += 1; });
    Object.keys(counts).forEach(function (key) {
      var node = document.querySelector('[data-kho-count="' + key + '"]');
      if (node) node.textContent = String(counts[key]);
    });
  }

  function updateVisibleCount() {
    var total = state.items.length;
    var cards = el.grid ? el.grid.children : [];
    var visible = 0;
    for (var i = 0; i < cards.length; i += 1) {
      if (!cards[i].hidden) visible += 1;
    }
    setText(el.visible, visible === total ? total + ' tệp trong kho' : 'Hiển thị ' + visible + ' / ' + total + ' tệp');
    if (el.empty) {
      if (total === 0) {
        el.empty.hidden = false;
        el.empty.textContent = 'Kho đang trống. Hãy mở Xưởng thiết kế, xuất một tệp rồi bấm “Đưa lên kho (công khai)” — hoặc quay lại sau.';
      } else if (visible === 0) {
        el.empty.hidden = false;
        el.empty.textContent = 'Không có tệp nào thuộc loại này. Chọn “Tất cả” để xem toàn bộ kho.';
      } else {
        el.empty.hidden = true;
      }
    }
  }

  function applyFilter(filter) {
    if (!Object.prototype.hasOwnProperty.call(TYPE_LABEL, filter)) filter = 'all';
    state.filter = filter;
    if (el.filters) {
      var buttons = el.filters.querySelectorAll('[data-filter]');
      for (var i = 0; i < buttons.length; i += 1) {
        buttons[i].setAttribute('aria-pressed', buttons[i].dataset.filter === filter ? 'true' : 'false');
      }
    }
    if (el.grid) {
      for (var j = 0; j < el.grid.children.length; j += 1) {
        var card = el.grid.children[j];
        card.hidden = filter !== 'all' && card.dataset.type !== filter;
      }
    }
    updateVisibleCount();
  }

  function render() {
    if (!el.grid) return;
    el.grid.textContent = '';
    var fragment = document.createDocumentFragment();
    state.items.forEach(function (item, index) {
      fragment.appendChild(buildCard(item, index));
    });
    el.grid.appendChild(fragment);
    updateCounts();
    setText(el.count, state.items.length + ' tệp');
    var updated = formatDate(state.updatedAt);
    setText(el.updated, updated || '—');
    if (el.status) el.status.hidden = true;
    if (el.error) el.error.hidden = true;
    applyFilter(state.filter);
    document.documentElement.dataset.khoReady = '1';
    document.documentElement.dataset.khoCount = String(state.items.length);
    if (state.items.length > 0) {
      var evt = new CustomEvent('kho:rendered', { detail: { count: state.items.length } });
      document.dispatchEvent(evt);
    }
  }

  function showError(message) {
    if (el.status) el.status.hidden = true;
    if (el.error) el.error.hidden = false;
    setText(el.errorText, message);
    setText(el.visible, 'Chưa tải được kho');
    setText(el.count, '—');
    setText(el.updated, '—');
  }

  function load() {
    state.loaded = false;
    if (el.error) el.error.hidden = true;
    if (el.status) {
      el.status.hidden = false;
      el.status.textContent = 'Đang tải danh sách tệp…';
    }
    setText(el.visible, 'Đang tải kho…');
    var url = MANIFEST_URL + '?v=' + Date.now();
    fetch(url, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var manifest = normalizeManifest(data);
        state.items = manifest.items;
        state.updatedAt = manifest.updatedAt;
        state.loaded = true;
        render();
      })
      .catch(function (error) {
        var reason = error && error.message === 'manifest-sai-cau-truc'
          ? 'tệp manifest kho sai cấu trúc'
          : 'không đọc được tệp kho/manifest.json';
        showError('Không tải được danh sách kho (' + reason + '). Kiểm tra kết nối rồi thử lại — hoặc tải tệp mẫu ở mục “Sản phẩm trong kho” sau khi tải lại trang.');
      });
  }

  if (el.filters) {
    el.filters.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button[data-filter]') : null;
      if (!btn) return;
      applyFilter(btn.dataset.filter);
    });
  }
  if (el.retry) {
    el.retry.addEventListener('click', load);
  }

  load();
})();
