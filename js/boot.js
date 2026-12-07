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
    // لوحة ترحيبية صغيرة تعلّم الأدوات
    M.newProject(48, 32, 'أول رسمة');
    const ctx = M.layer().canvas.getContext('2d');
    // سماء متدرجة
    const sky = ['#1a1c2c', '#29366f', '#3b5dc9'];
    for (let y = 0; y < 20; y++) {
      ctx.fillStyle = sky[Math.min(2, Math.floor(y / 7))];
      ctx.fillRect(0, y, 48, 1);
    }
    ctx.fillStyle = '#fee761'; ctx.fillRect(36, 4, 5, 5); // شمس
    ctx.fillStyle = '#fff'; ctx.fillRect(37, 5, 2, 2);
    // أرض
    ctx.fillStyle = '#3e8948'; ctx.fillRect(0, 20, 48, 12);
    ctx.fillStyle = '#63c74d';
    for (let x = 0; x < 48; x += 5) ctx.fillRect(x, 20, 2, 1);
    // شجرة
    ctx.fillStyle = '#7a5c3e'; ctx.fillRect(9, 16, 3, 5);
    ctx.fillStyle = '#265c42'; ctx.fillRect(6, 8, 9, 8);
    ctx.fillStyle = '#3e8948'; ctx.fillRect(8, 9, 3, 3);
    // قطة بسيطة
    ctx.fillStyle = '#f4f4f4';
    ctx.fillRect(26, 22, 7, 4); ctx.fillRect(31, 20, 4, 4);
    ctx.fillRect(31, 19, 1, 1); ctx.fillRect(34, 19, 1, 1); // ودن
    ctx.fillStyle = '#000'; ctx.fillRect(32, 21, 1, 1); ctx.fillRect(34, 21, 1, 1);
    ctx.fillStyle = '#f4f4f4'; ctx.fillRect(25, 21, 1, 4); // ذيل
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

  function welcome(shared) {
    let seen = false;
    try { seen = !!localStorage.getItem('marsama:seen'); } catch (e) {}
    // اللي داخل من لينك مشاركة يشوف الرسمة على طول — من غير مودال ترحيب يغطيها
    if (seen || shared) return;
    try { localStorage.setItem('marsama:seen', '1'); } catch (e) {}
    M.openModal(`
      <h2>أهلًا بيك في مرسمة</h2>
      <div style="font-size:14px;line-height:2">
        <p><svg class="ic" aria-hidden="true"><use href="#i-pencil"></use></svg> <b>ارسم</b> بالقلم والأدوات الجاهزة — وفعّل المرآة عشان ترسم نصين مرة واحدة.</p>
        <p><svg class="ic" aria-hidden="true"><use href="#i-film"></use></svg> <b>حرّك</b> رسمتك: زوّد فريمات واضغط <svg class="ic" aria-hidden="true"><use href="#i-play"></use></svg> تشوفها بتتحرك.</p>
        <p><svg class="ic" aria-hidden="true"><use href="#i-sparkle"></use></svg> <b>صدّر</b> GIF متحرك أو PNG، أو <b>شارك</b> رسمتك بلينك يفتح عند أي حد.</p>
        <p style="color:var(--muted);font-size:12px">كل شغلك بيتحفظ تلقائيًا على جهازك — من غير حساب ولا إنترنت.</p>
      </div>
      <div class="mbtns"><button class="mbtn primary" id="w-go">يلا نرسم</button></div>`);
    document.getElementById('w-go').onclick = () => M.closeModal();
  }

  function initSideToggle() {
    // على الموبايل الدرج مقفول افتراضيًا عشان الكانفس ياخد المساحة
    if (window.innerWidth <= 760 && !document.body.classList.contains('hide-side')) {
      document.body.classList.add('hide-side');
    }
    const btn = document.createElement('button');
    btn.id = 'toggle-side';
    btn.innerHTML = document.body.classList.contains('hide-side') ? '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg> إظهار الألوان والطبقات' : '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg> الألوان والطبقات';
    const syncTxt = () => {
      btn.innerHTML = document.body.classList.contains('hide-side') ? '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg> إظهار الألوان والطبقات' : '<svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg> الألوان والطبقات';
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
        document.body.classList.add('hide-side');
        syncTxt();
        if (M.buzz) M.buzz(10);
        if (M.updateSideHint) setTimeout(() => M.updateSideHint(), 60);
      };
      const xBtn = document.getElementById('side-close');
      if (xBtn) xBtn.onclick = ev => { ev.stopPropagation(); closeDrawer(); };
      tabs.querySelectorAll('.st[data-tab]').forEach(btn => {
        btn.onclick = () => {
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
    let sy = null;
    const closeSheet = () => {
      document.body.classList.add('hide-side');
      syncTxt();
      if (M.buzz) M.buzz(10);
    };
    handle.addEventListener('pointerdown', ev => {
      sy = ev.clientY;
      try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });
    handle.addEventListener('pointermove', ev => {
      if (sy === null) return;
      if (ev.clientY - sy > 40) { sy = null; closeSheet(); }
    });
    const endDrag = () => { sy = null; };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  }

  function initTheme() {
    const btn = document.getElementById('btn-theme');
    let light = false;
    try { light = localStorage.getItem('marsama:theme') === 'light'; } catch (e) {}
    const apply = () => {
      document.body.classList.toggle('light', light);
      btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + (light ? 'moon' : 'sun') + '"></use></svg>';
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
    let restored = false;
    if (!shared) { restored = loadAutosave(); if (!restored) starterArt(); else M.renderAll(); }
    else M.renderAll();
    if (restored) {
      // المستخدم لازم يعرف إن شغله رجع، وإلا هيفتكر إنه فتح على رسمة قديمة
      setTimeout(() => { if (M.toast) M.toast('رجّعت شغلك اللي كان محفوظ على الجهاز'); }, 700);
      if (M.paintSaveState) setTimeout(() => M.paintSaveState('ok', 'اتحفظ ' + M.ltr(String(new Date().getHours()).padStart(2,'0') + ':' + String(new Date().getMinutes()).padStart(2,'0'))), 750);
    }
    M.initInput();
    if (shared) M.toast('فُتحت رسمة مشاركة — عدّل عليها براحتك');
    shortcuts();
    registerSW();
    welcome(shared);
    initSideToggle();
    // ضبط الزوم بعد ما التخطيط يستقر (خطوط عربية + درج الموبايل) عشان الكانفس يبان كامل
    const refit = () => { if (M.state) M.fitZoom(); };
    requestAnimationFrame(refit);
    setTimeout(refit, 300);
    window.addEventListener('load', () => setTimeout(refit, 60));
    // جولة 115: اكتب فورًا قبل ما الصفحة تختفي (قفل الموبايل / تغيير التاب / إغلاق)
    const flush = () => { try { if (M.autosaveNow) M.autosaveNow(); } catch (e) {} };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  });
})();
