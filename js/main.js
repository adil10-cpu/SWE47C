/* ==========================================================================
   SWE 47 C — Mobile Magazine Controller
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Theme Persistence (Light / Stitch Dark) ---------- */
  const THEME_KEY = 'swe47c-theme';
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    root.classList.toggle('dark', isDark);
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#050E11' : '#0B253A');
    }
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', isDark ? 'Switch to Light Edition' : 'Switch to Dark Edition');
      const sun = btn.querySelector('.icon-sun');
      const moon = btn.querySelector('.icon-moon');
      if (sun && moon) {
        sun.hidden = !isDark;
        moon.hidden = isDark;
      }
    });
  }

  let initialTheme = root.classList.contains('dark') ? 'dark' : 'light';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      initialTheme = saved;
    }
  } catch (_) {}
  applyTheme(initialTheme);

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = root.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (_) {}
    });
  });

  /* ---------- 2. Cover Background Video Autoplay Helper ---------- */
  const bgVideo = document.getElementById('cover-bg-video');
  if (bgVideo) {
    bgVideo.muted = true;
    const playPromise = bgVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        const resume = () => {
          bgVideo.play().catch(() => {});
          document.removeEventListener('pointerdown', resume);
        };
        document.addEventListener('pointerdown', resume, { once: true });
      });
    }
  }

  /* ---------- 3. Famous Dialogs Auto-Repeater + Touch Swipe (Dashboard) ---------- */
  const quoteCard = document.getElementById('famous-quote-card');
  if (quoteCard) {
    const FAMOUS_DIALOGS = [
      {
        text: '“Ghum dilam asha kori sokale uthe dekhbo online class”',
        author: '— @MD_T_H_Tamim'
      },
      {
        text: '“Amito bolsi class hoite jabo to boli nai”',
        author: '— SWE-47 (Section C)'
      },
      {
        text: '“10 tai class sesh... abr 1 tai lab dilo”',
        author: '— SWE-47 (Section C)'
      },
      {
        text: '“Accha ajk lab final dilam, file submit korlam, but BLC te akhn jeye dekhi due dakhacche”',
        author: '— @mdshifat.n.7'
      },
      {
        text: '“Kobe jani kon sir koy imo te group khulte”',
        author: '— SWE-47 (Section C)'
      }
    ];

    const bodyEl = document.getElementById('quote-body');
    const textEl = document.getElementById('quote-text');
    const authorEl = document.getElementById('quote-author');

    let currentIndex = 0;
    let fadeTimer = null;
    let autoTimer = null;
    let touchStartX = 0;
    let didSwipe = false;

    function showQuote(index) {
      currentIndex = (index + FAMOUS_DIALOGS.length) % FAMOUS_DIALOGS.length;
      const item = FAMOUS_DIALOGS[currentIndex];

      if (bodyEl && !prefersReducedMotion()) {
        clearTimeout(fadeTimer);
        bodyEl.classList.add('is-fading');
        fadeTimer = setTimeout(() => {
          if (textEl) textEl.textContent = item.text;
          if (authorEl) authorEl.textContent = item.author;
          bodyEl.classList.remove('is-fading');
        }, 160);
      } else {
        if (textEl) textEl.textContent = item.text;
        if (authorEl) authorEl.textContent = item.author;
      }
    }

    function stepQuote(delta) {
      showQuote(currentIndex + delta);
    }

    function restartAutoRotate() {
      clearInterval(autoTimer);
      autoTimer = setInterval(() => stepQuote(1), 6000);
    }

    quoteCard.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
      didSwipe = false;
    }, { passive: true });

    quoteCard.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 36) {
        didSwipe = true;
        stepQuote(dx < 0 ? 1 : -1);
        restartAutoRotate();
      }
    }, { passive: true });

    quoteCard.addEventListener('click', () => {
      if (didSwipe) {
        didSwipe = false;
        return;
      }
      stepQuote(1);
      restartAutoRotate();
    });

    quoteCard.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        stepQuote(1);
        restartAutoRotate();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepQuote(-1);
        restartAutoRotate();
      }
    });

    restartAutoRotate();
  }

  /* ---------- 4. Achievements Mobile Filter Chips ---------- */
  const filterBar = document.querySelector('[data-achievement-filters]');
  const achievementsGrid = document.getElementById('achievements-grid');
  if (filterBar && achievementsGrid) {
    const filterButtons = filterBar.querySelectorAll('[data-filter]');
    const storyCards = achievementsGrid.querySelectorAll('[data-category]');

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.dataset.filter;
        filterButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        storyCards.forEach((card) => {
          const matches = selected === 'all' || card.dataset.category === selected;
          card.hidden = !matches;
        });
      });
    });
  }

  /* ---------- 5. Topper Results Segmented Term Switcher ---------- */
  const termTabs = Array.from(document.querySelectorAll('[data-term-tab]'));
  if (termTabs.length > 0) {
    const finalGrid = document.getElementById('term-final');
    const midGrid = document.getElementById('term-midterm');

    function switchTerm(term, moveFocus) {
      if (finalGrid) finalGrid.hidden = term !== 'final';
      if (midGrid) midGrid.hidden = term !== 'midterm';

      termTabs.forEach((tab) => {
        const active = tab.dataset.termTab === term;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.setAttribute('tabindex', active ? '0' : '-1');
        if (active && moveFocus) {
          tab.focus();
        }
      });
    }

    termTabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => switchTerm(tab.dataset.termTab, false));
      tab.addEventListener('keydown', (e) => {
        let targetIdx = null;
        if (e.key === 'ArrowRight') targetIdx = (idx + 1) % termTabs.length;
        else if (e.key === 'ArrowLeft') targetIdx = (idx - 1 + termTabs.length) % termTabs.length;
        else if (e.key === 'Home') targetIdx = 0;
        else if (e.key === 'End') targetIdx = termTabs.length - 1;

        if (targetIdx !== null) {
          e.preventDefault();
          switchTerm(termTabs[targetIdx].dataset.termTab, true);
        }
      });
    });
  }

  /* ---------- 6. Mobile Photo Lightbox (Tap or Swipe Down to Close) ---------- */
  const zoomTriggers = document.querySelectorAll('[data-lightbox-src]');
  if (zoomTriggers.length > 0) {
    const lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.hidden = true;
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-hidden', 'true');
    lightbox.setAttribute('aria-label', 'Full-size photo preview');
    lightbox.innerHTML = `
      <button type="button" class="lightbox__close" aria-label="Close photo preview">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
      <div class="lightbox__dialog">
        <img class="lightbox__img" alt="">
        <p class="lightbox__caption"></p>
      </div>
    `;
    document.body.appendChild(lightbox);

    const lbImg = lightbox.querySelector('.lightbox__img');
    const lbCaption = lightbox.querySelector('.lightbox__caption');
    const lbClose = lightbox.querySelector('.lightbox__close');
    let lastFocused = null;
    let closeTimer = null;
    let touchStartY = 0;

    function openLightbox(src, alt, caption) {
      clearTimeout(closeTimer);
      lastFocused = document.activeElement;
      lbImg.src = src;
      lbImg.alt = alt || '';
      lbCaption.textContent = caption || alt || '';
      lightbox.hidden = false;
      lightbox.setAttribute('aria-hidden', 'false');
      void lightbox.offsetWidth;
      lightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      lbClose.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      clearTimeout(closeTimer);
      const finishClose = () => {
        lightbox.hidden = true;
        lbImg.removeAttribute('src');
      };
      if (prefersReducedMotion()) {
        finishClose();
      } else {
        closeTimer = setTimeout(finishClose, 210);
      }
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    zoomTriggers.forEach((el) => {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', `Inspect photo: ${el.dataset.lightboxCaption || ''}`);
      const open = () => openLightbox(el.dataset.lightboxSrc, el.dataset.lightboxAlt, el.dataset.lightboxCaption);
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });

    lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    lightbox.addEventListener('touchstart', (e) => {
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (e.changedTouches[0].clientY - touchStartY > 70) {
        closeLightbox();
      }
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) {
        closeLightbox();
      }
    });
  }
})();
