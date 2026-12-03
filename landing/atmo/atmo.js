(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const unicorn = window.UnicornStudio;
  const assetUrl = new URL('unicorn/', document.currentScript.src);

  function mountScene(element) {
    const hero = element.closest('.hero-atmo');
    const name = element.dataset.atmoScene;
    let inView = false;
    let requested = false;
    let scene;

    function shouldPlay() {
      return inView && !document.hidden && !reducedMotion.matches && !hero?.classList.contains('paused');
    }

    async function update() {
      const playing = shouldPlay();
      if (scene) {
        scene.paused = !playing;
        return;
      }
      if (!playing || requested || element.offsetWidth === 0) return;
      requested = true;

      try {
        scene = await unicorn.addScene({
          element,
          filePath: new URL(`${name}.json`, assetUrl).href,
        });
        if (scene.fallbackOnly) return;
        scene.paused = !shouldPlay();
        const canvas = element.querySelector('canvas');
        if (!canvas) return;
        canvas.addEventListener('webglcontextlost', () => element.classList.remove('is-rendering'));
        canvas.addEventListener('webglcontextrestored', () => element.classList.add('is-rendering'));

        function revealWhenReady() {
          if (scene.initialized) element.classList.add('is-rendering');
          else if (scene.initializing) requestAnimationFrame(revealWhenReady);
        }

        revealWhenReady();
      } catch {
        // Static gradients remain visible if the scene cannot load.
      }
    }

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }).observe(element);
    if (hero) new MutationObserver(update).observe(hero, { attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', update);
    reducedMotion.addEventListener('change', update);
  }

  if (unicorn?.addScene) {
    for (const element of document.querySelectorAll('[data-atmo-scene]')) mountScene(element);
  }

  const dialog = document.querySelector('#early-access');
  const form = dialog.querySelector('.access-form');
  const email = form.elements.namedItem('email');
  const status = dialog.querySelector('.access-status');
  const storageKey = 'atmo.early-access.email';

  function openAccess() {
    if (dialog.open) return;
    try {
      email.value = localStorage.getItem(storageKey) || '';
    } catch {
      email.value = '';
    }
    status.textContent = email.value ? 'Email saved in this browser.' : '';
    dialog.showModal();
    email.focus({ preventScroll: true });
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-open-early-access]')) openAccess();
  });
  dialog.querySelector('[data-close-early-access]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  email.addEventListener('input', () => { status.textContent = ''; });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(storageKey, email.value.trim());
      status.textContent = 'Email saved in this browser.';
    } catch {
      status.textContent = 'Browser storage is unavailable.';
    }
  });

  const hero = document.querySelector('.hero-atmo');
  if (!hero) return;
  const story = hero.closest('.product-story');
  const copy = hero.querySelector('.hero-copy');
  const description = [...copy.querySelectorAll('p .atmo-word')];
  const phone = story.querySelector('.travelling-phone');

  function measureHero() {
    const tops = description.map((word) => word.offsetTop);
    const lines = [...new Set(tops)];
    const stagger = 250 / Math.max(1, lines.length - 1);
    description.forEach((word, index) => {
      word.style.setProperty('--atmo-word-delay', `${850 + lines.indexOf(tops[index]) * stagger}ms`);
    });
    story.style.setProperty('--atmo-phone-top', `${copy.offsetTop + copy.offsetHeight + 34}px`);
  }

  measureHero();
  document.fonts.ready.then(measureHero);
  new ResizeObserver(measureHero).observe(copy);

  let phoneInView = false;

  function updatePlayback() {
    const playing = phoneInView && window.scrollY < 12 && !document.hidden && !reducedMotion.matches;
    phone.classList.toggle('atmo-preview-playing', playing);
  }

  new IntersectionObserver(([entry]) => {
    phoneInView = entry.isIntersecting;
    updatePlayback();
  }).observe(phone);
  window.addEventListener('scroll', updatePlayback, { passive: true });
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', updatePlayback);
})();
