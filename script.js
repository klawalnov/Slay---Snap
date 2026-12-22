// =====================================================================
// SITE SETTINGS — edit these first
// =====================================================================
const SITE = {
  picturesPath: '../pictures/',   // folder with your photos, relative to the pages in /Pages
  autoplayMs: 4500,               // a carousel moves on by itself 4.5 seconds after it comes into view, then every 4.5 seconds
  marquee: ['Photography', 'Spa & Massage', 'Nail Tech', 'Bridal', 'Headshots', 'Wellness Days'],
  stats: [],                      // optional count-up numbers under the hero, e.g. [{value: 250, suffix: '+', label: 'Happy clients'}]  (use real figures only)
  bookingPage: 'contact.html',    // where each product's "Book online" button goes (set to '' to hide that button)
  whatsapp: '+2349069345861',        // country code + number, no "+", spaces or dashes
  email: 'hello@bloomandlens.studio',
};

// "IMG_5378.JPG" becomes "../pictures/IMG_5378.JPG" (anything that already has a path is left alone)
const pic = (name) => (!name || String(name).includes('/')) ? name : SITE.picturesPath + name;

// makes text safe to put inside HTML, so names like "Pedicure & Medicure" or quotes can't break the markup
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
  {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]
));

// if a photo can't load, mark its holder so the CSS shows a tidy placeholder instead of a broken-image icon
function guardImage(img, holder) {
  const fail = () => holder.classList.add('img-missing');
  img.addEventListener('error', fail);
  if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
}

// ---------- Mobile nav toggle ----------
const menuToggle = document.getElementById('menuToggle');
const pagesNav = document.getElementById('pagesNav');
if (menuToggle && pagesNav) {
  menuToggle.addEventListener('click', () => {
    pagesNav.classList.toggle('open');
  });
}

// ---------- Highlight active nav item based on current page ----------
// Works with either <button data-page> or <a data-page> items.
const navItems = document.querySelectorAll('nav.pages [data-page]');
if (navItems.length) {
  const currentFile = location.pathname.split('/').pop().replace('.html', '') || 'home';
  navItems.forEach((b) => {
    b.classList.toggle('active', b.dataset.page === currentFile);
  });
}



