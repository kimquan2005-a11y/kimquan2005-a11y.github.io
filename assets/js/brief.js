/* AI Graphic Studio — Brief Builder: chạy hoàn toàn trong trình duyệt.
   Nguyên tắc: chỉ dùng DOM API + textContent cho dữ liệu người dùng, không innerHTML. */
(function () {
  'use strict';

  var form = document.getElementById('brief-form');
  if (!form) return;

  var STORAGE_KEY = 'ags.brief.v1';
  var SAVE_DELAY = 400;

  var previewEl = document.getElementById('brief-preview');
  var completenessText = document.getElementById('completeness-text');
  var completenessBar = document.getElementById('completeness-bar');
  var copyBtn = document.getElementById('copy-brief');
  var downloadBtn = document.getElementById('download-brief');
  var statusEl = document.getElementById('brief-status');
  var errorsEl = document.getElementById('brief-errors');
  var draftStatusEl = document.getElementById('draft-status');
  var fillBtn = document.getElementById('fill-example');
  var resetOpen = document.getElementById('reset-open');
  var resetConfirm = document.getElementById('reset-confirm');
  var resetConfirmBtn = document.getElementById('reset-confirm-btn');
  var resetCancel = document.getElementById('reset-cancel');

  var REQUIRED_ORDER = ['projectName', 'outputs', 'goal', 'audience', 'message'];

  var FIELD_DEFS = {
    projectName: { inputId: 'project-name', errorId: 'err-project-name', message: 'Nhập tên dự án (tối đa 80 ký tự).' },
    goal: { inputId: 'goal', errorId: 'err-goal', message: 'Mô tả mục tiêu chính của dự án.' },
    audience: { inputId: 'audience', errorId: 'err-audience', message: 'Cho biết khách hàng mục tiêu là ai.' },
    message: { inputId: 'message', errorId: 'err-message', message: 'Nhập thông điệp chính bạn muốn truyền tải.' }
  };

  var OUTPUT_ORDER = ['poster', 'banner', 'infographic', 'catalogue', 'identity', 'deck', 'motion'];
  var OUTPUT_LABELS = {
    poster: 'Poster / ấn phẩm chiến dịch',
    banner: 'Banner & mạng xã hội',
    infographic: 'Infographic',
    catalogue: 'Catalogue',
    identity: 'Nhận diện thương hiệu',
    deck: 'Bài trình bày',
    motion: 'Video / chuyển động ngắn'
  };
  var TYPE_LABELS = {
    campaign: 'Chiến dịch ra mắt sản phẩm',
    identity: 'Nhận diện thương hiệu',
    presentation: 'Bài trình bày / báo cáo',
    social: 'Nội dung mạng xã hội',
    print: 'Ấn phẩm / catalogue',
    motion: 'Video ngắn / chuyển động',
    other: 'Khác'
  };
  var TONE_LABELS = {
    editorial: 'Biên tập, trang trọng',
    warm: 'Ấm áp, gần gũi',
    minimal: 'Tối giản, kỹ thuật',
    bright: 'Tươi sáng, trẻ trung',
    unsure: 'Chưa chắc — cần tư vấn'
  };

  var EXAMPLE_DATA = {
    projectName: 'Trà Mây — ra mắt bộ sưu tập 2026 (ví dụ mẫu)',
    brandName: 'Trà Mây (thương hiệu hư cấu)',
    projectType: 'campaign',
    timeline: '3 tuần, kịp ngày khai trương 20/01',
    outputs: ['poster', 'banner', 'infographic', 'catalogue', 'deck'],
    goal: 'Giới thiệu bộ sưu tập trà 2026 đến người uống trà 25–40 tuổi ở đô thị, tăng nhận biết thương hiệu và giải thích rõ quy trình pha trà trong 5 bước.',
    audience: 'Người đi làm 25–40 tuổi ở thành phố, thích trà ngon có nguồn gốc rõ ràng, thường mua online và quan tâm đến câu chuyện thương hiệu.',
    message: 'Sương núi trong từng chén trà — một vùng sương, một vị trà.',
    tone: 'editorial',
    constraints: 'Dùng bảng màu xanh rêu, giấy ấm và clay; không dùng ảnh sản phẩm thật; mọi số liệu thị trường phải ghi rõ là số liệu minh hoạ.',
    references: 'Phong cách biên tập tạp chí in, ảnh đồi chè thật, nhiều khoảng trắng.'
  };

  var submitAttempted = false;
  var saveTimer = null;
  var dirty = false;

  function byId(id) {
    return document.getElementById(id);
  }

  function cleanLine(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function tidy(value) {
    return String(value == null ? '' : value).replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function formatTime(date) {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
  }

  function formatDateLong(date) {
    return pad2(date.getDate()) + '/' + pad2(date.getMonth() + 1) + '/' + date.getFullYear();
  }

  function dateStamp(date) {
    return String(date.getFullYear()) + pad2(date.getMonth() + 1) + pad2(date.getDate());
  }

  /* ---------- Thu thập & đánh giá dữ liệu ---------- */

  function collect() {
    var outputs = [];
    Array.prototype.slice.call(form.querySelectorAll('input[name="outputs"]:checked')).forEach(function (box) {
      outputs.push(box.value);
    });
    outputs.sort(function (a, b) {
      return OUTPUT_ORDER.indexOf(a) - OUTPUT_ORDER.indexOf(b);
    });

    return {
      projectName: cleanLine(byId('project-name').value),
      brandName: cleanLine(byId('brand-name').value),
      projectType: byId('project-type').value,
      timeline: cleanLine(byId('timeline').value),
      outputs: outputs,
      goal: tidy(byId('goal').value),
      audience: tidy(byId('audience').value),
      message: tidy(byId('message').value),
      tone: byId('tone').value,
      constraints: tidy(byId('constraints').value),
      references: cleanLine(byId('references').value)
    };
  }

  function validate(data) {
    var errors = {};
    if (!data.projectName) errors.projectName = FIELD_DEFS.projectName.message;
    if (!data.outputs.length) errors.outputs = 'Chọn ít nhất một đầu ra cần bàn giao.';
    if (!data.goal) errors.goal = FIELD_DEFS.goal.message;
    if (!data.audience) errors.audience = FIELD_DEFS.audience.message;
    if (!data.message) errors.message = FIELD_DEFS.message.message;
    return errors;
  }

  function requiredDone(data) {
    return [
      Boolean(data.projectName),
      data.outputs.length > 0,
      Boolean(data.goal),
      Boolean(data.audience),
      Boolean(data.message)
    ].filter(Boolean).length;
  }

  function isMeaningful(data) {
    return Boolean(
      data.projectName || data.brandName || data.projectType || data.timeline ||
      data.outputs.length || data.goal || data.audience || data.message ||
      data.tone || data.constraints || data.references
    );
  }

  /* ---------- Lỗi & trạng thái ---------- */

  function setStatus(message, isError) {
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.classList.toggle('is-error', Boolean(isError && message));
  }

  function setFieldError(key, show) {
    if (key === 'outputs') {
      var groupError = byId('outputs-error');
      if (groupError) groupError.hidden = !show;
      Array.prototype.slice.call(form.querySelectorAll('input[name="outputs"]')).forEach(function (box) {
        if (show) box.setAttribute('aria-invalid', 'true');
        else box.removeAttribute('aria-invalid');
      });
      return;
    }
    var def = FIELD_DEFS[key];
    if (!def) return;
    var input = byId(def.inputId);
    var errorEl = byId(def.errorId);
    if (errorEl) errorEl.hidden = !show;
    if (input) {
      if (show) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }

  function targetIdFor(key) {
    return key === 'outputs' ? 'output-poster' : FIELD_DEFS[key].inputId;
  }

  function focusField(key) {
    var target = byId(targetIdFor(key));
    if (target && typeof target.focus === 'function') target.focus();
  }

  function renderErrorSummary(errors) {
    if (!errorsEl) return;
    errorsEl.textContent = '';
    var keys = REQUIRED_ORDER.filter(function (key) { return Boolean(errors[key]); });
    if (!keys.length) {
      errorsEl.hidden = true;
      return;
    }
    errorsEl.appendChild(el('strong', null, 'Còn ' + keys.length + ' mục bắt buộc cần hoàn tất:'));
    var list = el('ul');
    keys.forEach(function (key) {
      var li = el('li');
      var link = el('a', null, errors[key]);
      link.href = '#' + targetIdFor(key);
      link.addEventListener('click', function (event) {
        event.preventDefault();
        focusField(key);
      });
      li.appendChild(link);
      list.appendChild(li);
    });
    errorsEl.appendChild(list);
    errorsEl.hidden = false;
  }

  // Đồng bộ lỗi hiển thị; trả về khóa lỗi đầu tiên (hoặc null).
  function syncErrors(errors, moveFocus) {
    REQUIRED_ORDER.forEach(function (key) {
      setFieldError(key, Boolean(errors[key]));
    });
    renderErrorSummary(errors);
    var first = REQUIRED_ORDER.filter(function (key) { return Boolean(errors[key]); })[0] || null;
    if (first && moveFocus) focusField(first);
    return first;
  }

  /* ---------- Bản xem trước ---------- */

  function renderPreview(data, preserveScroll) {
    if (!previewEl) return;
    // Chỉ đọc scrollTop khi người dùng đang sửa form (giữ vị trí tờ brief).
    // Lần vẽ đầu/khôi phục/xóa không đọc layout để tránh forced reflow lớn lúc tải trang.
    var scrollTop = preserveScroll ? previewEl.scrollTop : 0;

    if (!isMeaningful(data)) {
      previewEl.textContent = '';
      var empty = el('div', 'preview-empty');
      empty.appendChild(el('strong', null, 'Brief đang trống.'));
      empty.appendChild(el('span', null, 'Điền 5 mục bắt buộc — tên dự án, ít nhất một đầu ra, mục tiêu, khách hàng mục tiêu và thông điệp chính — để xem tờ brief hoàn chỉnh tại đây.'));
      previewEl.appendChild(empty);
      return;
    }

    var frag = document.createDocumentFragment();

    var head = el('div', 'preview-sheet-head');
    head.appendChild(el('p', 'preview-kicker', 'Brief dự án · AI Graphic Studio'));
    head.appendChild(el('p', 'preview-sheet-title', data.projectName || 'Chưa đặt tên dự án'));
    frag.appendChild(head);

    // Thông tin tùy chọn
    var contextLines = [];
    if (data.brandName) contextLines.push('Thương hiệu: ' + data.brandName);
    if (data.projectType) contextLines.push('Loại dự án: ' + (TYPE_LABELS[data.projectType] || data.projectType));
    if (data.tone) contextLines.push('Phong cách: ' + (TONE_LABELS[data.tone] || data.tone));
    if (data.timeline) contextLines.push('Mốc thời gian: ' + data.timeline);
    if (contextLines.length) {
      var contextBlock = el('div', 'preview-block');
      contextBlock.appendChild(el('h3', null, 'Thông tin dự án'));
      contextBlock.appendChild(el('p', null, contextLines.join('\n')));
      frag.appendChild(contextBlock);
    }

    // Đầu ra
    var outputBlock = el('div', 'preview-block');
    outputBlock.appendChild(el('h3', null, 'Đầu ra cần bàn giao'));
    if (data.outputs.length) {
      var tags = el('ul', 'preview-tags');
      data.outputs.forEach(function (value) {
        tags.appendChild(el('li', null, OUTPUT_LABELS[value] || value));
      });
      outputBlock.appendChild(tags);
    } else {
      outputBlock.appendChild(el('span', 'preview-missing', 'Chưa chọn — mục bắt buộc.'));
    }
    frag.appendChild(outputBlock);

    function appendTextBlock(title, value, missingText) {
      var block = el('div', 'preview-block');
      block.appendChild(el('h3', null, title));
      if (value) block.appendChild(el('p', null, value));
      else block.appendChild(el('span', 'preview-missing', missingText));
      frag.appendChild(block);
    }

    appendTextBlock('Mục tiêu chính', data.goal, 'Chưa điền — mục bắt buộc.');
    appendTextBlock('Khách hàng mục tiêu', data.audience, 'Chưa điền — mục bắt buộc.');
    appendTextBlock('Thông điệp chính', data.message, 'Chưa điền — mục bắt buộc.');

    if (data.constraints || data.references) {
      var extraLines = [];
      if (data.constraints) extraLines.push('Ràng buộc: ' + data.constraints);
      if (data.references) extraLines.push('Tham chiếu: ' + data.references);
      var extraBlock = el('div', 'preview-block');
      extraBlock.appendChild(el('h3', null, 'Ràng buộc & tham chiếu'));
      extraBlock.appendChild(el('p', null, extraLines.join('\n')));
      frag.appendChild(extraBlock);
    }

    var foot = el('div', 'preview-sheet-foot');
    foot.appendChild(el('span', null, 'Bản nháp cục bộ · Lưu trên máy bạn'));
    foot.appendChild(el('span', null, requiredDone(data) + '/5 mục bắt buộc'));
    frag.appendChild(foot);

    previewEl.textContent = '';
    previewEl.appendChild(frag);
    if (preserveScroll) previewEl.scrollTop = scrollTop;
  }

  function updateMeter(data) {
    var done = requiredDone(data);
    if (completenessText) completenessText.textContent = done + '/5 mục bắt buộc';
    if (completenessBar) {
      completenessBar.setAttribute('aria-valuenow', String(done));
      completenessBar.setAttribute('aria-valuetext', done + ' trên 5 mục bắt buộc');
      var fill = completenessBar.querySelector('span');
      if (fill) fill.style.width = (done / 5 * 100) + '%';
    }
  }

  function updateActions(data) {
    var ready = requiredDone(data) === 5;
    if (copyBtn) copyBtn.disabled = !ready;
    if (downloadBtn) downloadBtn.disabled = !ready;
  }

  function update(preserveScroll) {
    var data = collect();
    renderPreview(data, Boolean(preserveScroll));
    updateMeter(data);
    updateActions(data);
    return data;
  }

  /* ---------- Xuất văn bản ---------- */

  function buildText(data) {
    var lines = [];
    lines.push('BRIEF DỰ ÁN — AI GRAPHIC STUDIO');
    lines.push('Ngày tạo: ' + formatDateLong(new Date()));
    lines.push('');
    lines.push('Tên dự án: ' + data.projectName);
    if (data.brandName) lines.push('Thương hiệu / tổ chức: ' + data.brandName);
    if (data.projectType) lines.push('Loại dự án: ' + (TYPE_LABELS[data.projectType] || data.projectType));
    if (data.timeline) lines.push('Mốc thời gian mong muốn: ' + data.timeline);
    if (data.tone) lines.push('Phong cách mong muốn: ' + (TONE_LABELS[data.tone] || data.tone));
    lines.push('');
    lines.push('ĐẦU RA CẦN BÀN GIAO');
    data.outputs.forEach(function (value) {
      lines.push('- ' + (OUTPUT_LABELS[value] || value));
    });
    lines.push('');
    lines.push('MỤC TIÊU CHÍNH');
    lines.push(data.goal);
    lines.push('');
    lines.push('KHÁCH HÀNG MỤC TIÊU');
    lines.push(data.audience);
    lines.push('');
    lines.push('THÔNG ĐIỆP CHÍNH');
    lines.push(data.message);
    if (data.constraints || data.references) {
      lines.push('');
      lines.push('RÀNG BUỘC & THAM CHIẾU');
      if (data.constraints) lines.push('Ràng buộc: ' + data.constraints);
      if (data.references) lines.push('Tham chiếu: ' + data.references);
    }
    lines.push('');
    lines.push('---');
    lines.push('Tạo bằng Brief Builder của AI Graphic Studio (chạy trong trình duyệt, dữ liệu không được gửi đi đâu).');
    if (data.projectName.indexOf('ví dụ mẫu') !== -1 || data.brandName.indexOf('hư cấu') !== -1) {
      lines.push('Ghi chú: nội dung đánh dấu ví dụ mẫu/hư cấu chỉ dùng để minh hoạ, không phải dữ liệu thật.');
    }
    return lines.join('\n') + '\n';
  }

  function slugify(value) {
    var s = String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (s.length > 40) s = s.slice(0, 40).replace(/-+$/g, '');
    return s || 'du-an';
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  function downloadText(text, filename) {
    try {
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      return true;
    } catch (err) {
      return false;
    }
  }

  /* ---------- Lưu nháp localStorage ---------- */

  function showDraftNote(text) {
    if (!draftStatusEl) return;
    draftStatusEl.textContent = text;
    draftStatusEl.hidden = false;
  }

  function hideDraftNote() {
    if (!draftStatusEl) return;
    draftStatusEl.hidden = true;
    draftStatusEl.textContent = 'Bản nháp được lưu trên máy bạn';
  }

  function saveDraft(data) {
    if (!isMeaningful(data)) {
      removeDraft();
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 1,
        savedAt: new Date().toISOString(),
        data: data
      }));
      dirty = false;
      showDraftNote('Đã lưu nháp trên máy bạn lúc ' + formatTime(new Date()));
    } catch (err) {
      dirty = false;
      showDraftNote('Không lưu được nháp: trình duyệt đang chặn localStorage.');
    }
  }

  function removeDraft() {
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    dirty = false;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      /* localStorage bị chặn — không có gì để xóa. */
    }
    hideDraftNote();
  }

  function loadDraft() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== 1 || !parsed.data || typeof parsed.data !== 'object') return null;
      if (!isMeaningful(parsed.data)) return null;
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function scheduleSave() {
    dirty = true;
    if (saveTimer !== null) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      saveTimer = null;
      saveDraft(collect());
    }, SAVE_DELAY);
  }

  function flushSave() {
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
      saveDraft(collect());
    } else if (dirty) {
      saveDraft(collect());
    }
  }

  /* ---------- Đổ dữ liệu vào form ---------- */

  function setInputValue(id, value) {
    var input = byId(id);
    if (input) input.value = value == null ? '' : String(value);
  }

  function setSelectValue(id, value) {
    var select = byId(id);
    if (!select) return;
    var wanted = value == null ? '' : String(value);
    var exists = Array.prototype.some.call(select.options, function (option) {
      return option.value === wanted;
    });
    select.value = exists ? wanted : '';
  }

  function applyData(data) {
    setInputValue('project-name', data.projectName);
    setInputValue('brand-name', data.brandName);
    setSelectValue('project-type', data.projectType);
    setInputValue('timeline', data.timeline);
    setInputValue('goal', data.goal);
    setInputValue('audience', data.audience);
    setInputValue('message', data.message);
    setSelectValue('tone', data.tone);
    setInputValue('constraints', data.constraints);
    setInputValue('references', data.references);

    var selected = Array.isArray(data.outputs) ? data.outputs : [];
    Array.prototype.slice.call(form.querySelectorAll('input[name="outputs"]')).forEach(function (box) {
      box.checked = selected.indexOf(box.value) !== -1;
    });
  }

  /* ---------- Sự kiện form ---------- */

  function handleEdit() {
    var data = update(true);
    setStatus('');
    if (submitAttempted) {
      var errors = validate(data);
      syncErrors(errors, false);
      if (!Object.keys(errors).length) submitAttempted = false;
    }
    scheduleSave();
  }

  form.addEventListener('input', handleEdit);
  form.addEventListener('change', handleEdit);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    submitAttempted = true;
    var data = collect();
    var errors = validate(data);
    var first = syncErrors(errors, false);

    if (first) {
      var count = Object.keys(errors).length;
      setStatus('Brief còn ' + count + ' mục bắt buộc chưa hoàn tất. Kiểm tra danh sách lỗi phía trên biểu mẫu.', true);
      focusField(first);
      return;
    }

    submitAttempted = false;
    setStatus('Brief đã đủ 5/5 mục bắt buộc. Bạn có thể sao chép hoặc tải tệp .txt.', false);
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    saveDraft(data);
  });

  /* ---------- Điền ví dụ ---------- */

  if (fillBtn) {
    fillBtn.addEventListener('click', function () {
      closeReset(false);
      submitAttempted = false;
      applyData(EXAMPLE_DATA);
      syncErrors({}, false);
      var data = update();
      if (saveTimer !== null) {
        window.clearTimeout(saveTimer);
        saveTimer = null;
      }
      saveDraft(data);
      setStatus('Đã điền ví dụ mẫu Trà Mây — dữ liệu hư cấu, bạn có thể sửa lại tùy ý. Bản nháp đã được lưu trên máy.', false);
    });
  }

  /* ---------- Sao chép / tải tệp ---------- */

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var data = collect();
      if (requiredDone(data) !== 5) return;
      var text = buildText(data);

      function finish(ok) {
        if (ok) setStatus('Đã sao chép toàn bộ brief vào bộ nhớ tạm.', false);
        else setStatus('Không sao chép tự động được. Hãy bôi đen nội dung trong tờ brief để sao chép thủ công.', true);
      }

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () { finish(true); },
          function () { finish(legacyCopy(text)); }
        );
      } else {
        finish(legacyCopy(text));
      }
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener('click', function () {
      var data = collect();
      if (requiredDone(data) !== 5) return;
      var filename = 'brief-' + slugify(data.projectName) + '-' + dateStamp(new Date()) + '.txt';
      var ok = downloadText(buildText(data), filename);
      if (ok) setStatus('Đã tạo tệp ' + filename + ' để tải xuống.', false);
      else setStatus('Không tạo được tệp tải xuống trong trình duyệt này. Bạn có thể dùng nút Sao chép brief.', true);
    });
  }

  /* ---------- Xóa toàn bộ (2 bước nội tuyến) ---------- */

  function closeReset(restoreFocus) {
    if (!resetConfirm || !resetOpen) return;
    resetConfirm.hidden = true;
    resetOpen.setAttribute('aria-expanded', 'false');
    if (restoreFocus) resetOpen.focus();
  }

  if (resetOpen && resetConfirm && resetConfirmBtn && resetCancel) {
    resetOpen.addEventListener('click', function () {
      resetConfirm.hidden = false;
      resetOpen.setAttribute('aria-expanded', 'true');
      resetConfirmBtn.focus();
    });

    resetCancel.addEventListener('click', function () {
      closeReset(true);
    });

    resetConfirmBtn.addEventListener('click', function () {
      if (saveTimer !== null) {
        window.clearTimeout(saveTimer);
        saveTimer = null;
      }
      form.reset();
      submitAttempted = false;
      dirty = false;
      syncErrors({}, false);
      removeDraft();
      update();
      closeReset(false);
      setStatus('Đã xóa toàn bộ nội dung và bản nháp lưu trên máy.', false);
      var first = byId('project-name');
      if (first) first.focus();
    });
  }

  /* ---------- Khởi tạo ---------- */

  var saved = loadDraft();
  if (saved) {
    applyData(saved.data);
    update();
    var savedDate = new Date(saved.savedAt);
    var when = isNaN(savedDate.getTime()) ? '' : ' lúc ' + formatTime(savedDate);
    showDraftNote('Đã khôi phục bản nháp lưu trên máy bạn' + when);
    setStatus('Đã khôi phục bản nháp đã lưu trên máy bạn. Bạn có thể tiếp tục chỉnh sửa.', false);
  } else {
    update();
  }

  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushSave();
  });
})();
