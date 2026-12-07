/* مرسمة — الإقلاع: تحميل، اختصارات، PWA */
(function () {
  const M = window.M;

  function loadFromHash() {
    if (!location.hash.startsWith('#p=')) return false;
    try {
      const json = LZString.decompressFromEncodedURIComponent(location.hash.slice(3));
      const obj = JSON.parse(json);
      if (obj.app !== 'marsama') return false;
      M.deserialize(obj);
      history.replaceState(null, '', location.pathname);
      return true;
    } catch (e) { return false; }
  }

  function escHTML(x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // جولة 158: لينك تحدي — ?ch=الكلمة&n=الاسم
  function challengeFromURL() {
    let q;
    try { q = new URLSearchParams(location.search); } catch (e) { return false; }
    const w = (q.get('ch') || '').trim().slice(0, 24);
    if (!w) return false;
    const n = (q.get('n') || '').trim().slice(0, 16);
    // شغل صاحب الجهاز ما يتمسحش عشان فتح لينك تحدي
    try {
      const raw = localStorage.getItem('marsama:autosave');
      if (raw) {
        let o = {};
        try { o = JSON.parse(raw) || {}; } catch (e) {}
        const nm = String(o.name || '');
        if (nm.indexOf('تحدي:') !== 0) {
          localStorage.setItem('marsama:autosave:bak', raw);
          // نسخة في المعرض كمان — شغل صاحب الجهاز ما يضيعش لو حصل أي حاجة
          const list = JSON.parse(localStorage.getItem('marsama:gallery') || '[]');
          const item = {
            id: 'g' + Date.now().toString(36), name: (nm || 'شغلك السابق') + ' (قبل التحدي)',
            date: Date.now(), w: o.w || 32, h: o.h || 32,
            frames: (o.frames && o.frames.length) || 1, demo: 0, thumb: '', data: raw,
          };
          const ix = list.findIndex(g => g && g.name === item.name);
          if (ix >= 0) list[ix] = item; else list.unshift(item);
          while (list.length > 40) list.pop();
          localStorage.setItem('marsama:gallery', JSON.stringify(list));
        }
      }
    } catch (e) {}
    M.newProject(32, 32, 'تحدي: ' + w);
    M.renderAll();
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    setTimeout(() => showChallengeBanner(w, n), 80);
    return true;
  }

  function showChallengeBanner(word, name) {
    const stage = document.getElementById('stage');
    if (!stage || document.getElementById('ch-banner')) return;
    const el = document.createElement('div');
    el.id = 'ch-banner';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="ch-txt"><b>' + escHTML(name || 'صاحبك') + '</b> بيتحداك ترسم: <b>' + escHTML(word) + '</b></span>' +
      '<button type="button" class="ch-btn" id="ch-send">ابعت ردك</button>' +
      '<button type="button" class="ch-x" id="ch-x" aria-label="اقفل التحدي" title="اقفل التحدي"><svg class="ic" aria-hidden="true"><use href="#i-x"></use></svg></button>';
    stage.insertBefore(el, stage.firstChild);
    const x = document.getElementById('ch-x');
    if (x) x.onclick = () => { el.remove(); if (M.fitZoom) M.fitZoom(); };
    const sb = document.getElementById('ch-send');
    if (sb) sb.onclick = () => { if (M.openExport) M.openExport(); };
    if (M.fitZoom) setTimeout(() => M.fitZoom(), 60);
  }

  // جولة 158ج: لو آخر حاجة كانت رسمة تحدي، احفظها في المعرض وارجّع شغل صاحب الجهاز
  function rescueChallengeSave() {
    try {
      const bak = localStorage.getItem('marsama:autosave:bak');
      if (!bak) return false;
      const raw = localStorage.getItem('marsama:autosave');
      let o = null;
      try { o = raw ? JSON.parse(raw) : null; } catch (e) {}
      if (o && String(o.name || '').indexOf('تحدي:') === 0) {
        const list = JSON.parse(localStorage.getItem('marsama:gallery') || '[]');
        list.unshift({
          id: 'g' + Date.now().toString(36), name: o.name, date: Date.now(),
          w: o.w || 32, h: o.h || 32, frames: (o.frames && o.frames.length) || 1,
          demo: 0, thumb: '', data: raw,
        });
        while (list.length > 40) list.pop();
        localStorage.setItem('marsama:gallery', JSON.stringify(list));
      }
      localStorage.setItem('marsama:autosave', bak);
      localStorage.removeItem('marsama:autosave:bak');
      return true;
    } catch (e) { return false; }
  }

  function loadAutosave() {
    try {
      const raw = localStorage.getItem('marsama:autosave');
      if (!raw) return false;
      const obj = JSON.parse(raw);
      if (obj.app !== 'marsama') return false;
      M.deserialize(obj);
      return true;
    } catch (e) { return false; }
  }

  function starterArt() {
    // لوحة ترحيبية صغيرة تعلّم الأدوات — مربع ٣٢×٣٢ (مقاس رسم طبيعي مش شريط أفقي)
    M.newProject(32, 32, 'أول رسمة');
    const ctx = M.layer().canvas.getContext('2d');
    // سماء متدرجة
    const sky = ['#1a1c2c', '#29366f', '#3b5dc9'];
    for (let y = 0; y < 20; y++) {
      ctx.fillStyle = sky[Math.min(2, Math.floor(y / 7))];
      ctx.fillRect(0, y, 32, 1);
    }
    ctx.fillStyle = '#fee761'; ctx.fillRect(23, 4, 5, 5); // شمس
    ctx.fillStyle = '#fff'; ctx.fillRect(24, 5, 2, 2);
    // أرض
    ctx.fillStyle = '#3e8948'; ctx.fillRect(0, 20, 32, 12);
    ctx.fillStyle = '#63c74d';
    for (let x = 0; x < 32; x += 5) ctx.fillRect(x, 20, 2, 1);
    // شجرة
    ctx.fillStyle = '#7a5c3e'; ctx.fillRect(6, 16, 3, 5);
    ctx.fillStyle = '#265c42'; ctx.fillRect(3, 8, 9, 8);
    ctx.fillStyle = '#3e8948'; ctx.fillRect(5, 9, 3, 3);
    // قطة بسيطة
    ctx.fillStyle = '#f4f4f4';
    ctx.fillRect(17, 22, 6, 4); ctx.fillRect(21, 20, 4, 4);
    ctx.fillRect(21, 19, 1, 1); ctx.fillRect(24, 19, 1, 1); // ودن
    ctx.fillStyle = '#000'; ctx.fillRect(22, 21, 1, 1); ctx.fillRect(24, 21, 1, 1);
    ctx.fillStyle = '#f4f4f4'; ctx.fillRect(16, 21, 1, 4); // ذيل
    M.renderAll();
  }

  function shortcuts() {
    const map = { b: 'pencil', e: 'eraser', l: 'line', r: 'rect', o: 'ellipse', g: 'fill', i: 'picker', s: 'spray', d: 'shade', m: 'select', x: 'text', n: 'dither', j: 'hatch', k: 'grid', a: 'gradient', w: 'wand', c: 'curve' };
    document.addEventListener('keydown', ev => {
      const tag = (ev.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        ev.shiftKey ? M.redo() : M.undo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') { ev.preventDefault(); M.redo(); return; }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
        ev.preventDefault(); M.saveToGallery(); return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'c') {
        if (M.copySelection && M.copySelection()) { ev.preventDefault(); return; }
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'x') {
        if (M.cutSelection && M.cutSelection()) { ev.preventDefault(); return; }
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'a') {
        ev.preventDefault(); M.selectAll(); return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'v') {
        if (M.pasteFloat && M.pasteFloat()) { ev.preventDefault(); return; }
      }
      if (ev.altKey && ev.key.startsWith('Arrow')) {
        ev.preventDefault();
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
        if (d) M.nudgeLayer(d[0] * (ev.shiftKey ? 10 : 1), d[1] * (ev.shiftKey ? 10 : 1));
        return;
      }
      // جولة 94: Shift+S = ظل تلقائي للطبقة
      if (ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key.toLowerCase() === 's') {
        ev.preventDefault();
        if (M.autoShade) M.autoShade();
        return;
      }
      if (M.selFloat) {
        const fk = ev.key.toLowerCase();
        if (fk === 'h') { M.flipFloat('x'); return; }
        if (fk === 'v') { M.flipFloat('y'); return; }
        if (fk === 't') { M.flipFloat('rot'); return; }
        if (fk === 's') { M.stampFloat(); return; }
        if (fk === 'arrowleft') { ev.preventDefault(); M.nudgeFloat(-1, 0, ev.shiftKey); return; }
        if (fk === 'arrowright') { ev.preventDefault(); M.nudgeFloat(1, 0, ev.shiftKey); return; }
        if (fk === 'arrowup') { ev.preventDefault(); M.nudgeFloat(0, -1, ev.shiftKey); return; }
        if (fk === 'arrowdown') { ev.preventDefault(); M.nudgeFloat(0, 1, ev.shiftKey); return; }
        if (fk === '=' || fk === '+') { M.scaleFloat(2); return; }
        if (fk === '-') { M.scaleFloat(0.5); return; }
      }
      if (!M.selFloat) { // H/V من غير تحديد: قلب الطبقة كلها
        const lk = ev.key.toLowerCase();
        if (lk === 'h') { M.flipLayer('x'); return; }
        if (lk === 'v') { M.flipLayer('y'); return; }
      }
      if (ev.key === '[') { M.setBrush(M.brush - 1); return; }
      if (ev.key === ']') { M.setBrush(M.brush + 1); return; }
      if (ev.key === '?' || ev.key === '؟') { document.getElementById('btn-keys').click(); return; }
      if (!M.selFloat && (ev.key === '=' || ev.key === '+')) { M.zoom = Math.min(64, M.zoom + 1); M.applyZoom(); return; }
      if (!M.selFloat && ev.key === '-') { M.zoom = Math.max(2, M.zoom - 1); M.applyZoom(); return; }
      const t = map[ev.key.toLowerCase()];
      if (t) M.selectTool(t);
      if (ev.key === ',' || ev.key === '،') { M.stepFrame(-1); return; }
      if (ev.key === '.' || ev.key === '٫') { M.stepFrame(1); return; }
      if (ev.key === ' ') { ev.preventDefault(); M.togglePlay(); }
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); M.deleteSelection(); }
      if (ev.key === 'Enter' && M.selFloat) { ev.preventDefault(); M.commitFloat(); }
      if (ev.key === 'Escape') { if (M._presenting) { M.exitPresent(); return; } if (M.cancelCurve) M.cancelCurve(); M.cancelFloat(); M.sel = null; }
    });
  }

  function registerSW() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  // تلميح واحد بس على الكانفس، بيختفي أول ما المستخدم يلمس اللوحة
  function coach() {
    const el = document.getElementById('coach');
    if (!el) return;
    try { if (localStorage.getItem('marsama:coached')) return; } catch (e) {}
    el.classList.remove('hidden');
    // جولة 132: التنبيه بياخد مكانه لوحده — شارة الحفظ بتستخبى وهو ظاهر
    const _badge = document.getElementById('save-note');
    if (_badge && !_badge.classList.contains('sn-err')) _badge.classList.remove('sn-show');
    const hide = () => {
      el.classList.add('hidden');
      try { localStorage.setItem('marsama:coached', '1'); } catch (e) {}
    };
    const t = setTimeout(hide, 12000);
    const holder = document.getElementById('canvas-holder');
    if (holder) holder.addEventListener('pointerdown', () => { clearTimeout(t); hide(); }, { once: true });
  }

  // رسالة قصيرة في شريط فوق الكانفس (مش توست) — عشان ما تغطيش زرار ولا مصغّرة فريم
  // جولة 134: متاحة لباقي الملفات (تلميح «نسخ» بعد أول فريم)
  function coachMsg(txt, ms) {
    const el = document.getElementById('coach');
    if (!el) return;
    const badge = document.getElementById('save-note');
    if (badge && badge.classList.contains('sn-err')) return;
    el.textContent = txt;
    el.classList.add('tiny');
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), ms || 6000);
  }

  window.M = window.M || {};
  window.M.coachMsg = coachMsg;

  // جولة 135: «...» في الهيدر — الباقي من أزرار الشريط العلوي في شيت واحد
  function initTopMore() {
    const btn = document.getElementById('btn-more');
    const menu = document.getElementById('top-more-menu');
    if (!btn || !menu) return;
    btn.onclick = () => {
      const list = [...menu.querySelectorAll('button')];
      const rows = list.map((b, i) => {
        const use = b.querySelector('use');
        const href = use ? use.getAttribute('href') : '#i-tools';
        const label = (b.querySelector('.tl') || {}).textContent || b.title || '';
        return '<button class="export-item tm-item" data-i="' + i + '">' +
          '<span class="ei"><svg class="ic" aria-hidden="true"><use href="' + href + '"></use></svg></span>' +
          '<span class="et"><b>' + label + '</b></span></button>';
      }).join('');
      M.openModal('<h2>المزيد</h2><div class="export-list tm-grid">' + rows + '</div>' +
        '<div class="mbtns"><button class="mbtn" id="tm-close">إغلاق</button></div>');
      document.querySelectorAll('#modal .tm-item').forEach(el => {
        el.onclick = () => {
          const target = list[+el.dataset.i];
          M.closeModal();
          if (target) setTimeout(() => target.click(), 30);
        };
      });
      const c = document.getElementById('tm-close');
      if (c) c.onclick = M.closeModal;
    };
  }

  // مثال متحرك جاهز: كورة بتتنطط في ٦ فريمات — المستخدم يشوف قيمة التطبيق قبل ما يرسم حاجة
  let demoT = null;
  function demoAnim() {
    try {
      M.newProject(48, 32, 'كرة بتتنطط');
      const s = M.state;
      const mkFrame = () => ({ layers: s.frames[0].layers.map(l => M.makeLayer(l.name, s.w, s.h)) });
      while (s.frames.length < 6) s.frames.push(mkFrame());
      const H = [0, 8, 15, 8, 0, 4];
      const STARS = [[5, 4], [13, 9], [34, 5], [41, 11], [27, 3]];
      s.frames.forEach((f, i) => {
        const ctx = f.layers[0].canvas.getContext('2d');
        ctx.clearRect(0, 0, 48, 32);
        // سما بليل بتتدرّج + نجوم + قمر
        ctx.fillStyle = '#171a2b'; ctx.fillRect(0, 0, 48, 27);
        ctx.fillStyle = '#1d2138'; ctx.fillRect(0, 8, 48, 19);
        ctx.fillStyle = '#252a45'; ctx.fillRect(0, 15, 48, 12);
        STARS.forEach(([sx, sy], k) => {
          ctx.fillStyle = (k + i) % 3 === 0 ? '#8fa2e0' : '#55639b';
          ctx.fillRect(sx, sy, 1, 1);
        });
        ctx.fillStyle = '#f4ecb0';
        ctx.beginPath(); ctx.arc(39, 7, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1d2138';
        ctx.beginPath(); ctx.arc(41.5, 5.5, 3.6, 0, Math.PI * 2); ctx.fill();
        // أرضية
        ctx.fillStyle = '#2b3a2f'; ctx.fillRect(0, 27, 48, 5);
        ctx.fillStyle = '#4f9e5c'; ctx.fillRect(0, 27, 48, 1);
        const y = 26 - H[i];
        const squash = (i === 0 || i === 4);
        const stretch = (i === 2);
        const shW = Math.max(2.5, 9 - H[i] * 0.38);
        ctx.fillStyle = 'rgba(0,0,0,.4)';
        ctx.beginPath(); ctx.ellipse(24, 27, shW, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        // غبار عند اللمس
        if (squash) {
          ctx.fillStyle = 'rgba(200,220,255,.45)';
          ctx.fillRect(16, 25, 1, 1); ctx.fillRect(31, 25, 1, 1);
          ctx.fillRect(14, 26, 1, 1); ctx.fillRect(33, 26, 1, 1);
        }
        ctx.fillStyle = '#e43b44';
        if (squash) { ctx.beginPath(); ctx.ellipse(24, y - 1, 6, 2.6, 0, 0, Math.PI * 2); ctx.fill(); }
        else if (stretch) { ctx.beginPath(); ctx.ellipse(24, y - 5, 3.2, 5, 0, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(24, y - 4, 4, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,.65)';
        ctx.fillRect(22, y - (squash ? 2 : 7), 2, 2);
        f.delay = 1;
      });
      s.activeFrame = 0;
      M.renderAll();
      if (M.setFramesCollapsed) M.setFramesCollapsed(false, true);
      if (M.togglePlay) M.togglePlay();
      // بعد دورتين العرض بيقف لوحده وبيختار فريم ٣: الطريق من «شفت» لـ«عدّلت»
      clearTimeout(demoT);
      demoT = setTimeout(() => {
        try {
          if (M.playing && M.togglePlay) M.togglePlay();
          s.activeFrame = 2; s.activeLayer = 0;
          M.renderAll();
          if (M.renderTileView) M.renderTileView();
          coachMsg('دورك: غيّر الكورة في فريم ٣', 7000);
        } catch (e) {}
      }, 2300);
      // المثال الأصلي بيتحفظ في المعرض باسمه — أول تعديل بيبقى نسخة اسمها «مشروعي»
      M.state.name = 'كرة بتتنطط';
      if (M.syncNameField) M.syncNameField();
      try { localStorage.setItem('marsama:isDemo', '1'); } catch (e) {}
      if (M.saveToGallery) { try { M.saveToGallery({ silent: true }); } catch (e) {} }
      if (M.autosave) M.autosave();
    } catch (e) { if (M.toast) M.toast('مش قادر أفتح المثال — جرّب ترسم على طول'); }
  }

  function welcome(shared) {
    let seen = false;
    try { seen = !!localStorage.getItem('marsama:seen'); } catch (e) {}
    // اللي داخل من لينك مشاركة يشوف الرسمة على طول — من غير مودال ترحيب يغطيها
    if (seen || shared) return;
    try { localStorage.setItem('marsama:seen', '1'); } catch (e) {}
    // جولة 115: الترحيب بقى قرارين بدل صفحة كلام — المستخدم يرسم في أول ١٠ ثواني
    M.openModal(`
      <h2>أهلًا بيك في مرسمة</h2>
      <p style="font-size:14px;line-height:1.9;margin:2px 0 10px">ارسم بكسل آرت وحرّكه في المتصفح. من غير حساب، وكل شغلك بيتحفظ تلقائيًا على جهازك.</p>
      <div class="mbtns" style="flex-wrap:wrap;gap:8px">
        <button class="mbtn primary" id="w-go" style="flex:1 1 100%"><svg class="ic" aria-hidden="true"><use href="#i-pencil"></use></svg> ارسم على طول</button>
        <button class="mbtn" id="w-demo" style="flex:1 1 100%"><svg class="ic" aria-hidden="true"><use href="#i-play"></use></svg> شوف مثال متحرك</button>
      </div>`);
    document.getElementById('w-go').onclick = () => {
      M.closeModal(); coach();
      // جولة 153: أول مرة بس — «ابدأ بحاجة» بدل كانفس فاضي
      try {
        if (!localStorage.getItem('marsama:started')) {
          localStorage.setItem('marsama:started', '1');
          setTimeout(() => { if (M.openTemplates) M.openTemplates(true); }, 500);
        }
      } catch (e) {}
    };
    document.getElementById('w-demo').onclick = () => { M.closeModal(); demoAnim(); coach(); };
  }

  // جولة 140: الدرج اللي بيتفتح من تحت كان بيغطّي آخر الكانفس (واللي تحته كان مقصوص).
  // دلوقتي الدرج بياخد المساحة اللي تحت الكانفس بالظبط، والكانفس بيفضل ظاهر كامل.
  function initDrawerRoom() {
    const sp = document.getElementById('sidepanel');
    if (!sp) return;
    let t = null;
    const apply = () => {
      const open = window.innerWidth <= 430 && !document.body.classList.contains('hide-side');
      if (!open) { document.documentElement.style.removeProperty('--drawer-h'); return; }
      const cv = document.getElementById('art-canvas');
      const cr = cv ? cv.getBoundingClientRect() : null;
      if (!cr || !cr.height) return;
      const room = Math.max(150, Math.round(window.innerHeight - cr.bottom - 10));
      document.documentElement.style.setProperty('--drawer-h', room + 'px');
    };
    const queue = () => { clearTimeout(t); t = setTimeout(apply, 60); };
    new MutationObserver(queue).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (window.ResizeObserver) new ResizeObserver(queue).observe(sp);
    window.addEventListener('resize', queue);
    window.addEventListener('orientationchange', queue);
    queue();
  }

  // جولة 132: زرار «ألوان» في شريط الأدوات بيفتح لوحة الألوان على طول
  function initColorBtn() {
    const btn = document.getElementById('btn-colors');
    const btnT = document.getElementById('btn-colors-t');
    const dots = [document.getElementById('c-dot'), document.getElementById('c-dot-t')].filter(Boolean);
    if (dots.length && M.color) dots.forEach(d => { d.style.background = M.color; });
    const open = () => {
      document.body.classList.remove('hide-side');
      const tab = document.querySelector('#side-tabs [data-tab="colors"]');
      if (tab) tab.click();
      if (M.buzz) M.buzz(10);
      setTimeout(() => { if (M.updateSideHint) M.updateSideHint(); }, 80);
      setTimeout(() => { if (M.updateSideHint) M.updateSideHint(); }, 350);
    };
    if (btnT) btnT.onclick = open;
    if (!btn) return;
    btn.onclick = () => {
      document.body.classList.remove('hide-side');
      const tab = document.querySelector('#side-tabs [data-tab="colors"]');
      if (tab) tab.click();
      if (M.buzz) M.buzz(10);
      setTimeout(() => { if (M.updateSideHint) M.updateSideHint(); }, 80);
      setTimeout(() => { if (M.updateSideHint) M.updateSideHint(); }, 350);
    };
  }

  function initSideToggle() {
    // على الموبايل الدرج مقفول افتراضيًا عشان الكانفس ياخد المساحة
    if (window.innerWidth <= 760 && !document.body.classList.contains('hide-side')) {
      document.body.classList.add('hide-side');
    }
    const btn = document.createElement('button');
    btn.id = 'toggle-side';
    btn.innerHTML = document.body.classList.contains('hide-side') ? '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg><span class="tl">إظهار الألوان والطبقات</span>' : '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg><span class="tl">الألوان والطبقات</span>';
    const syncTxt = () => {
      btn.innerHTML = document.body.classList.contains('hide-side') ? '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg><span class="tl">إظهار الألوان والطبقات</span>' : '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg><span class="tl">الألوان والطبقات</span>';
    };
    btn.onclick = () => {
      document.body.classList.toggle('hide-side');
      syncTxt();
      if (M.buzz) M.buzz(10);
      // جولة 82: نعيد حساب مؤشر التمرير بعد ما الدرج يظهر
      setTimeout(() => { if (M.updateSideHint) M.updateSideHint(); }, 60);
      setTimeout(() => { if (M.updateSideHint) M.updateSideHint(); }, 350);
    };
    document.getElementById('stage-footer').appendChild(btn);
    syncTxt();
    // جولة 82: تابات الألوان/الطبقات على الموبايل — كل تاب بياخد ارتفاعه كامل من غير قص
    (function initSideTabs() {
      const panel = document.getElementById('sidepanel');
      if (!panel) return;
      const tabs = document.createElement('div');
      tabs.id = 'side-tabs';
      tabs.innerHTML = '<button data-tab="colors" class="st on"><svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg> الألوان</button>' +
        '<button data-tab="layers" class="st"><svg class="ic" aria-hidden="true"><use href="#i-cards"></use></svg> الطبقات</button>' +
        '<button id="side-close" class="st st-x" title="إغلاق الدرج والرجوع للرسم" aria-label="إغلاق"><svg class="ic" aria-hidden="true"><use href="#i-check"></use></svg> تم</button>';
      panel.insertBefore(tabs, panel.firstChild);
      panel.dataset.tab = 'colors';
      const closeDrawer = () => {
        if (document.body.classList.contains('drawer-big') && M.setDrawerBig) M.setDrawerBig(false);
        document.body.classList.add('hide-side');
        syncTxt();
        if (M.buzz) M.buzz(10);
        if (M.updateSideHint) setTimeout(() => M.updateSideHint(), 60);
      };
      const xBtn = document.getElementById('side-close');
      if (xBtn) xBtn.onclick = ev => { ev.stopPropagation(); closeDrawer(); };
      tabs.querySelectorAll('.st[data-tab]').forEach(btn => {
        btn.onclick = () => {
          // جولة 147: لما الدرج يتفتح من لمسة طويلة على شريط البالِت، رفع الصباع بيعمل كليك
          // وهمي على التبويب اللي بقى تحت الصباع — بنتجاهله في أول ٧٠٠ مللي
          if (Date.now() - (window.__qcHold || 0) < 700) return;
          panel.dataset.tab = btn.dataset.tab;
          tabs.querySelectorAll('.st').forEach(b => b.classList.toggle('on', b === btn));
          if (M.buzz) M.buzz(8);
          setTimeout(() => { if (M.updateSideHint) M.updateSideHint(); }, 60);
        };
      });
    })();
    // مقبض سحب أعلى الدرج: اسحب لتحت يقفل (إيماءة موبايل طبيعية)
    const panel = document.getElementById('sidepanel');
    const handle = document.createElement('div');
    handle.id = 'sheet-handle';
    handle.innerHTML = '<span></span>';
    handle.title = 'اسحب لتحت للقفل';
    panel.insertBefore(handle, panel.firstChild);
    let sy = null, sBig = false, moved = 0;
    const closeSheet = () => {
      if (document.body.classList.contains('drawer-big') && M.setDrawerBig) M.setDrawerBig(false);
      document.body.classList.add('hide-side');
      syncTxt();
      if (M.buzz) M.buzz(10);
    };
    // جولة 143: الدرج بيتمدّد لنص الشاشة بالسحب لفوق (صف ألوان ونص مش كفاية)،
    // والكانفس بيصغر تلقائيًا عشان يفضل ظاهر كامل فوقه — عمر الدرج ما يغطيه
    M.setDrawerBig = function (on) {
      const wrap = document.getElementById('canvas-wrap');
      const foot = document.getElementById('stage-footer');
      document.body.classList.toggle('drawer-big', !!on);
      if (!wrap) return;
      if (!on) {
        document.documentElement.style.removeProperty('--drawer-big-h');
        wrap.style.maxHeight = ''; wrap.style.minHeight = '';
        if (M.fitZoom) M.fitZoom();
        if (M.updateSideHint) setTimeout(() => M.updateSideHint(), 60);
        return;
      }
      const wrapTop = wrap.getBoundingClientRect().top;
      const footH = foot ? foot.getBoundingClientRect().height : 49;
      const bigH = Math.round(Math.min(window.innerHeight * 0.52, window.innerHeight - wrapTop - footH - 200));
      document.documentElement.style.setProperty('--drawer-big-h', bigH + 'px');
      const room = Math.max(150, Math.round(window.innerHeight - wrapTop - footH - bigH - 12));
      wrap.style.minHeight = '0';
      wrap.style.maxHeight = room + 'px';
      if (M.fitZoom) M.fitZoom();
      if (M.updateSideHint) setTimeout(() => M.updateSideHint(), 80);
    };
    const setBig = on => {
      if (document.body.classList.contains('drawer-big') === !!on) return;
      M.setDrawerBig(on);
      handle.title = on ? 'اسحب لتحت للتصغير' : 'اسحب لفوق لتكبير اللوحة';
      if (M.buzz) M.buzz(8);
    };
    handle.title = 'اسحب لفوق لتكبير اللوحة، ولتحت للقفل';
    handle.addEventListener('pointerdown', ev => {
      sy = ev.clientY; sBig = document.body.classList.contains('drawer-big'); moved = 0;
      try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });
    handle.addEventListener('pointermove', ev => {
      if (sy === null) return;
      const dy = ev.clientY - sy;
      moved = Math.max(moved, Math.abs(dy));
      if (!sBig && dy < -28) { sy = null; setBig(true); return; }
      if (sBig && dy > 28) { sy = null; setBig(false); return; }
      if (!sBig && dy > 40) { sy = null; closeSheet(); }
    });
    const endDrag = () => {
      if (sy !== null && moved < 8) setBig(!sBig); // ضغطة صغيرة على المقبض = تبديل
      sy = null;
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', () => { if (document.body.classList.contains('drawer-big')) M.setDrawerBig(true); });
  }

  function initTheme() {
    const btn = document.getElementById('btn-theme');
    let light = false;
    try { light = localStorage.getItem('marsama:theme') === 'light'; } catch (e) {}
    const apply = () => {
      document.body.classList.toggle('light', light);
      btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + (light ? 'moon' : 'sun') + '"></use></svg><span class="tl">المظهر</span>';
      btn.title = light ? 'التبديل للمظهر الداكن' : 'التبديل للمظهر الفاتح';
    };
    btn.onclick = () => {
      light = !light;
      try { localStorage.setItem('marsama:theme', light ? 'light' : 'dark'); } catch (e) {}
      apply();
    };
    apply();
  }

  window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    M.initPanels();
    M.initDialogs();
    const shared = loadFromHash();
    const chal = !shared && challengeFromURL();
    let restored = false;
    if (!shared && !chal) {
      rescueChallengeSave();
      restored = loadAutosave();
      if (!restored) starterArt(); else M.renderAll();
    } else M.renderAll();
    let firstRun = false;
    try { firstRun = !localStorage.getItem('marsama:seen'); } catch (e) {}
    if (restored && !firstRun) {
      // المستخدم لازم يعرف إن شغله رجع، وإلا هيفتكر إنه فتح على رسمة قديمة
      setTimeout(() => { if (M.toast) M.toast('رجّعت شغلك اللي كان محفوظ على الجهاز'); }, 700);
      if (M.paintSaveState) setTimeout(() => M.paintSaveState('ok', 'اتحفظ ' + M.ltr(String(new Date().getHours()).padStart(2,'0') + ':' + String(new Date().getMinutes()).padStart(2,'0'))), 750);
    }
    M.initInput();
    if (shared) M.toast('فُتحت رسمة مشاركة — عدّل عليها براحتك');
    shortcuts();
    registerSW();
    welcome(shared || chal);
    initColorBtn();
    initSideToggle();
    initDrawerRoom();
    initTopMore();
    // ضبط الزوم بعد ما التخطيط يستقر (خطوط عربية + درج الموبايل) عشان الكانفس يبان كامل
    const refit = () => { if (M.state) M.fitZoom(); };
    requestAnimationFrame(refit);
    setTimeout(refit, 300);
    window.addEventListener('load', () => setTimeout(refit, 60));
    // جولة 115: لو الذاكرة مليانة من أول ما التطبيق يفتح، الشارة الحمرا تظهر فورًا من غير ما المستخدم يرسم
    setTimeout(() => {
      try { localStorage.setItem('marsama:probe', '1'); localStorage.removeItem('marsama:probe'); }
      catch (e) {
        M._saveFailed = true;
        if (M.paintSaveState) M.paintSaveState('err');
        if (M.toast) M.toast('مش قادر أحفظ — المساحة مليانة. نزّل ملف المشروع عشان متخسرش شغلك', { bottom: true, ms: 5000 });
      }
    }, 600);
    // جولة 115: اكتب فورًا قبل ما الصفحة تختفي (قفل الموبايل / تغيير التاب / إغلاق)
    const flush = () => { try { if (M.autosaveNow) M.autosaveNow(); } catch (e) {} };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  });
})();