// ---------- Contact form: hands off to WhatsApp or Email (only runs on contact.html) ----------
// No backend — builds a pre-filled WhatsApp / mailto link from what was typed.
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  const confirmNote = document.getElementById('contactConfirm');

  function buildMessage() {
    const name = document.getElementById('cName').value;
    const email = document.getElementById('cEmail').value;
    const subject = document.getElementById('cSubject').value;
    const msg = document.getElementById('cMsg').value;
    return `New enquiry from ${name} (${email})\nSubject: ${subject}\n\n${msg}`;
  }

  const whatsappBtn = document.getElementById('sendWhatsApp');
  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => {
      if (!contactForm.reportValidity()) return;
      window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(buildMessage())}`, '_blank');
      if (confirmNote) confirmNote.classList.add('show');
    });
  }

  const emailBtn = document.getElementById('sendEmail');
  if (emailBtn) {
    emailBtn.addEventListener('click', () => {
      if (!contactForm.reportValidity()) return;
      const subject = encodeURIComponent(document.getElementById('cSubject').value);
      window.location.href = `mailto:${SITE.email}?subject=${subject}&body=${encodeURIComponent(buildMessage())}`;
      if (confirmNote) confirmNote.classList.add('show');
    });
  }
}

// =====================================================================
// PRODUCT PAGE — reference-style carousels (only runs on product.html)
//   3D coverflow + fade + peeking side photos + thumbnail strip.
//   Each product is built and started on its own, inside try/catch, so one
//   problem can never blank the page or stop the other carousels.
// =====================================================================
function initCoverflow(block) {
  const carousel = block.querySelector('.carousel');
  const viewport = block.querySelector('.carousel-viewport');
  const track = block.querySelector('.carousel-track');
  const slides = Array.from(track.children);
  const n = slides.length;
  const prevBtn = block.querySelector('.carousel-btn.prev');
  const nextBtn = block.querySelector('.carousel-btn.next');

  let index = 0;
  let timer = null;
  let paused = false;        // true only while someone is using the keyboard on it
  // autoplay only runs while the carousel is on screen. It starts "off" and the observer
  // below switches it on the moment the carousel scrolls into view.
  let onScreen = !('IntersectionObserver' in window);
  const prevD = new Array(n).fill(null);   // each slide's previous position, to spot wrap-arounds

  // a photo that fails to load gets a placeholder instead of a broken icon
  slides.forEach((slide) => {
    const img = slide.querySelector('img');
    if (img) guardImage(img, slide);
  });

  // gives each slide the exact shape of its own photo (landscape, portrait or square),
  // as large as fits the stage, so nothing is cropped and there are no empty bars
  function fitSlides() {
    if (!carousel.classList.contains('is-coverflow')) return;
    const tw = track.clientWidth, th = track.clientHeight;
    if (!tw || !th) return;
    const boxW = tw * 0.58, boxH = th * 0.9;
    slides.forEach((slide) => {
      const img = slide.querySelector('img');
      if (!img || !img.naturalWidth || slide.classList.contains('img-missing')) return;
      const k = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
      const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
      slide.style.width = w + 'px';
      slide.style.height = h + 'px';
      slide.style.marginLeft = (-w / 2) + 'px';
      slide.style.top = Math.round((th - h) / 2) + 'px';
    });
  }
  slides.forEach((slide) => {
    const img = slide.querySelector('img');
    if (img) img.addEventListener('load', fitSlides);
  });
  window.addEventListener('resize', fitSlides);
  // also re-fit whenever the stage changes size (e.g. it was hidden when the photos loaded)
  if ('ResizeObserver' in window) new ResizeObserver(fitSlides).observe(track);

  // a product with a single photo: just show it, no arrows / thumbnails / autoplay
  if (n < 2) {
    carousel.classList.add('is-coverflow', 'is-single');
    if (slides[0]) slides[0].dataset.pos = '0';
    fitSlides();
    return;
  }

  // ---- thumbnail strip, built from the slide photos ----
  const thumbsWrap = document.createElement('div');
  thumbsWrap.className = 'carousel-thumbs';
  const thumbs = slides.map((slide, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'thumb';
    b.setAttribute('aria-label', `Show photo ${i + 1} of ${n}`);
    const src = slide.querySelector('img') && slide.querySelector('img').getAttribute('src');
    if (src) {
      const t = document.createElement('img');
      t.alt = '';
      t.src = src;
      guardImage(t, b);
      b.appendChild(t);
    } else {
      b.classList.add('img-missing');
    }
    b.addEventListener('click', () => goTo(i, true));
    thumbsWrap.appendChild(b);
    return b;
  });
  viewport.insertAdjacentElement('afterend', thumbsWrap);

  // thin bar under the thumbnails that fills up while the next move is counting down
  const progress = document.createElement('div');
  progress.className = 'carousel-progress';
  progress.setAttribute('aria-hidden', 'true');
  const progressFill = document.createElement('i');
  progress.appendChild(progressFill);
  // row under the thumbnails holding the countdown line
  const bar = document.createElement('div');
  bar.className = 'carousel-bar';
  bar.appendChild(progress);
  thumbsWrap.insertAdjacentElement('afterend', bar);
  function resetProgress() {
    progressFill.style.animation = 'none';
  }
  function armProgress(ms) {
    progressFill.style.animation = 'none';
    void progressFill.offsetWidth;              // restart the bar from empty
    progressFill.style.animation = `carouselProgress ${ms}ms linear forwards`;
  }

  // gives every slide a position relative to the active one (0, ±1, ±2, ±3);
  // the CSS turns that into the 3D angle, size, fade and dimming
  function render() {
    slides.forEach((slide, i) => {
      let d = (i - index + n) % n;
      if (d > n / 2) d -= n;
      // a slide that wraps from one end of the row to the other would otherwise glide
      // straight across the centre photo: park it invisibly on the far side first,
      // then let it glide in from there
      if (prevD[i] !== null && Math.abs(d - prevD[i]) > n / 2) {
        slide.classList.add('no-trans');
        slide.dataset.pos = String(d > 0 ? 3 : -3);
        void slide.offsetWidth;                 // commit that position without animating
        slide.classList.remove('no-trans');
      }
      prevD[i] = d;
      slide.dataset.pos = String(Math.max(-3, Math.min(3, d)));
      slide.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
    });
    thumbs.forEach((t, i) => {
      t.classList.toggle('active', i === index);
      t.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
  }

  function startAutoplay() {
    clearTimeout(timer);                        // never leave an old timer running
    if (paused || !onScreen) { resetProgress(); return; }
    armProgress(SITE.autoplayMs);
    timer = setTimeout(() => {
      if (!document.hidden) goTo(index + 1, false);   // don't spin while the tab is in the background
      startAutoplay();
    }, SITE.autoplayMs);
  }
  function stopAutoplay() { clearTimeout(timer); resetProgress(); }

  function goTo(i, userInitiated) {
    index = (i + n) % n;
    render();
    if (userInitiated) startAutoplay();         // restart the 4.5-second clock after a manual move
  }

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(index - 1, true));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(index + 1, true));

  // click a side photo to bring it to the centre
  slides.forEach((slide, i) => {
    slide.addEventListener('click', () => {
      if (slide.dataset.pos !== '0') goTo(i, true);
    });
  });

  // Hold still only while someone is moving through it with the keyboard. (A mouse hover or a
  // plain click must NOT pause it: the carousel can take focus when clicked, and that used to
  // stop autoplay for good on laptops.)
  carousel.addEventListener('focusin', (e) => {
    if (e.target.matches && e.target.matches(':focus-visible')) { paused = true; stopAutoplay(); }
  });
  carousel.addEventListener('focusout', () => { paused = false; startAutoplay(); });

  // only run while it is on screen (saves work, and you see every move)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen) startAutoplay(); else stopAutoplay();
    }, { threshold: 0.2 }).observe(carousel);
  }

  // coming back to the tab: begin a fresh, full countdown
  document.addEventListener('visibilitychange', () => { if (!document.hidden) startAutoplay(); });

  // keyboard: arrow keys when the carousel is focused
  carousel.setAttribute('tabindex', '0');
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') goTo(index - 1, true);
    if (e.key === 'ArrowRight') goTo(index + 1, true);
  });

  // touch swipe
  let startX = null;
  viewport.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  viewport.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) { dx < 0 ? goTo(index + 1, true) : goTo(index - 1, true); }
    startX = null;
  });

  // switch on 3D mode: first paint without animation, then allow transitions
  carousel.classList.add('is-coverflow', 'no-anim');
  fitSlides();
  render();
  requestAnimationFrame(() => requestAnimationFrame(() => carousel.classList.remove('no-anim')));
  startAutoplay();   // does nothing until the observer reports the carousel is on screen
}

const productGrid = document.getElementById('productGrid');
if (productGrid) {
  // Each product is its own standalone section: photo carousel + full description.
  //   desc     = one-line summary          details  = longer paragraph (optional)
  //   features = short bullet list (optional)
  // Photos: just the file name; they're looked up in SITE.picturesPath.
  // NOTE: the wording below is a first draft — edit it to match your services.
  const products = [
    {
      id: 'p1',
      name: 'Photography',
      desc: 'In-studio portrait photography sessions.',
      details: 'Sit down for a relaxed portrait session in natural light. We guide your poses, keep the pace unhurried, and edit your favourite frames so the final images look like you on your best day — headshots, portraits, or a private sitting.',
      features: ['30 to 90 minute sittings', 'Natural light and a small set', 'One outfit change', 'Edited images delivered digitally'],
      slides: [
        {img: 'IMG_5378.JPG', label: 'Photoshoot 1'},
        {img: 'IMG_5855.JPG', label: 'Photoshoot 2'},
        {img: 'IMG_5673.JPG', label: 'Photoshoot 3'},
        {img: 'IMG_7222.JPG', label: 'Photoshoot 4'},
        {img: 'IMG_0000.JPG', label: 'Photoshoot 5'},
        {img: 'IMG_0002.JPG', label: 'Photoshoot 6'},
        {img: 'IMG_0003.JPG', label: 'Photoshoot 7'},
        {img: 'IMG_0004.JPG', label: 'Photoshoot 8'},
        {img: 'IMG_0005.JPG', label: 'Photoshoot 9'},
        {img: 'IMG_0006.JPG', label: 'Photoshoot 10'},
        {img: 'IMG_23100.JPG', label: 'Photoshoot 11'},
        {img: 'IMG_0676.JPG', label: 'Photoshoot 12'},
        {img: 'IMG_2009.JPG', label: 'Photoshoot 13'},
        {img: 'IMG_5754.JPG', label: 'Photoshoot 14'},
        {img: 'IMG_5929.JPG', label: 'Photoshoot 15'},
        {img: 'IMG_5982.JPG', label: 'Photoshoot 16'},
        {img: 'IMG_6057.JPG', label: 'Photoshoot 17'},
      ],
    },
    {
      id: 'p2',
      name: 'Nail Tech',
      desc: 'Nails that speak before you do.',
      details: 'From clean everyday sets to statement designs, every set is shaped, prepared and finished by hand so it lasts and looks great in person and on camera.',
      features: ['Shaping and cuticle care', 'Your choice of colour and finish', 'Pairs well with a portrait session'],
      slides: [
        {img: 'IMG_7610.JPG', label: 'Photoshoot 1'},
        {img: 'IMG_7617.JPG', label: 'Photoshoot 2'},
        {img: 'IMG_7646.JPG', label: 'Photoshoot 3'},
        {img: 'IMG_7786.JPG', label: 'Photoshoot 4'},
        {img: 'IMG_0008.JPG', label: 'Photoshoot 5'},
        {img: 'IMG_0022.JPG', label: 'Photoshoot 6'},
      ],
    },
    {
      id: 'p3',
      name: 'Facials',
      desc: 'A facial in a warm, dim room, meant to slow your breathing.',
      details: 'A calm, unhurried treatment designed to leave your skin fresh and your mind quiet — the ideal start to an afternoon, especially before a portrait session.',
      features: ['50-minute treatment', 'Warm, softly lit treatment room', 'Tea and a quiet room afterwards'],
      slides: [
        {img: 'IMG_7998.PNG', label: 'Photoshoot 1'},
        {img: 'IMG_2151.JPG', label: 'Photoshoot 2'},
        {img: 'IMG_2335.JPG', label: 'Photoshoot 3'},
      ],
    },
    {
      id: 'p4',
      name: 'Pedicure & Manicure',
      desc: 'Hands and feet, finished to a flawless shine.',
      details: 'Soak, shape and polish for hands and feet in a relaxed, unhurried appointment that leaves nails neat and skin soft.',
      features: ['Hand and foot care', 'Shaping and polish', 'Easy to book alongside a facial or sitting'],
      slides: [
        
        {img: 'IMG_2241.JPG', label: 'Photoshoot 1'},
      ],
    },
    {
      id: 'p5',
      name: 'Teeth Whitening',
      desc: 'A safe and effective way to brighten your smile.',
      details: 'A professional whitening treatment in a comfortable chair with no rush — a good finishing touch before a portrait session or a big occasion.',
      features: ['Comfortable, unhurried appointment', 'Great before a portrait session', 'Ask us about suitability'],
      slides: [
        {img: 'IMG_7997.JPG', label: 'Photoshoot 1'},
        {img: 'IMG_7996.JPG', label: 'Photoshoot 2'},
        {img: 'IMG_3246.JPG', label: 'Photoshoot 3'},
        {img: 'IMG_6423.JPG', label: 'Photoshoot 4'},
      ],
    },
    {
      id: 'p6',
      name: 'Teeth Whitening',
      desc: 'A safe and effective way to brighten your smile.',
      details: 'A professional whitening treatment in a comfortable chair with no rush — a good finishing touch before a portrait session or a big occasion.',
      features: ['Comfortable, unhurried appointment', 'Great before a portrait session', 'Ask us about suitability'],
      slides: [
        {img: 'IMG_5378.JPG', label: 'Photoshoot 1'},
        {img: 'IMG_5855.JPG', label: 'Photoshoot 2'},
        {img: 'IMG_6403.JPG', label: 'Photoshoot 3'},
      ],
    },
  ];

  products.forEach((p, i) => {
    try {
      // a product with no slides listed still gets one placeholder slide
      const slideList = (p.slides && p.slides.length) ? p.slides : [{label: 'Coming soon'}];
      const features = Array.isArray(p.features) ? p.features : [];
      const num = String(i + 1).padStart(2, '0');

      const block = document.createElement('div');
      block.className = 'product-block';
      block.innerHTML = `
        <div class="product-media">
          <div class="carousel" data-carousel="${esc(p.id)}" role="region" aria-roledescription="carousel" aria-label="${esc(p.name)} photos">
            <div class="carousel-viewport">
              <div class="carousel-track" id="track-${esc(p.id)}">
                ${slideList.map((s) => `
                  <div class="carousel-slide ${esc(s.tone || '')}${(s.img || s.tone) ? '' : ' img-missing'}">
                    ${s.img ? `<img src="${esc(pic(s.img))}" alt="${esc(p.name)}${s.label ? ' — ' + esc(s.label) : ''}" draggable="false">` : ''}
                  </div>`).join('')}
              </div>
              <button type="button" class="carousel-btn prev" aria-label="Previous photo">‹</button>
              <button type="button" class="carousel-btn next" aria-label="Next photo">›</button>
            </div>
          </div>
        </div>
        <div class="product-body">
          <div class="product-index">${num} / ${String(products.length).padStart(2, '0')}</div>
          <h3>${esc(p.name)}</h3>
          <p class="desc">${esc(p.desc || '')}</p>
          ${p.details ? `<p class="details">${esc(p.details)}</p>` : ''}
          ${features.length ? `<ul class="product-features">${features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
          <div class="product-cta">
            <a class="btn btn-primary" href="https://wa.me/${esc(SITE.whatsapp)}?text=${encodeURIComponent('Hi, I would like to book: ' + p.name)}" target="_blank" rel="noopener">Book on WhatsApp</a>
            ${SITE.bookingPage ? `<a class="btn btn-outline" href="${esc(SITE.bookingPage)}">Book online</a>` : ''}
          </div>
        </div>`;
      productGrid.appendChild(block);

      try {
        initCoverflow(block);
      } catch (err) {
        // 3D mode failed for this product: drop back to the plain swipeable row, still fully usable
        console.error('Carousel could not start for "' + p.id + '", showing the plain version instead.', err);
        const c = block.querySelector('.carousel');
        if (c) c.classList.remove('is-coverflow', 'no-anim', 'is-single');
      }
    } catch (err) {
      console.error('Could not build product "' + (p && p.id) + '".', err);
    }
  });
}


