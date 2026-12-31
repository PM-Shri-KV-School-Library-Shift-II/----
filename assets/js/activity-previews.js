(function () {
  'use strict';

  var carousels = document.querySelectorAll('[data-carousel]');
  if (!carousels.length) return;

  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  carousels.forEach(function (carousel) {
    var slides = Array.prototype.slice.call(carousel.querySelectorAll('[data-carousel-slide]'));
    var previousButton = carousel.querySelector('[data-carousel-previous]');
    var nextButton = carousel.querySelector('[data-carousel-next]');
    var toggleButton = carousel.querySelector('[data-carousel-toggle]');
    var counter = carousel.querySelector('[data-carousel-counter]');
    var status = carousel.querySelector('[data-carousel-status]');
    var index = Math.max(0, slides.findIndex(function (slide) {
      return slide.classList.contains('is-active');
    }));
    var paused = false;
    var inView = false;
    var timer = null;
    var interval = carousel.getAttribute('data-carousel-type') === 'video' ? 12000 : 6500;

    if (!slides.length || !previousButton || !nextButton || !toggleButton || !counter) return;
    slides.forEach(function (slide) {
      var video = slide.querySelector('video');
      if (video) video.removeAttribute('controls');
    });

    function updateToggle() {
      var label = paused ? 'Resume automatic previews' : 'Pause automatic previews';
      toggleButton.setAttribute('aria-pressed', paused ? 'true' : 'false');
      toggleButton.setAttribute('aria-label', label);
      toggleButton.innerHTML = paused
        ? '<i class="fas fa-play" aria-hidden="true"></i><span>Play</span>'
        : '<i class="fas fa-pause" aria-hidden="true"></i><span>Pause</span>';
    }

    function pauseVideos() {
      slides.forEach(function (slide) {
        var video = slide.querySelector('video');
        if (video && !video.paused) video.pause();
      });
    }

    function showSlide(nextIndex, announceError) {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach(function (slide, slideIndex) {
        var active = slideIndex === index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
        if (slide.matches('a')) slide.tabIndex = active ? 0 : -1;
        var video = slide.querySelector('video');
        if (video) video.tabIndex = active ? 0 : -1;
      });

      counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
      pauseVideos();

      var activeVideo = slides[index].querySelector('video');
      if (activeVideo && inView && !paused && !motionQuery.matches && !document.hidden) {
        activeVideo.muted = true;
        activeVideo.play().catch(function () {
          if (announceError && status) {
            status.textContent = 'Video preview could not start automatically. Use the video play control to watch it.';
          }
        });
      }
    }

    function clearTimer() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function scheduleNext() {
      clearTimer();
      if (paused || !inView || motionQuery.matches || document.hidden || slides.length < 2) return;
      timer = window.setTimeout(function () {
        showSlide(index + 1, true);
        scheduleNext();
      }, interval);
    }

    previousButton.addEventListener('click', function () {
      showSlide(index - 1, true);
      scheduleNext();
    });

    nextButton.addEventListener('click', function () {
      showSlide(index + 1, true);
      scheduleNext();
    });

    toggleButton.addEventListener('click', function () {
      paused = !paused;
      updateToggle();
      if (paused) {
        clearTimer();
        pauseVideos();
      } else {
        showSlide(index, true);
        scheduleNext();
      }
    });

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        inView = entries.some(function (entry) {
          return entry.isIntersecting;
        });
        if (inView) {
          showSlide(index, true);
          scheduleNext();
        } else {
          clearTimer();
          pauseVideos();
        }
      }, { threshold: 0.25 });
      observer.observe(carousel);
    } else {
      inView = true;
      showSlide(index, true);
      scheduleNext();
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearTimer();
        pauseVideos();
      } else {
        showSlide(index, true);
        scheduleNext();
      }
    });

    motionQuery.addEventListener('change', function () {
      if (motionQuery.matches) {
        clearTimer();
        pauseVideos();
      } else {
        scheduleNext();
      }
    });

    slides.forEach(function (slide) {
      var video = slide.querySelector('video');
      if (video) {
        video.addEventListener('error', function () {
          if (slide.classList.contains('is-active') && status) {
            status.textContent = 'This video preview is unavailable. Open the activity video gallery to view the full collection.';
          }
        });
      }
    });

    showSlide(index, false);
    updateToggle();
  });
}());
