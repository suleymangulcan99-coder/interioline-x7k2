(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---- KAYDIRMA İLE BELİREN ÖĞELER ---- */
  let io;
  function revealCheck() {
    io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { threshold: 0.1 });
    $$('.reveal').forEach(el => io.observe(el));
  }

  /* ---- AÇILIŞ (sadece ana sayfada) ---- */
  const pre = $('#preloader');
  if (pre) {
    const fill = $('#preFill'), count = $('#preCount');
    let progress = 0, loaded = false;
    window.addEventListener('load', () => (loaded = true));
    const tick = () => {
      const target = loaded ? 100 : 90;
      progress += (target - progress) * 0.05 + 0.25;
      if (progress > target) progress = target;
      fill.style.clipPath = `inset(${100 - progress}% 0 0 0)`;
      if (count) count.textContent = String(Math.floor(progress)).padStart(3, '0');
      if (progress >= 100) {
        setTimeout(() => {
          pre.classList.add('is-done');
          document.body.classList.remove('is-loading');
          revealCheck();
        }, 500);
      } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    revealCheck();
  }

  /* ---- DOCK MENÜ ---- */
  const dock = $('#dock'), dockLogo = $('#dockLogo');
  if (dock && dockLogo) {
    const mobile = matchMedia('(max-width:800px)');
    const canHover = matchMedia('(hover:hover)');
    let down = false, hovered = false, forced = false, last = scrollY, anchor = scrollY;

    const render = () => dock.classList.toggle('is-compact', down && !hovered && !forced);

    addEventListener('scroll', () => {
      const y = scrollY, dy = y - last;
      if (y < 40) { down = false; forced = false; }
      else if (dy > 4) {
        down = true;
        if (forced && y - anchor > 60) forced = false;
      } else if (dy < -4) { down = false; }
      last = y;
      render();
    }, { passive: true });

    dock.addEventListener('mouseenter', () => { if (canHover.matches) { hovered = true; render(); } });
    dock.addEventListener('mouseleave', () => { hovered = false; render(); });
    dock.addEventListener('focusin', () => { if (canHover.matches) { hovered = true; render(); } });
    dock.addEventListener('focusout', e => {
      if (e.relatedTarget && dock.contains(e.relatedTarget)) return;
      hovered = false; render();
    });

    // Telefonda küçülmüş L'ye ilk dokunuş menüyü açar, ikinci dokunuş ana sayfaya gider
    dockLogo.addEventListener('click', e => {
      if (mobile.matches && dock.classList.contains('is-compact')) {
        e.preventDefault();
        forced = true; anchor = scrollY; render();
      }
    });
    document.addEventListener('click', e => {
      if (mobile.matches && forced && !dock.contains(e.target)) { forced = false; render(); }
    });
    render();
  }

  /* ---- HERO SLAYT (sadece ana sayfada) ---- */
  const slides = $$('#heroSlides .slide');
  if (slides.length) {
    const caps = ['Villa · İskele, Kıbrıs', 'Konut · Gazimağusa, Kıbrıs', 'Konut · İskele, Kıbrıs'];
    let cur = 0;
    setInterval(() => {
      slides[cur].classList.remove('is-active');
      cur = (cur + 1) % slides.length;
      slides[cur].classList.add('is-active');
      const cap = $('#heroCap');
      if (cap) cap.textContent = caps[cur];
    }, 6000);
  }

  /* ---- SAĞ RAY (sadece ana sayfada) ---- */
  const sections = $$('[data-section]'), num = $('#railNum'), bar = $('#railBar');
  if (sections.length && num && bar) {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.height = (scrollY / h) * 100 + '%';
      let active = sections[0];
      sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.5) active = s; });
      num.textContent = active.dataset.section;
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---- PORTFOLYO FİLTRE ---- */
  const filters = $('#filters');
  if (filters) {
    filters.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      $$('button', filters).forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active');
      const f = b.dataset.filter;
      $$('.card').forEach(c => {
        c.classList.toggle('is-hidden', f !== 'all' && c.dataset.cat !== f);
      });
    });
  }

  /* ---- PROJE DETAY PENCERESİ + GALERİ ---- */
  const modal = $('#modal');
  const gallery = $('#mGallery');
  let gSlides = [], gTrack = null, gCount = null, gIndex = 0;

  function closeModal() {
    if (!modal) return;
    if (document.fullscreenElement) document.exitFullscreen();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  function showSlide(n) {
    if (!gSlides.length) return;
    gIndex = (n + gSlides.length) % gSlides.length;
    gTrack.style.transform = 'translateX(' + (-gIndex * 100) + '%)';
    if (gCount) gCount.textContent =
      String(gIndex + 1).padStart(2, '0') + ' / ' + String(gSlides.length).padStart(2, '0');
  }

  const ARROW_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  const FS_IN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  const FS_OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';

  function buildGallery(items) {
    gallery.innerHTML =
      '<div class="pj-gallery">' +
        '<div class="pj-gallery__stage">' +
          '<div class="pj-gallery__track"></div>' +
          '<button type="button" class="pj-glass pj-gallery__btn pj-gallery__btn--prev" aria-label="Önceki görsel">' + ARROW_L + '</button>' +
          '<button type="button" class="pj-glass pj-gallery__btn pj-gallery__btn--next" aria-label="Sonraki görsel">' + ARROW_R + '</button>' +
          '<button type="button" class="pj-glass pj-gallery__fs" aria-label="Tam ekran">' + FS_IN + '</button>' +
          '<p class="pj-glass pj-gallery__count"></p>' +
        '</div>' +
      '</div>';
    const g = $('.pj-gallery', gallery);
    gTrack = $('.pj-gallery__track', g);
    gCount = $('.pj-gallery__count', g);

    items.forEach(src => {
      const slide = document.createElement('div');
      slide.className = 'pj-slide';
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.draggable = false;
      slide.appendChild(img);
      gTrack.appendChild(slide);
    });

    gSlides = $$('.pj-slide', g);
    const prev = $('.pj-gallery__btn--prev', g), next = $('.pj-gallery__btn--next', g);
    prev.addEventListener('click', () => showSlide(gIndex - 1));
    next.addEventListener('click', () => showSlide(gIndex + 1));
    if (gSlides.length < 2) { prev.hidden = true; next.hidden = true; gCount.hidden = true; }

    /* tam ekran (masaüstü) */
    const fs = $('.pj-gallery__fs', g);
    if (!g.requestFullscreen) fs.hidden = true;
    fs.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else g.requestFullscreen();
    });
    g.addEventListener('fullscreenchange', () => {
      const on = document.fullscreenElement === g;
      fs.innerHTML = on ? FS_OUT : FS_IN;
      fs.setAttribute('aria-label', on ? 'Tam ekrandan çık' : 'Tam ekran');
    });

    gTrack.style.transition = 'none';
    showSlide(0);
    gTrack.offsetWidth;
    gTrack.style.transition = '';
  }

  if (modal && gallery) {
    $$('.card').forEach(card => card.addEventListener('click', () => {
      const d = card.dataset;
      $('#mType').textContent = d.type;
      $('#mTitle').textContent = d.title;
      $('#mDesc').textContent = d.desc;
      $('#mLoc').textContent = d.loc;
      $('#mArea').textContent = d.area;
      $('#mYear').textContent = d.year;

      buildGallery($$('.card__data img', card).map(im => im.getAttribute('src')));

      modal.scrollTop = 0;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    }));
    $('#modalClose').addEventListener('click', closeModal);

    /* telefonda kaydırarak geçiş */
    let x0 = null;
    gallery.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    gallery.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) showSlide(gIndex + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  document.addEventListener('keydown', e => {
    if (modal && modal.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') showSlide(gIndex + 1);
      if (e.key === 'ArrowLeft') showSlide(gIndex - 1);
    }
    if (e.key === 'Escape' && !document.fullscreenElement) closeModal();
  });

  /* ---- İLETİŞİM FORMU ---- */
  const form = $('#contactForm');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const note = $('#formNote');
      const d = new FormData(form);
      if (!d.get('ad') || !d.get('eposta') || !d.get('mesaj')) {
        note.textContent = 'Lütfen ad, e-posta ve mesaj alanlarını doldurun.';
        return;
      }
      note.textContent = 'Gönderiliyor...';
      try {
        const res = await fetch('https://formspree.io/f/xkjbvgwa', {
          method: 'POST',
          body: d,
          headers: { 'Accept': 'application/json' }
        });
        if (res.ok) {
          form.reset();
          note.textContent = 'Mesajınız bana ulaştı, teşekkürler. En kısa sürede dönüş yapacağım.';
        } else {
          note.textContent = 'Gönderilemedi. Lütfen e-posta ile yazın: interiolinesg@gmail.com';
        }
      } catch (err) {
        note.textContent = 'Bağlantı hatası. Lütfen e-posta ile yazın: interiolinesg@gmail.com';
      }
    });
  }
})();

