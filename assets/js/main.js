(function () {
  'use strict';

  function initAutomaticMediaCards() {
    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var photoCards = Array.prototype.slice.call(document.querySelectorAll('.sub-card'));
    var videoCards = Array.prototype.slice.call(document.querySelectorAll('.video-item'));

    photoCards.forEach(function (card, cardIndex) {
      var image = card.querySelector('.sub-card-image-wrap img');
      var grid = card.closest('.sub-grid');
      if (!image || !grid) return;

      var images = Array.prototype.slice.call(grid.querySelectorAll('.sub-card .sub-card-image-wrap img'));
      var uniqueImages = images.filter(function (item, index) {
        return item.src && images.findIndex(function (candidate) { return candidate.src === item.src; }) === index;
      });
      if (uniqueImages.length < 2) return;

      var sourceIndex = uniqueImages.indexOf(image);
      var timer = null;
      var inView = false;

      function showNext() {
        sourceIndex = (sourceIndex + 1) % uniqueImages.length;
        var next = uniqueImages[sourceIndex];
        image.src = next.src;
        image.alt = next.alt || image.alt;
        card.classList.remove('media-swap');
        void image.offsetWidth;
        card.classList.add('media-swap');
      }

      function schedule() {
        window.clearTimeout(timer);
        if (!inView || motionQuery.matches) return;
        timer = window.setTimeout(function () {
          showNext();
          schedule();
        }, 5200 + ((cardIndex % 3) * 700));
      }

      card.classList.add('automatic-media-card');
      var initialRect = card.getBoundingClientRect();
      inView = initialRect.top < window.innerHeight && initialRect.bottom > 0;
      schedule();
      if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
          inView = entries.some(function (entry) { return entry.isIntersecting; });
          schedule();
        }, { threshold: 0.25 });
        observer.observe(card);
      } else {
        inView = true;
        schedule();
      }
      document.addEventListener('visibilitychange', schedule);
      motionQuery.addEventListener('change', schedule);
    });

    videoCards.forEach(function (card, cardIndex) {
      var video = card.querySelector('.video-container video');
      var grid = card.closest('.video-grid');
      if (!video || !grid) return;

      video.muted = true;
      video.loop = false;
      video.playsInline = true;
      video.setAttribute('playsinline', '');

      var sources = Array.prototype.slice.call(grid.querySelectorAll('.video-item .video-container video'));
      var uniqueSources = sources.filter(function (item, index) {
        var source = item.querySelector('source');
        return source && source.src && sources.findIndex(function (candidate) {
          var candidateSource = candidate.querySelector('source');
          return candidateSource && candidateSource.src === source.src;
        }) === index;
      });
      if (uniqueSources.length < 2) return;

      var sourceIndex = uniqueSources.indexOf(video);
      var inView = false;
      var timer = null;
      var startTimer = null;
      var manualMode = false;

      function loadNext() {
        sourceIndex = (sourceIndex + 1) % uniqueSources.length;
        var source = uniqueSources[sourceIndex].querySelector('source');
        var activeSource = video.querySelector('source');
        if (!source || !activeSource) return;
        activeSource.src = source.src;
        activeSource.type = source.type;
        video.load();
      }

      function playInView() {
        if (manualMode || !inView || motionQuery.matches) {
          video.pause();
          return;
        }
        window.clearTimeout(startTimer);
        startTimer = window.setTimeout(function () {
          if (inView && !motionQuery.matches) {
            video.play().catch(function () {});
          }
        }, 1400);
      }

      function schedule() {
        window.clearTimeout(timer);
        if (manualMode || !inView || motionQuery.matches) {
          video.pause();
          return;
        }
        timer = window.setTimeout(function () {
          loadNext();
          playInView();
          schedule();
        }, 12000 + ((cardIndex % 4) * 450));
      }

      card.classList.add('automatic-media-card');
      var initialRect = card.getBoundingClientRect();
      inView = initialRect.top < window.innerHeight && initialRect.bottom > 0;
      playInView();
      schedule();
      if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
          inView = entries.some(function (entry) { return entry.isIntersecting; });
          window.clearTimeout(startTimer);
          playInView();
          schedule();
        }, { threshold: 0.35 });
        observer.observe(card);
      } else {
        inView = true;
        playInView();
        schedule();
      }
      video.addEventListener('pointerdown', function () {
        manualMode = true;
        window.clearTimeout(timer);
        window.clearTimeout(startTimer);
      });
      video.addEventListener('keydown', function () {
        manualMode = true;
        window.clearTimeout(timer);
        window.clearTimeout(startTimer);
      });
      video.addEventListener('ended', function () {
        if (manualMode) return;
        loadNext();
        playInView();
        schedule();
      });
      document.addEventListener('visibilitychange', function () {
        playInView();
        schedule();
      });
      motionQuery.addEventListener('change', function () {
        playInView();
        schedule();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAutomaticMediaCards);
  } else {
    initAutomaticMediaCards();
  }

  // ─── Performance Mode Detection ───
  (function () {
    var isLowEnd = /Android 4\.|Android 5\.|iPhone OS 9|iPhone OS 10/i.test(navigator.userAgent);
    var hasLowMemory = navigator.deviceMemory && navigator.deviceMemory < 4;
    var prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var isMobile = 'ontouchstart' in window;
    var noBackdrop = !(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'blur(10px)'));

    if (isLowEnd || hasLowMemory || prefersReduced || (isMobile && noBackdrop)) {
      document.documentElement.classList.add('performance-mode');
    }

    if (prefersReduced || isLowEnd) {
      document.documentElement.classList.add('reduced-animation');
    }
  })();

  // ─── Navbar scroll effect ───
  var navbar = document.querySelector('.navbar');
  var navLinksContainer = document.querySelector('.nav-links');
  var hamburger = document.querySelector('.hamburger');
  var scrollContainer = document.querySelector('.scroll-container') || window;

  function getScrollTop() {
    return scrollContainer === window ? window.scrollY : scrollContainer.scrollTop;
  }

  var prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function scrollBehavior() {
    return prefersReducedMotion ? 'auto' : 'smooth';
  }

  function scrollToTop(top) {
    if (scrollContainer === window) {
      window.scrollTo({ top: top, behavior: scrollBehavior() });
    } else {
      scrollContainer.scrollTo({ top: top, behavior: scrollBehavior() });
    }
  }

  if (navbar) {
    var lastScrollTop = 0;

    var lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
      var w = window.innerWidth;
      if (Math.abs(w - lastWidth) > 100) {
        lastScrollTop = 0;
        navbar.classList.remove('nav-hidden');
      }
      lastWidth = w;
    }, { passive: true });

    var onScroll = function () {
      var st = getScrollTop();
      navbar.classList.toggle('scrolled', st > 20);
      if (st > 50) {
        if (st > lastScrollTop) {
          navbar.classList.add('nav-hidden');
        } else {
          navbar.classList.remove('nav-hidden');
        }
      } else {
        navbar.classList.remove('nav-hidden');
      }
      lastScrollTop = st;
    };
    (scrollContainer === window ? window : scrollContainer).addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ─── Mobile hamburger with scroll lock ───
  if (hamburger && navLinksContainer) {
    var setMenuState = function (open) {
      navLinksContainer.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (scrollContainer !== window) {
        scrollContainer.style.overflow = open ? 'hidden' : '';
      }
    };

    hamburger.addEventListener('click', function () {
      setMenuState(!navLinksContainer.classList.contains('open'));
    });

    function closeMenu() {
      setMenuState(false);
    }

    navLinksContainer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        setTimeout(closeMenu, 300);
      });
    });

    document.addEventListener('click', function (e) {
      if (!navLinksContainer.contains(e.target) && !hamburger.contains(e.target)) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinksContainer.classList.contains('open')) {
        closeMenu();
        hamburger.focus();
      }
    });
  }

  // ─── Active nav link on scroll ───
  (function () {
    var sections = document.querySelectorAll('section[id]');
    var navLinks = document.querySelectorAll('.nav-links a');
    if (!sections.length || !navLinks.length) return;

    var observerOpts = { threshold: 0.3, rootMargin: '0px 0px -100px 0px' };
    if (scrollContainer !== window) {
      observerOpts.root = scrollContainer;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (link) {
            link.classList.remove('active');
            var href = link.getAttribute('href');
            if (href && href.substring(1) === entry.target.id) {
              link.classList.add('active');
            }
          });
        }
      });
    }, observerOpts);

    sections.forEach(function (s) { observer.observe(s); });
  })();

  // ─── Scroll-Reveal: IntersectionObserver ───
  (function () {
    if (!window.IntersectionObserver) {
      document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .blur-reveal, .stack-reveal')
        .forEach(function (el) { el.classList.add('visible'); });
      return;
    }

    var revealClasses = '.reveal, .reveal-left, .reveal-right, .reveal-scale, .blur-reveal, .stack-reveal';

    if (document.documentElement.classList.contains('performance-mode') ||
        document.documentElement.classList.contains('reduced-animation')) {
      document.querySelectorAll(revealClasses).forEach(function (el) {
        if (el.classList.contains('blur-reveal')) {
          el.style.filter = 'none';
          el.style.opacity = '1';
        }
        el.classList.add('visible');
      });
      return;
    }

    var revealOpts = { threshold: 0, rootMargin: '0px 0px -50px 0px' };
    if (scrollContainer !== window) {
      revealOpts.root = scrollContainer;
    }

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, revealOpts);

    document.querySelectorAll(revealClasses)
      .forEach(function (el) { revealObserver.observe(el); });
  })();

  // ─── Smooth scroll for anchor links ───
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var href = this.getAttribute('href');
      if (href === '#') {
        e.preventDefault();
        scrollToTop(0);
        return;
      }
      var target = null;
      // A malformed fragment would throw here and abort every other handler.
      try { target = document.querySelector(href); } catch (_) { target = null; }
      if (!target) return;
      e.preventDefault();
      var navH = navbar ? navbar.offsetHeight : 0;
      var scrollTop = scrollContainer === window ? window.scrollY : scrollContainer.scrollTop;
      var top = target.getBoundingClientRect().top + scrollTop - navH - 16;
      try {
        if (scrollContainer === window) {
          window.scrollTo({ top: top, behavior: scrollBehavior() });
        } else {
          scrollContainer.scrollTo({ top: top, behavior: scrollBehavior() });
        }
      } catch (_) {
        if (scrollContainer === window) {
          window.scrollTo(0, top);
        } else {
          scrollContainer.scrollTo(0, top);
        }
      }
      // preventDefault() above stops the browser's native focus move, so the
      // skip link must place focus itself (WCAG 2.4.1 Bypass Blocks).
      if (anchor.classList.contains('skip-link') || target.hasAttribute('tabindex')) {
        try { target.focus({ preventScroll: true }); }
        catch (_) { try { target.focus(); } catch (__) { /* no-op */ } }
      }
    });
  });

  // ─── Resource tabs with ARIA and keyboard ───
  function selectById(root, id) {
    if (!root || !id) return null;
    try { return root.querySelector('#' + id); } catch (_) { return null; }
  }

  document.querySelectorAll('.resource-tabs').forEach(function (tabGroup) {
    var btns = tabGroup.querySelectorAll('.tab-btn');
    var container = tabGroup.parentElement;

    tabGroup.setAttribute('role', 'tablist');

    btns.forEach(function (btn, idx) {
      btn.setAttribute('role', 'tab');
      var tabId = btn.getAttribute('data-tab');
      var panel = selectById(container, tabId);
      if (panel) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', 'tab-' + tabId);
      }
      btn.id = 'tab-' + tabId;
      btn.setAttribute('aria-selected', btn.classList.contains('active') ? 'true' : 'false');
      btn.setAttribute('tabindex', btn.classList.contains('active') ? '0' : '-1');

      btn.addEventListener('click', function () {
        activateTab(btn, idx);
      });

      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          var next = (idx + 1) % btns.length;
          activateTab(btns[next], next);
          btns[next].focus();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          var prev = (idx - 1 + btns.length) % btns.length;
          activateTab(btns[prev], prev);
          btns[prev].focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          activateTab(btns[0], 0);
          btns[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          activateTab(btns[btns.length - 1], btns.length - 1);
          btns[btns.length - 1].focus();
        }
      });
    });

    function activateTab(btn, idx) {
      btns.forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
        b.setAttribute('tabindex', '-1');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      btn.setAttribute('tabindex', '0');

      var id = btn.getAttribute('data-tab');
      container.querySelectorAll('.tab-content').forEach(function (c) {
        c.classList.remove('active');
        c.setAttribute('aria-hidden', 'true');
      });
      var target = selectById(container, id);
      if (target) {
        target.classList.add('active');
        target.setAttribute('aria-hidden', 'false');
      }
    }

  });

  // ─── Footer copyright year ───
  var yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // --- PDF embeds need a built-in viewer when the browser has no built-in one ---
  if (navigator.pdfViewerEnabled === false) {
    document.querySelectorAll('embed.pdf-embed').forEach(function (el) {
      var src = el.getAttribute('src');
      if (!src || !el.parentNode) return;
      var name = src.split('/').pop().split('#')[0];
      try { name = decodeURIComponent(name); } catch (e) { /* keep raw */ }
      var a = document.createElement('a');
      a.className = 'pdf-fallback-link';
      a.href = src;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'Open ' + name + ' in a new tab';
      el.parentNode.replaceChild(a, el);
    });
  }

})();