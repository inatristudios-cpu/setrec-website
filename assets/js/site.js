/* SETREC website. No dependencies. */
(() => {
  // Where the public APK lives. Each SETREC release is mirrored here by the app repo's
  // "Publish APK to website" GitHub Action, so this page always offers the latest build.
  const REPO = 'inatristudios-cpu/setrec-website';
  const APK = 'SETREC.apk';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile menu ---------- */
  const btn = document.querySelector('.menu-btn');
  const panel = document.getElementById('mobile-panel');
  if (btn && panel) {
    btn.addEventListener('click', () => {
      const open = panel.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    panel.addEventListener('click', e => {
      if (e.target.closest('a')) { panel.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  }

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- A believable DJ mix, 3 bands at 128 BPM ---------- */
  // Deterministic noise so every canvas looks like the same track.
  const rand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const BEAT = 22; // columns per beat
  function bands(i) {
    const beat = i / BEAT;
    const inBeat = (i % BEAT) / BEAT;
    const bar = Math.floor(beat / 4);
    const phrase = Math.floor(bar / 8);
    const breakdown = phrase % 4 === 3 && bar % 8 < 4;          // a breakdown now and then
    const energy = 0.75 + 0.25 * Math.sin(bar * 0.35);
    const kick = breakdown ? 0 : Math.exp(-inBeat * 7.5);
    const low = Math.min(1, (0.42 + 0.58 * kick) * energy + rand(i) * 0.08);
    const offbeat = Math.exp(-Math.abs(inBeat - 0.5) * 18);
    const mid = Math.min(1, (breakdown ? 0.5 + 0.25 * Math.sin(i / 9) : 0.24 + 0.2 * offbeat) * energy + rand(i + 9) * 0.1);
    const hat = Math.exp(-((inBeat * 4) % 1) * 9);
    const high = Math.min(1, (0.12 + (breakdown ? 0.08 : 0.32) * hat) + rand(i + 3) * 0.1);
    return [low, mid, high];
  }
  const COLORS = ['#0055e1', '#ffa600', '#ffffff'];

  function waveform(canvas, opts) {
    const ctx = canvas.getContext('2d');
    const col = opts.col || 3;
    let w = 0, h = 0, offset = opts.start || 0, raf = 0, visible = true;
    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const mid = h / 2, n = Math.ceil(w / col) + 1, gap = col > 2 ? 1 : 0;
      const first = Math.floor(offset);
      const shift = (offset - first) * col;
      for (let k = 0; k < n; k++) {
        const b = bands(first + k);
        const x = k * col - shift;
        // CDJ layering: blue (low) widest, amber (mid) over it, white (high) innermost.
        for (let j = 0; j < 3; j++) {
          const amp = b[j] * (j === 0 ? 1 : j === 1 ? 0.72 : 0.45) * mid * (opts.gain || 0.92);
          ctx.fillStyle = COLORS[j];
          ctx.globalAlpha = j === 2 ? 0.95 : 1;
          ctx.fillRect(x, mid - amp, col - gap, amp * 2);
        }
      }
      ctx.globalAlpha = 1;
      if (opts.playhead) {
        ctx.fillStyle = '#ff4d4d';
        ctx.fillRect(Math.round(w * opts.playhead), 0, 2, h);
      }
      if (opts.fade) {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.12, 'rgba(0,0,0,0)');
        g.addColorStop(.88, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    };
    let last = 0;
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = last ? Math.min(64, t - last) : 16; last = t;
      offset += (opts.speed || 0.5) * dt / 16;
      draw();
    };
    size(); draw();
    addEventListener('resize', () => { size(); draw(); });
    if (!reduced) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; }).observe(canvas);
      }
      raf = requestAnimationFrame(tick);
    }
  }

  document.querySelectorAll('canvas[data-wave]').forEach(c => {
    const kind = c.dataset.wave;
    if (kind === 'phone') waveform(c, { col: 2, speed: 0.45, playhead: 0.8, start: 900 });
    else if (kind === 'card') waveform(c, { col: 3, speed: 0.35, start: 300 });
    else waveform(c, { col: 4, speed: 0.4, fade: true, gain: 0.8 });
  });

  /* ---------- Meters and running timer in the hero phone ---------- */
  const meters = [...document.querySelectorAll('[data-meter]')];
  const dbs = [...document.querySelectorAll('[data-db]')];
  const timer = document.querySelector('[data-timer]');
  let secs = 1 * 3600 + 12 * 60 + 47;
  const fmt = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':');
  if (timer && !reduced) setInterval(() => { timer.textContent = fmt(++secs); }, 1000);
  if (meters.length && !reduced) {
    let i = 0;
    setInterval(() => {
      i += 3;
      const [low, mid] = bands(i);
      meters.forEach((m, k) => {
        const lvl = Math.min(0.97, 0.45 + low * 0.38 + mid * 0.12 + (k ? -0.03 : 0) + Math.random() * 0.04);
        m.style.setProperty('--lvl', (lvl * 100).toFixed(1) + '%');
        if (dbs[k]) dbs[k].textContent = Math.round((lvl - 1) * 30);
      });
    }, 90);
  }

  /* ---------- Latest release (version, size, date, SHA-256, notes) ---------- */
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const notesHtml = md => {
    const lines = md.replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean)
      .filter(l => !/^#+\s/.test(l) && !/sha-?1|signed with|\.aab|\.apk`?:/i.test(l));
    const items = lines.filter(l => /^[-*]\s/.test(l)).map(l => '<li>' + inline(l.slice(2)) + '</li>');
    const paras = lines.filter(l => !/^[-*]\s/.test(l)).slice(0, 2).map(l => '<p>' + inline(l) + '</p>');
    return paras.join('') + (items.length ? '<ul>' + items.join('') + '</ul>' : '');
  };
  const inline = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');

  fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(rel => {
      const asset = (rel.assets || []).find(a => a.name === APK);
      const version = (rel.tag_name || '').replace(/^v/, '');
      if (version) document.querySelectorAll('[data-version]').forEach(el => { el.textContent = version; });
      if (asset) {
        document.querySelectorAll('[data-size]').forEach(el => { el.textContent = (asset.size / 1048576).toFixed(1) + ' MB'; });
        if (asset.digest && asset.digest.startsWith('sha256:')) {
          const sha = document.querySelector('[data-sha]');
          if (sha) { sha.textContent = asset.digest.slice(7); sha.closest('[data-sha-wrap]').hidden = false; }
        }
      }
      const date = rel.published_at && new Date(rel.published_at);
      if (date) document.querySelectorAll('[data-date]').forEach(el => {
        el.textContent = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
      });
      const notes = rel.body && notesHtml(rel.body);
      if (notes) {
        const box = document.querySelector('[data-notes]');
        if (box) { box.innerHTML = notes; box.closest('[data-notes-wrap]').hidden = false; }
      }
    })
    .catch(() => { /* Offline or rate-limited: the static values and the download link still work. */ });
})();