/* ---- DOCK: kayan baloncuk (sadece masaüstü) ---- */
(() => {
  const dock = document.getElementById('dock');
  if (!dock) return;
  const links = [...dock.querySelectorAll('.dock__link')];
  const logo = dock.querySelector('.dock__logo');
  if (!links.length) return;

  const mobile = matchMedia('(max-width:800px)');
  const canHover = matchMedia('(hover:hover)');

  const bubble = document.createElement('span');
  bubble.className = 'dock__bubble';
  bubble.setAttribute('aria-hidden', 'true');
  dock.prepend(bubble);

  const active = links.find(l => l.classList.contains('is-active')) || null;
  let current = active;   /* kalıcı hedef: bulunulan sayfa */
  let want = active;      /* baloncuğun olması gereken link (null = gizli) */
  let shown = null;       /* baloncuğun şu an üstünde durduğu link */
  let visible = false;
  let settling = false;   /* menü açılırken true: baloncuk gizli kalır */
  let leaveTimer, settleTimer;

  const light = l => links.forEach(x => x.classList.toggle('is-lit', x === l));

  const hide = () => {
    bubble.style.opacity = 0;
    visible = false;
    shown = null;
    light(null);
  };

  const place = (l, animate = true) => {
    if (mobile.matches || !l || settling || dock.classList.contains('is-compact')) { hide(); return; }
    const d = dock.getBoundingClientRect(), r = l.getBoundingClientRect();
    if (!r.width) return;

    const first = !dock.classList.contains('has-bubble');
    const snap = !animate || !visible;
    if (snap) bubble.style.transition = 'none';
    bubble.style.width = r.width + 'px';
    bubble.style.height = r.height + 'px';
    bubble.style.transform =
      `translate(${r.left - d.left - dock.clientLeft}px,${r.top - d.top - dock.clientTop}px)`;
    if (first) bubble.style.opacity = 1;
    if (snap) { bubble.offsetWidth; bubble.style.transition = ''; }

    bubble.style.opacity = 1;
    visible = true;
    shown = l;
    light(l);
    dock.classList.add('has-bubble');
  };

  const go = (l, animate = true) => { want = l; place(l, animate); };

  go(active, false);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => place(want, false));
  addEventListener('load', () => place(want, false));

  addEventListener('pageshow', e => {
    if (e.persisted) { clearTimeout(leaveTimer); current = active; go(active, false); }
  });

  if (canHover.matches) {
    links.forEach(l => l.addEventListener('mouseenter', () => {
      clearTimeout(leaveTimer);
      go(l);
    }));
    if (logo) {
      logo.addEventListener('mouseenter', () => { clearTimeout(leaveTimer); want = null; hide(); });
      logo.addEventListener('mouseleave', () => {
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(() => go(current), 90);
      });
    }
    dock.addEventListener('mouseleave', () => { clearTimeout(leaveTimer); go(current); });
  }

  links.forEach(l => l.addEventListener('focus', () => { if (!mobile.matches) go(l); }));
  links.forEach(l => l.addEventListener('blur', () => go(current)));

  links.forEach(l => l.addEventListener('click', e => {
    if (mobile.matches) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (l === active) return;
    e.preventDefault();
    current = l;
    go(l);
    setTimeout(() => (location.href = l.href), 380);
  }));

  let wasCompact = dock.classList.contains('is-compact');
  new MutationObserver(() => {
    const isCompact = dock.classList.contains('is-compact');
    if (isCompact === wasCompact) return;
    wasCompact = isCompact;

    clearTimeout(settleTimer);
    if (isCompact) { settling = false; hide(); return; }
    if (mobile.matches) return;
    const overLogo = logo && logo.matches(':hover');
    const hoverLink = links.find(l => l.matches(':hover'));
    want = overLogo ? null : (hoverLink || current);
    settling = true;
    hide();
    settleTimer = setTimeout(() => { settling = false; place(want, false); }, 600);
  }).observe(dock, { attributes: true, attributeFilter: ['class'] });

  addEventListener('resize', () => place(want, false));
})();