// =====================================================================
// POLISH: header shadow once you scroll, and a soft fade-up as sections
// come into view (skipped for people who prefer reduced motion)
// =====================================================================
(function () {
  const header = document.querySelector('header.site');
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || !('IntersectionObserver' in window)) return;

  const targets = document.querySelectorAll(
    '.hero > *, .offer-card, .quote, .cta-band, .work-card, .package-card, ' +
    '.booking-form, .contact-form, .info-block, .map-block, .product-block, .page-head'
  );
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        const el = en.target;
        el.classList.add('in');
        io.unobserve(el);
        // once it has faded in, hand control back to the element's normal styles (hover lifts etc.)
        setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.transitionDelay = ''; }, 1300);
      }
    });
  }, { threshold: 0.12 });
  targets.forEach((el) => {
    el.classList.add('reveal');
    el.style.transitionDelay = (Array.prototype.indexOf.call(el.parentNode.children, el) % 4) * 90 + 'ms';
    io.observe(el);
  });
})();


// =====================================================================
// LIFE: the details that make the site feel alive rather than static.
// All of it is skipped for visitors who prefer reduced motion.
// =====================================================================
(function () {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // --- floating "chat on WhatsApp" button (every page) ---
  const wa = document.createElement('a');
  wa.className = 'wa-float';
  wa.href = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent('Hi, I would like to make an enquiry.')}`;
  wa.target = '_blank';
  wa.rel = 'noopener';
  wa.setAttribute('aria-label', 'Chat on WhatsApp');
  wa.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.2-.4.2-.4.700-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200 5.300 5.300 0 0 0 1.100 2.800 12 12 0 0 0 4.600 4c1.700.7 2.400.8 3.200.7a2.700 2.700 0 0 0 1.800-1.300 2.200 2.200 0 0 0 .2-1.300c-.1-.1-.3-.2-.5-.3z"/></svg>';
  document.body.appendChild(wa);

  // --- thin gold progress line along the top while scrolling ---
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.appendChild(bar);
  const updateBar = () => {
    const d = document.documentElement;
    const max = d.scrollHeight - d.clientHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
  };
  window.addEventListener('scroll', updateBar, { passive: true });
  window.addEventListener('resize', updateBar);
  updateBar();

  // --- home page: scrolling ticker and optional count-up numbers under the hero ---
  const hero = document.querySelector('.hero');
  let after = hero;   // ⭐ FIXED: this missing line stopped the ticker
    if (hero && Array.isArray(SITE.marquee) && SITE.marquee.length) {   // ⭐ FIXED
      const m = document.createElement('div');
      m.className = 'marquee';
      m.setAttribute('aria-hidden', 'true');
      const t = document.createElement('div');
      t.className = 'marquee-track';
      for (let k = 0; k < 8; k++) {            // ⭐ CHANGED: 8 copies so the strip is never empty
        SITE.marquee.forEach((word) => {
          const sp = document.createElement('span');
          sp.textContent = word;
          t.appendChild(sp);
        });
      }
      m.appendChild(t);
      after.insertAdjacentElement('afterend', m);
      after = m;
      // ⭐ ADDED START: moves the text from right to left
      m.style.overflow = 'hidden';
      t.style.display = 'flex';
      t.style.width = 'max-content';
      t.style.whiteSpace = 'nowrap';
      t.style.animation = 'none';              // switch off the CSS animation
      t.animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],   // ⭐ CHANGED: right to left
        { duration: 60000, iterations: Infinity, easing: 'linear' }   // smaller number = faster
      );
      // ⭐ ADDED END
    }

  if (calm) return;

  // --- hero headline: words rise into place one after another ---
  const h1 = document.querySelector('.hero h1');
  if (h1) {
    let w = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const outer = document.createElement('span');
            outer.className = 'word';
            const inner = document.createElement('span');
            inner.textContent = part;
            inner.style.animationDelay = (0.15 + w * 0.09) + 's';
            w++;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(h1);
  }

  // --- hero photo drifts a little slower than the page as you scroll ---
  const heroImg = document.querySelector('.hero-art img');
  if (heroImg) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        heroImg.style.translate = '0 ' + Math.min(60, window.scrollY * 0.08).toFixed(1) + 'px';
        ticking = false;
      });
    }, { passive: true });
  }

  if (!fine) return;

  // --- soft gold light follows the mouse across the page ---
  const glow = document.createElement('div');
  glow.className = 'cursor-glow';
  document.body.appendChild(glow);
  let gx = -400, gy = -400, tx = -400, ty = -400, shown = false;
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!shown) { shown = true; glow.style.opacity = '1'; gx = tx; gy = ty; }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { glow.style.opacity = '0'; shown = false; });
  (function loop() {
    gx += (tx - gx) * 0.14;
    gy += (ty - gy) * 0.14;
    glow.style.transform = 'translate3d(' + (gx - 200) + 'px,' + (gy - 200) + 'px,0)';
    requestAnimationFrame(loop);
  })();

  // --- cards get a spotlight that follows the pointer ---
  const spotSel = '.offer-card, .work-card, .package-card, .booking-form, .contact-form';
  document.querySelectorAll(spotSel).forEach((c) => c.classList.add('spot'));
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.spot');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
})();