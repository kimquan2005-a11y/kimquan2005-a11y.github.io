/* AI Graphic Studio — Hồ sơ mẫu: lọc theo nhóm + dialog xem chi tiết (11 mẫu ảnh, 1 mẫu video). */
(function () {
  'use strict';

  var grid = document.getElementById('archive-grid');
  if (!grid) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll('.work-card'));
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn[data-filter]'));
  var countEl = document.getElementById('archive-count');
  var emptyEl = document.getElementById('archive-empty');
  var dialog = document.getElementById('work-dialog');
  var dialogContent = document.getElementById('work-dialog-content');
  var dialogCloseBtn = dialog ? dialog.querySelector('[data-dialog-close]') : null;
  var lastOpener = null;

  var FILTER_NAMES = {
    all: 'tất cả',
    print: 'ấn phẩm',
    deck: 'trình bày',
    motion: 'chuyển động',
    identity: 'nhận diện'
  };

  function countFor(filter) {
    if (filter === 'all') return cards.length;
    return cards.filter(function (card) {
      return card.getAttribute('data-category') === filter;
    }).length;
  }

  // Đồng bộ số đếm trên nút lọc với số thẻ thật có trong DOM.
  filterButtons.forEach(function (btn) {
    var badge = btn.querySelector('.count');
    if (badge) badge.textContent = String(countFor(btn.getAttribute('data-filter')));
  });

  function applyFilter(filter) {
    if (!Object.prototype.hasOwnProperty.call(FILTER_NAMES, filter)) filter = 'all';

    var shown = 0;
    cards.forEach(function (card) {
      var visible = filter === 'all' || card.getAttribute('data-category') === filter;
      card.hidden = !visible;
      if (visible) shown += 1;
    });

    filterButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-filter') === filter ? 'true' : 'false');
    });

    if (countEl) {
      countEl.textContent = filter === 'all'
        ? 'Đang hiển thị ' + shown + '/' + cards.length + ' mẫu'
        : 'Đang hiển thị ' + shown + '/' + cards.length + ' mẫu · nhóm ' + FILTER_NAMES[filter];
    }
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  function stopVideos() {
    if (!dialogContent) return;
    Array.prototype.slice.call(dialogContent.querySelectorAll('video')).forEach(function (video) {
      try {
        video.pause();
        video.currentTime = 0;
      } catch (err) {
        /* Trình duyệt không cho đặt currentTime khi chưa có metadata — bỏ qua. */
      }
    });
  }

  function openWork(workId, opener) {
    if (!dialog || !dialogContent || typeof dialog.showModal !== 'function') return;
    var tpl = document.getElementById('work-tpl-' + workId);
    if (!tpl) return;

    lastOpener = opener || null;
    dialogContent.textContent = '';
    dialogContent.appendChild(tpl.content.cloneNode(true));

    document.documentElement.classList.add('dialog-open');
    dialog.showModal();
    if (dialogCloseBtn) dialogCloseBtn.focus();
  }

  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      openWork(card.getAttribute('data-work'), card);
    });
  });

  if (dialog) {
    if (dialogCloseBtn) {
      dialogCloseBtn.addEventListener('click', function () {
        dialog.close();
      });
    }

    // Bẫy focus chủ động trong dialog (bổ trợ cho focus trap của <dialog> native, ổn định trên mọi trình duyệt).
    function dialogFocusables() {
      if (!dialog) return [];
      return Array.prototype.slice.call(dialog.querySelectorAll(
        'a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])'
      )).filter(function (el) {
        return !el.hidden && el.getClientRects().length > 0;
      });
    }

    dialog.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      var list = dialogFocusables();
      if (!list.length) {
        event.preventDefault();
        return;
      }
      var first = list[0];
      var last = list[list.length - 1];
      var active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    });

    // Bấm ra vùng nền tối (chính phần tử dialog, ngoài .dialog-shell) để đóng.
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });

    // Esc do trình duyệt phát 'cancel' rồi 'close'; dọn dẹp và trả focus ở sự kiện 'close'.
    dialog.addEventListener('close', function () {
      document.documentElement.classList.remove('dialog-open');
      stopVideos();
      if (dialogContent) dialogContent.textContent = '';
      var target = lastOpener && document.contains(lastOpener) ? lastOpener : null;
      lastOpener = null;
      if (target && typeof target.focus === 'function') target.focus();
    });
  }

  // Khởi tạo theo nút đang được chọn trong HTML.
  var initial = filterButtons.filter(function (btn) {
    return btn.getAttribute('aria-pressed') === 'true';
  })[0];
  applyFilter(initial ? initial.getAttribute('data-filter') : 'all');
})();