/* ---- DOCK: sıvı cam (sadece masaüstü Chromium) ---- */
(() => {
  const dock = document.getElementById('dock');
  if (!dock) return;

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const chromium = /Chrome|Chromium|Edg\/|OPR\//.test(ua) && !isIOS;
  if (!chromium) return;

  const desktop = matchMedia('(min-width:801px)');
  const NS = 'http://www.w3.org/2000/svg';
  const DEPTH = 16;
  const BEZEL = 18;
  const K = 0.5;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'dock-liquid-svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML =
    '<filter id="liquid-glass" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB" x="0" y="0" width="3000" height="300">' +
      '<feFlood flood-color="rgb(128,128,128)" result="neutral"/>' +
      '<feImage id="lgMap" x="0" y="0" width="100" height="60" preserveAspectRatio="none" result="map"/>' +
      '<feMerge result="full"><feMergeNode in="neutral"/><feMergeNode in="map"/></feMerge>' +
      '<feDisplacementMap in="SourceGraphic" in2="full" scale="' + (DEPTH * 2) + '" xChannelSelector="R" yChannelSelector="G"/>' +
    '</filter>';
  document.body.appendChild(svg);

  const img = svg.querySelector('#lgMap');
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');

  const build = () => {
    if (!desktop.matches) return;
    const W = Math.round(dock.offsetWidth), H = Math.round(dock.offsetHeight);
    if (W < 10 || H < 10) return;
    const w = Math.max(2, Math.round(W * K)), h = Math.max(2, Math.round(H * K));
    cv.width = w; cv.height = h;
    const data = ctx.createImageData(w, h);
    const r = Math.min(w, h) / 2;
    const horiz = w >= h;
    const bez = Math.min(BEZEL * K, r * 0.9);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + .5, py = y + .5;
        let sx, sy;
        if (horiz) { sx = Math.min(Math.max(px, r), w - r); sy = h / 2; }
        else { sx = w / 2; sy = Math.min(Math.max(py, r), h - r); }
        const dx = sx - px, dy = sy - py;
        const q = Math.hypot(dx, dy);
        const d = r - q;
        let vx = 0, vy = 0;
        if (q > 0.001 && d < bez) {
          const t = 1 - d / bez;
          const mag = t * t;
          vx = (dx / q) * mag; vy = (dy / q) * mag;
        }
        const i = (y * w + x) * 4;
        data.data[i]     = 128 + vx * 127;
        data.data[i + 1] = 128 + vy * 127;
        data.data[i + 2] = 128;
        data.data[i + 3] = 255;
      }
    }
    ctx.putImageData(data, 0, 0);
    const url = cv.toDataURL();
    img.setAttribute('href', url);
    img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', url);
    img.setAttribute('width', W);
    img.setAttribute('height', H);
  };

  let timer;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(build, 160); };

  const apply = () => {
    dock.classList.toggle('is-liquid', desktop.matches);
    if (desktop.matches) build();
  };

  apply();
  desktop.addEventListener('change', apply);
  new ResizeObserver(schedule).observe(dock);
  addEventListener('resize', schedule);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(schedule);
})();
