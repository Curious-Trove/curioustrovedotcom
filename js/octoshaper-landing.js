/* OctoShaper Studio product page: clips that play while they are on screen,
   the "how it works" steps, the engine switcher, and the small Pro animations.
   Progressive enhancement: without this file the page shows posters and text. */
(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var observe = 'IntersectionObserver' in window;

  function whenVisible(element, onChange, threshold) {
    if (!observe) { onChange(true); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { onChange(entry.isIntersecting); });
    }, { threshold: threshold || 0.25 }).observe(element);
  }

  function track(name, data) {
    if (window.umami && window.umami.track) window.umami.track(name, data);
  }

  function play(video) {
    var promise = video.play();
    if (promise && promise.catch) promise.catch(function () {});
  }

  /* Clips: play only while on screen; with reduced motion, offer controls instead */
  Array.prototype.forEach.call(document.querySelectorAll('video.os-video'), function (video) {
    if (video.closest('[data-os-tour]')) return;
    if (reduced) {
      video.removeAttribute('autoplay');
      video.pause();
      video.controls = true;
      return;
    }
    whenVisible(video, function (visible) {
      if (visible) {
        if (video.preload === 'none') video.preload = 'auto';
        play(video);
      } else {
        video.pause();
      }
    }, 0.2);
  });

  /* How it works: one clip per step, each step plays to its end then the next starts */
  Array.prototype.forEach.call(document.querySelectorAll('[data-os-tour]'), function (tour) {
    var steps = Array.prototype.slice.call(tour.querySelectorAll('.os-tour__step'));
    var video = tour.querySelector('video');
    var title = tour.querySelector('[data-os-tour-title]');
    var current = 0;
    var visible = false;

    function select(index, start) {
      current = index;
      steps.forEach(function (step, i) {
        var on = i === index;
        step.classList.toggle('is-active', on);
        step.setAttribute('aria-selected', on ? 'true' : 'false');
        step.style.setProperty('--progress', 0);
      });
      var step = steps[index];
      if (video.getAttribute('src') !== step.dataset.src) {
        video.poster = step.dataset.poster;
        video.src = step.dataset.src;
      }
      if (title) title.textContent = step.dataset.label;
      if (start && !reduced) {
        video.currentTime = 0;
        play(video);
      }
    }

    steps.forEach(function (step, index) {
      step.addEventListener('click', function () {
        select(index, true);
        if (reduced) video.controls = true;
        track('Tour Step Click', { step: step.querySelector('b').textContent });
      });
    });

    video.addEventListener('timeupdate', function () {
      if (video.duration) steps[current].style.setProperty('--progress', video.currentTime / video.duration);
    });
    video.addEventListener('ended', function () {
      select((current + 1) % steps.length, visible);
    });

    if (reduced) {
      video.controls = true;
      return;
    }
    whenVisible(tour, function (isVisible) {
      visible = isVisible;
      if (isVisible) play(video);
      else video.pause();
    }, 0.35);
  });

  /* Pro: the same file in each engine, with the line of code that drives it */
  Array.prototype.forEach.call(document.querySelectorAll('[data-os-engines]'), function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('.os-engines__tabs button'));
    var names = tabs.map(function (tab) { return tab.dataset.engine; });
    var index = 0;
    var timer = null;
    var typing = null;

    function type(code) {
      clearInterval(typing);
      var lines = code.dataset.full.split('\n');
      if (reduced) { code.innerHTML = code.dataset.html; return; }
      // the comment shows at once; the call is typed out
      var text = lines.slice(1).join('\n');
      var shown = 0;
      code.textContent = lines[0] + '\n';
      var caret = document.createElement('span');
      caret.className = 'os-caret';
      code.appendChild(caret);
      typing = setInterval(function () {
        shown += 2;
        if (shown >= text.length) {
          clearInterval(typing);
          code.innerHTML = code.dataset.html;
          return;
        }
        code.textContent = lines[0] + '\n' + text.slice(0, shown);
        code.appendChild(caret);
      }, 45);
    }

    Array.prototype.forEach.call(box.querySelectorAll('.os-code code'), function (code) {
      code.dataset.html = code.innerHTML;
      code.dataset.full = code.textContent;
    });

    function show(i) {
      index = i;
      var name = names[i];
      tabs.forEach(function (tab) {
        var on = tab.dataset.engine === name;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-engine]'), function (el) {
        if (el.tagName === 'BUTTON') return;
        var on = el.dataset.engine === name;
        el.classList.toggle('is-active', on);
        if (on && el.tagName === 'CODE') type(el);
      });
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        clearInterval(timer);
        timer = null;
        show(i);
        track('Engine Tab Click', { engine: tab.dataset.engine });
      });
    });

    show(0);
    if (reduced) return;
    whenVisible(box, function (visible) {
      if (visible && !timer && box.dataset.stopped !== '1') {
        show(index);
        timer = setInterval(function () { show((index + 1) % names.length); }, 5000);
      } else if (!visible && timer) {
        clearInterval(timer);
        timer = null;
      }
    }, 0.4);
    tabs.forEach(function (tab) { tab.addEventListener('click', function () { box.dataset.stopped = '1'; }); });
  });

  /* Live link: the slider in the app moves, the town in the engine follows */
  Array.prototype.forEach.call(document.querySelectorAll('[data-os-link]'), function (link) {
    var values = [6, 7, 8, 9, 10, 9, 8, 7];
    var town = link.querySelector('[data-os-link-town]');
    var track = link.querySelector('.os-link__track');
    var outputs = link.querySelectorAll('[data-os-link-value]');
    var step = 0;
    var timer = null;

    function height(i) { return 9 + ((i * 37) % 7) * 2; }
    function isTree(i) { return (i * 53) % 9 === 0 || (i * 29) % 11 === 3; }

    function set(lots) {
      Array.prototype.forEach.call(outputs, function (out) { out.textContent = lots; });
      track.style.setProperty('--t', ((lots - 2) / 10 * 100) + '%');
      link.style.setProperty('--t', ((lots - 2) / 10 * 100) + '%');
      town.style.setProperty('--n', lots);
      var count = lots * 3;
      while (town.children.length < count) {
        var i = town.children.length;
        var house = document.createElement('i');
        house.style.setProperty('--h', height(i) + 'px');
        if (isTree(i)) house.className = 'is-tree';
        town.appendChild(house);
      }
      while (town.children.length > count) town.removeChild(town.lastChild);
    }

    set(values[0]);
    if (reduced) return;
    whenVisible(link, function (visible) {
      if (visible && !timer) {
        timer = setInterval(function () {
          step = (step + 1) % values.length;
          set(values[step]);
        }, 900);
      } else if (!visible && timer) {
        clearInterval(timer);
        timer = null;
      }
    });
  });

  /* AI bridge: the request, the changed lines, the answer, again and again */
  Array.prototype.forEach.call(document.querySelectorAll('[data-os-chat]'), function (chat) {
    var parts = [chat.querySelector('.os-chat__you'), chat.querySelector('.os-chat__code')]
      .concat(Array.prototype.slice.call(chat.querySelectorAll('.os-chat__line')))
      .concat([chat.querySelector('.os-chat__agent')]);
    var delays = [300, 1300, 1700, 2500, 3500];
    var timers = [];
    var loop = null;

    function run() {
      parts.forEach(function (part) { part.classList.remove('is-shown'); });
      timers.forEach(clearTimeout);
      timers = parts.map(function (part, i) {
        return setTimeout(function () { part.classList.add('is-shown'); }, delays[i]);
      });
    }

    if (reduced) {
      parts.forEach(function (part) { part.classList.add('is-shown'); });
      return;
    }
    whenVisible(chat, function (visible) {
      if (visible && !loop) {
        run();
        loop = setInterval(run, 8000);
      } else if (!visible && loop) {
        clearInterval(loop);
        loop = null;
      }
    }, 0.4);
  });

  /* Analytics: which questions get opened, and how far down the page people get */
  Array.prototype.forEach.call(document.querySelectorAll('.ct-faq details'), function (details) {
    details.addEventListener('toggle', function () {
      if (details.open) track('FAQ Open', { question: details.querySelector('summary').textContent.trim() });
    });
  });

  [['[data-os-tour]', 'how-it-works'], ['#samples-title', 'samples'], ['#pro', 'pro'], ['#pricing', 'pricing'], ['#classic-owners', 'classic-owners']].forEach(function (pair) {
    var section = document.querySelector(pair[0]);
    if (!section || !observe) return;
    var seen = false;
    new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !seen) {
          seen = true;
          observer.disconnect();
          track('Product Section View', { section: pair[1] });
        }
      });
    }, { threshold: 0.3 }).observe(section);
  });
})();
