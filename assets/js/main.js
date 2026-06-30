/* =======================================================
   Paweł Binda — interactions
   ======================================================= */
document.addEventListener('DOMContentLoaded', () => {

  /* ---- Navbar scroll state ---- */
  const nav = document.querySelector('.nav');
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Mobile menu ---- */
  const burger = document.querySelector('.nav__burger');
  const menu = document.querySelector('.mobile-menu');
  if (burger && menu) {
    burger.addEventListener('click', () => menu.classList.add('open'));
    menu.querySelector('.close')?.addEventListener('click', () => menu.classList.remove('open'));
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));
  }

  /* ---- Scroll reveal ---- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---- Animated counters ---- */
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const dec = (el.dataset.dec === '1');
    const dur = 1600; const start = performance.now();
    const suffix = el.dataset.suffix || '';
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      let val = target * eased;
      el.textContent = (dec ? val.toFixed(1).replace('.', ',') : Math.floor(val).toLocaleString('pl-PL')) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = (dec ? target.toFixed(1).replace('.', ',') : target.toLocaleString('pl-PL')) + suffix;
    };
    requestAnimationFrame(step);
  };
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { animateCount(e.target); countIO.unobserve(e.target); } });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(el => countIO.observe(el));

  /* ---- FAQ accordion ---- */
  document.querySelectorAll('.faq-item').forEach(item => {
    const q = item.querySelector('.faq-q');
    const a = item.querySelector('.faq-a');
    q.addEventListener('click', () => {
      const open = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('open'); i.querySelector('.faq-a').style.maxHeight = null;
      });
      if (!open) { item.classList.add('open'); a.style.maxHeight = a.scrollHeight + 'px'; }
    });
  });

  /* ---- Pricing tabs ---- */
  const ptabs = document.querySelectorAll('.price-tab');
  if (ptabs.length) {
    ptabs.forEach(tab => tab.addEventListener('click', () => {
      ptabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.price-group').forEach(g => g.classList.remove('active'));
      document.getElementById('pg-' + tab.dataset.tab)?.classList.add('active');
    }));
  }

  /* ---- Before / After sliders ---- */
  document.querySelectorAll('.ba').forEach(ba => {
    const after = ba.querySelector('.after');
    const handle = ba.querySelector('.handle');
    let dragging = false;
    const move = (clientX) => {
      const rect = ba.getBoundingClientRect();
      let pct = ((clientX - rect.left) / rect.width) * 100;
      pct = Math.max(2, Math.min(98, pct));
      after.style.clipPath = `inset(0 0 0 ${pct}%)`;
      handle.style.left = pct + '%';
    };
    const down = () => dragging = true;
    const up = () => dragging = false;
    handle.addEventListener('mousedown', down);
    window.addEventListener('mouseup', up);
    window.addEventListener('mousemove', e => dragging && move(e.clientX));
    handle.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchend', up);
    window.addEventListener('touchmove', e => dragging && move(e.touches[0].clientX), { passive: true });
  });

  /* ---- Booking multi-step form ---- */
  initBooking();

  /* ---- Year ---- */
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
});

/* ===== Booking ===== */
function initBooking() {
  const form = document.getElementById('booking');
  if (!form) return;
  const steps = [...form.querySelectorAll('.fstep')];
  const dots = [...form.querySelectorAll('.step-dot')];
  let cur = 0;
  const state = { service: '', date: '', time: '' };

  const show = (i) => {
    steps.forEach((s, n) => s.classList.toggle('active', n === i));
    dots.forEach((d, n) => {
      d.classList.toggle('active', n === i);
      d.classList.toggle('done', n < i);
    });
    cur = i;
  };

  // service choices
  form.querySelectorAll('[data-service]').forEach(c => c.addEventListener('click', () => {
    form.querySelectorAll('[data-service]').forEach(x => x.classList.remove('sel'));
    c.classList.add('sel'); state.service = c.dataset.service;
  }));
  // time slots
  form.querySelectorAll('.slot').forEach(s => s.addEventListener('click', () => {
    form.querySelectorAll('.slot').forEach(x => x.classList.remove('sel'));
    s.classList.add('sel'); state.time = s.textContent;
  }));

  form.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => {
    // light validation
    if (cur === 0 && !state.service) { flash('Wybierz usługę, aby kontynuować'); return; }
    if (cur === 1) {
      const date = form.querySelector('#bk-date').value;
      if (!date || !state.time) { flash('Wybierz datę i godzinę'); return; }
      state.date = date;
      // fill summary
      form.querySelector('#sum-service').textContent = state.service;
      form.querySelector('#sum-date').textContent = formatDate(date) + ', ' + state.time;
    }
    show(Math.min(cur + 1, steps.length - 1));
  }));
  form.querySelectorAll('[data-prev]').forEach(b => b.addEventListener('click', () => show(Math.max(cur - 1, 0))));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.querySelector('#bk-name').value.trim();
    const phone = form.querySelector('#bk-phone').value.trim();
    if (!name || !phone) { flash('Podaj imię i numer telefonu'); return; }
    document.getElementById('booking-wrap').innerHTML = `
      <div class="form-success">
        <div class="ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div>
        <h3 style="margin-bottom:10px">Rezerwacja przyjęta — dziękujemy!</h3>
        <p class="lead" style="margin:0 auto 8px">${name}, Twoja prośba o wizytę (${state.service}) na <strong>${formatDate(state.date)}, ${state.time}</strong> została zapisana.</p>
        <p style="color:var(--muted)">Recepcja potwierdzi termin telefonicznie pod numerem <strong>${phone}</strong>. W pilnych sprawach dzwoń: <strong>509 898 747</strong>.</p>
        <a href="index.html" class="btn btn--dark" style="margin-top:24px">Wróć na stronę główną</a>
      </div>`;
  });

  function flash(msg) {
    let t = document.getElementById('bk-flash');
    if (!t) { t = document.createElement('div'); t.id = 'bk-flash';
      t.style.cssText = 'position:fixed;bottom:26px;left:50%;transform:translateX(-50%);background:#0e2a33;color:#fff;padding:13px 22px;border-radius:100px;z-index:2000;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.3);font-size:.9rem';
      document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = '1';
    clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = '0', 2600);
    t.style.transition = 'opacity .4s';
  }
  show(0);
}
function formatDate(d) {
  try {
    return new Date(d).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
  } catch (e) { return d; }
}
