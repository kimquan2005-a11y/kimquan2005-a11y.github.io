/* AI Graphic Studio — hành vi dùng chung: menu mobile, tab, dải định dạng, reveal, năm hiện tại. */
(function () {
  'use strict';

  var docEl = document.documentElement;

  /* ---------- Năm hiện tại ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- Menu mobile (drawer + focus trap) ---------- */
  var nav = document.getElementById('site-nav');
  var navToggle = document.querySelector('.nav-toggle');
  var desktopQuery = window.matchMedia('(min-width: 1081px)');
  var lastFocusBeforeMenu = null;

  function menuIsOpen() {
    return docEl.classList.contains('nav-open');
  }

  function navFocusables() {
    if (!nav) return [];
    return Array.prototype.slice.call(nav.querySelectorAll('a[href], button:not([disabled])'));
  }

  function setMenu(open, restoreFocus) {
    if (!nav || !navToggle) return;
    if (open === menuIsOpen()) return;

    if (open) {
      lastFocusBeforeMenu = document.activeElement;
      docEl.classList.add('nav-open');
      navToggle.setAttribute('aria-expanded', 'true');
      navToggle.setAttribute('aria-label', 'Đóng menu');
      var first = navFocusables()[0];
      if (first) first.focus();
    } else {
      docEl.classList.remove('nav-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Mở menu');
      if (restoreFocus !== false) {
        var target = lastFocusBeforeMenu && typeof lastFocusBeforeMenu.focus === 'function' && document.contains(lastFocusBeforeMenu)
          ? lastFocusBeforeMenu
          : navToggle;
        target.focus();
      }
    }
  }

  if (nav && navToggle) {
    navToggle.addEventListener('click', function () {
      setMenu(!menuIsOpen(), true);
    });

    nav.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a[href]') : null;
      if (link && menuIsOpen()) setMenu(false, false);
    });

    document.addEventListener('keydown', function (event) {
      if (!menuIsOpen()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenu(false, true);
        return;
      }
      if (event.key !== 'Tab') return;

      // Thứ tự DOM: các link trong nav, rồi tới nút toggle (đóng menu).
      var list = navFocusables().concat([navToggle]);
      var first = list[0];
      var last = list[list.length - 1];
      var active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !list.includes(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    });

    var onBreakpointChange = function (event) {
      if (event.matches && menuIsOpen()) setMenu(false, false);
    };
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', onBreakpointChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(onBreakpointChange);
    }
  }

  /* ---------- Tab năng lực (ARIA tabs, roving tabindex) ---------- */
  var tabLists = document.querySelectorAll('[role="tablist"]');
  tabLists.forEach(function (tabList) {
    var tabs = Array.prototype.slice.call(tabList.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function panelFor(tab) {
      var id = tab.getAttribute('aria-controls');
      return id ? document.getElementById(id) : null;
    }

    function selectTab(tab, moveFocus) {
      tabs.forEach(function (t) {
        var selected = t === tab;
        t.setAttribute('aria-selected', selected ? 'true' : 'false');
        t.tabIndex = selected ? 0 : -1;
        var panel = panelFor(t);
        if (panel) panel.hidden = !selected;
      });
      if (moveFocus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        selectTab(tab, false);
      });

      tab.addEventListener('keydown', function (event) {
        var next = null;
        switch (event.key) {
          case 'ArrowRight':
          case 'ArrowDown':
            next = tabs[(index + 1) % tabs.length];
            break;
          case 'ArrowLeft':
          case 'ArrowUp':
            next = tabs[(index - 1 + tabs.length) % tabs.length];
            break;
          case 'Home':
            next = tabs[0];
            break;
          case 'End':
            next = tabs[tabs.length - 1];
            break;
          default:
            return;
        }
        event.preventDefault();
        selectTab(next, true);
      });
    });
  });

  /* ---------- Dải định dạng: tạm dừng / tiếp tục + tôn trọng reduced motion ---------- */
  var band = document.getElementById('format-band');
  var bandToggle = document.getElementById('marquee-toggle');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (band && bandToggle) {
    var toggleText = bandToggle.querySelector('[data-toggle-text]');

    function setBandPaused(paused) {
      band.classList.toggle('is-paused', paused);
      bandToggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
      if (toggleText) toggleText.textContent = paused ? 'Tiếp tục' : 'Tạm dừng';
      bandToggle.setAttribute('aria-label', paused
        ? 'Tiếp tục chuyển động của dải định dạng'
        : 'Tạm dừng chuyển động của dải định dạng');
    }

    function syncReducedMotion() {
      if (reduceMotion.matches) {
        bandToggle.disabled = true;
        setBandPaused(true);
      } else {
        bandToggle.disabled = false;
        setBandPaused(false);
      }
    }

    bandToggle.addEventListener('click', function () {
      setBandPaused(!band.classList.contains('is-paused'));
    });

    syncReducedMotion();
    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', syncReducedMotion);
    }
  }

  /* ---------- Reveal khi cuộn (chỉ khi có phần tử .reveal) ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (revealEls.length) {
    var showAll = function () {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
    };

    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      showAll();
    } else {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

      document.querySelectorAll('.reveal-group').forEach(function (group) {
        Array.prototype.slice.call(group.querySelectorAll('.reveal')).forEach(function (el, i) {
          el.style.setProperty('--reveal-delay', Math.min(i, 4) * 55 + 'ms');
        });
      });

      revealEls.forEach(function (el) {
        observer.observe(el);
      });

      if (typeof reduceMotion.addEventListener === 'function') {
        reduceMotion.addEventListener('change', function (event) {
          if (event.matches) showAll();
        });
      }
    }
  }
})();
