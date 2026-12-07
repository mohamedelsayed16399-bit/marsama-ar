/* مرسمة — النواة: الحالة، الرسم، الأدوات، التراجع */
window.M = (function () {
  const M = {};

  // ---------- لوحات الألوان الجاهزة ----------
  M.PALETTES = {
    'حلوى 16': ['#1a1c2c','#5d275d','#b13e53','#ef7d57','#ffcd75','#a7f070','#38b764','#257179','#29366f','#3b5dc9','#41a6f6','#73eff7','#f4f4f4','#94b0c2','#566c86','#333c57'],
    'بيكو 8': ['#000000','#1d2b53','#7e2553','#008751','#ab5236','#5f574f','#c2c3c7','#fff1e8','#ff004d','#ffa300','#ffec27','#00e436','#29adff','#83769c','#ff77a8','#ffccaa'],
    'إندسجا 32': ['#be4a2f','#d77643','#ead4aa','#e4a672','#b86f50','#733e39','#3e2731','#a22633','#e43b44','#f77622','#feae34','#fee761','#63c74d','#3e8948','#265c42','#193c3e','#124e89','#0099db','#2ce8f5','#ffffff','#c0cbdc','#8b9bb4','#5a6988','#3a4466','#262b44','#181425','#ff0044','#68386c','#b55088','#f6757a','#e8b796','#c28569'],
    'مصرية': ['#ce1126','#000000','#ffffff','#c09300','#e8c469','#7a5c3e','#d4a373','#2d6a4f','#40916c','#1b3a4b','#0d3b66','#f4d58d','#bf4342','#8d0801','#e0fbfc','#98c1d9'],
    'تدرج رمادي': ['#000000','#1c1c1c','#383838','#555555','#717171','#8d8d8d','#aaaaaa','#c6c6c6','#e2e2e2','#ffffff'],
  };
  M.paletteName = 'حلوى 16';
  M.palette = M.PALETTES[M.paletteName].slice();
  M.recentColors = [];

  // ---------- حالة المشروع ----------
  M.state = null; // {name,w,h,frames:[{layers:[{name,visible,opacity,canvas}]}],activeFrame,activeLayer}
  M.tool = 'pencil';
  M.color = '#e43b44';
  M.brush = 1;
  M.mirror = 'none';
  M.tile = false;
  M.perfect = true;
  M.ltr = t => '\u2066' + t + '\u2069'; // عزل الأرقام والرموز LTR عشان ماتتقلبش في النص العربي

  // اهتزاز خفيف (إحساس لمس على الموبايل)
  M.haptics = true;
  M.buzz = function (ms) {
    if (!M.haptics) return;
    try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {}
  };
  // ---------- صوت: كله متولّد بـ WebAudio، من غير أي ملف صوتي ----------
  M.sound = true;
  M._ac = null;
  M.sfxCount = 0; // عداد أصوات اتشغلت (بيتستخدم في الاختبارات)
  M._audioOk = false;
  M.audio = function () {
    if (!M._audioOk) return null; // مفيش صوت قبل أول لمسة/زرار (المتصفحات بتمنعه أصلًا)
    if (!M._ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { M._ac = new AC(); } catch (e) { return null; }
    }
    if (M._ac.state === 'suspended') { try { M._ac.resume(); } catch (e) {} }
    return M._ac;
  };
  M.beep = function (freq, dur, opts) {
    if (!M.sound) return;
    const ac = M.audio();
    if (!ac) return;
    opts = opts || {};
    const t0 = ac.currentTime + (opts.delay || 0);
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = opts.type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.slide), t0 + dur);
    const peak = opts.gain == null ? 0.05 : opts.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
    M.sfxCount++;
  };
  M.sfx = function (name) {
    if (!M.sound) return;
    switch (name) {
      case 'draw':  M.beep(900, 0.035, { type: 'square', gain: 0.03, slide: 620 }); break;
      case 'fill':  M.beep(300, 0.10, { type: 'triangle', gain: 0.075, slide: 540 }); break;
      case 'frame': M.beep(560, 0.05, { type: 'square', gain: 0.035 }); break;
      case 'play':  M.beep(520, 0.06, { type: 'square', gain: 0.045 }); M.beep(800, 0.08, { type: 'square', gain: 0.045, delay: 0.07 }); break;
      case 'stop':  M.beep(700, 0.07, { type: 'square', gain: 0.04, slide: 420 }); break;
      case 'save':  M.beep(660, 0.08, { type: 'triangle', gain: 0.06 }); M.beep(990, 0.11, { type: 'triangle', gain: 0.055, delay: 0.09 }); break;
      case 'undo':  M.beep(470, 0.07, { type: 'sine', gain: 0.05, slide: 300 }); break;
      case 'redo':  M.beep(300, 0.07, { type: 'sine', gain: 0.05, slide: 470 }); break;
      case 'tool':  M.beep(720, 0.03, { type: 'sine', gain: 0.028 }); break;
      case 'open':  M.beep(600, 0.04, { type: 'sine', gain: 0.03, slide: 760 }); break;
    }
  };
  M._lastTick = 0;
  // فتح الصوت مع أول تفاعل حقيقي من المستخدم
  const unlockAudio = () => { M._audioOk = true; M.audio(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, unlockAudio, { once: true, passive: true }));
  M.sfxTick = function () { // نقرة خفيفة كل ما القلم يمشي — إحساس ورق
    if (!M.sound) return;
    const now = performance.now();
    if (now - M._lastTick < 55) return;
    M._lastTick = now;
    M.beep(780 + Math.random() * 240, 0.028, { type: 'square', gain: 0.017, slide: 560 });
  };

  M.fillShape = false; // أشكال ممتلئة (مستطيل/بيضاوي) من شريط الخيارات
  M.fillTolerance = 0; // تسامح التعبئة: أكبر من صفر يلقط الألوان القريبة
  M.showGrid = true;
  M.gridStep = 1; // خطوة الخطوط الأقوى في الشبكة (بالبكسل)
  M.zoom = 16; // بكسل شاشة لكل بكسل رسم
  M.panX = 0; M.panY = 0; // إزاحة اللوحة داخل المسرح بالسنتيمتر الشاشي (للتحريك بإصبعين)
  M.fps = 6;
  M.onion = false;
  M.onionNext = false;
  M.gradColor2 = '#ffffff'; // اللون الثاني للتدرج
  M.pingpong = false;
  M.playing = false;
  M._playTimer = null;
  M._playIdx = 0;
  M._playDir = 1;

  const art = () => document.getElementById('art-canvas');
  const grid = () => document.getElementById('grid-canvas');
  const over = () => document.getElementById('overlay-canvas');

  M.frame = () => M.state.frames[M.state.activeFrame];
  M.nudgeLayer = function (dx, dy) { // تحريك محتوى الطبقة كلها بـ Alt+أسهم
    const s = M.state, l = M.layer();
    const before = l.canvas.getContext('2d').getImageData(0, 0, s.w, s.h);
    const tmp = document.createElement('canvas');
    tmp.width = s.w; tmp.height = s.h;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(l.canvas, dx, dy);
    if (M.tile) { // وضع البلاطة: اللي يخرج من حد يرجع من الحد التاني
      for (const ox of [-s.w, 0, s.w]) for (const oy of [-s.h, 0, s.h]) {
        if (ox || oy) tctx.drawImage(l.canvas, dx + ox, dy + oy);
      }
    }
    const ctx = l.canvas.getContext('2d');
    ctx.clearRect(0, 0, s.w, s.h);
    ctx.drawImage(tmp, 0, 0);
    M.pushUndo({ label: 'تحريك الطبقة', type: 'pixels', f: s.activeFrame, l: s.activeLayer, before });
    M.renderArt(); M.afterStroke();
  };

  M.flipLayer = function (mode) { // قلب الطبقة كلها أفقيًا/رأسيًا بـ H/V لما مفيش تحديد عائم
    if (M.selFloat) return false;
    const s = M.state, l = M.layer();
    const before = l.canvas.getContext('2d').getImageData(0, 0, s.w, s.h);
    const tmp = document.createElement('canvas');
    tmp.width = s.w; tmp.height = s.h;
    const tctx = tmp.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    if (mode === 'x') { tctx.translate(s.w, 0); tctx.scale(-1, 1); }
    else { tctx.translate(0, s.h); tctx.scale(1, -1); }
    tctx.drawImage(l.canvas, 0, 0);
    const ctx = l.canvas.getContext('2d');
    ctx.clearRect(0, 0, s.w, s.h);
    ctx.drawImage(tmp, 0, 0);
    M.pushUndo({ label: mode === 'x' ? 'قلب الطبقة أفقيًا' : 'قلب الطبقة رأسيًا', type: 'pixels', f: s.activeFrame, l: s.activeLayer, before });
    M.renderArt(); M.afterStroke();
    M.toast(mode === 'x' ? 'اتقلبت الطبقة أفقيًا (H)' : 'اتقلبت الطبقة رأسيًا (V)');
    return true;
  };

  M.stepFrame = function (dir) { // تنقّل بين الفريمات بـ , و .
    const s = M.state, n = s.frames.length;
    if (n < 2) { M.toast('فريم واحد بس — زوّد فريمات من تحت'); return; }
    if (M.selFloat) M.commitFloat();
    s.activeFrame = (s.activeFrame + dir + n) % n;
    s.activeLayer = Math.min(s.activeLayer, M.frame().layers.length - 1);
    M.renderAll();
    M.sfx('frame');
  };
  M.layer = () => M.frame().layers[M.state.activeLayer];

  M.makeLayer = function (name, w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { name, visible: true, opacity: 100, locked: false, canvas: c };
  };

  M.newProject = function (w, h, name) {
    M.state = {
      name: name || 'بدون عنوان',
      w, h,
      frames: [{ layers: [M.makeLayer('طبقة 1', w, h)] }],
      activeFrame: 0, activeLayer: 0,
    };
    M.undoStack = []; M.redoStack = [];
    // جولة 129: مشروع جديد مش مثال — العلم يتمسح عشان أول رسمة مايحوّلوش لـ«مشروعي»
    try { localStorage.removeItem('marsama:isDemo'); } catch (e) {}
    if (M.syncNameField) M.syncNameField(true);
    M.fitZoom();
    M.renderAll();
  };

  // ---------- العرض ----------
  M.fitZoom = function () {
    const wrap = document.getElementById('canvas-wrap');
    // جولة 138: هامش ١٦ على الموبايل — ٨ كانت بتسيب ٤ بكسل بس على ٣٦٠، وإيماءات
    // الرجوع بالسحب من حرف الشاشة على أندرويد كانت هتلغي الرسمة. ١٦ = الكانفس ٣٢٠ على ٣٦٠ و٢٨٨ على ٣٢٠
    const pad = window.innerWidth <= 430 ? 16 : (window.innerWidth <= 760 ? 24 : 60);
    const zw = (wrap.clientWidth - pad) / M.state.w;
    const zh = (wrap.clientHeight - pad) / M.state.h;
    M.zoom = Math.max(2, Math.min(64, Math.floor(Math.min(zw, zh))));
    M.panX = 0; M.panY = 0;
    M.applyZoom();
  };

  // جولة 99: حدود تحريك اللوحة — مينفعش تخرج بره المسرح وميتسابش منها جزء ظاهر
  M.panLimits = function () {
    const wrap = document.getElementById('canvas-wrap');
    const w = M.state.w * M.zoom, h = M.state.h * M.zoom;
    return {
      mx: Math.max(0, (w - wrap.clientWidth) / 2),
      my: Math.max(0, (h - wrap.clientHeight) / 2),
      clipX: w > wrap.clientWidth + 1, clipY: h > wrap.clientHeight + 1,
    };
  };
  M.clampPan = function () {
    const L = M.panLimits();
    M.panX = Math.max(-L.mx, Math.min(L.mx, M.panX || 0));
    M.panY = Math.max(-L.my, Math.min(L.my, M.panY || 0));
    if (!L.mx) M.panX = 0;
    if (!L.my) M.panY = 0;
    return L;
  };
  M.applyView = function () {
    const w = M.state.w * M.zoom, h = M.state.h * M.zoom;
    const holder = document.getElementById('canvas-holder');
    const L = M.clampPan();
    holder.style.width = w + 'px'; holder.style.height = h + 'px';
    holder.style.transform = 'translate(' + M.panX.toFixed(1) + 'px,' + M.panY.toFixed(1) + 'px)';
    [art(), grid(), over()].forEach(c => {
      c.style.width = w + 'px'; c.style.height = h + 'px';
      c.width = M.state.w; c.height = M.state.h;
    });
    const zl = document.getElementById('zoom-label');
    if (zl) zl.textContent = M.ltr('×' + M.zoom);
    const wrap = document.getElementById('canvas-wrap');
    if (wrap) {
      wrap.classList.toggle('pannable', L.clipX || L.clipY);
      if ((L.clipX || L.clipY) && !M._panHint) {
        M._panHint = true;
        try {
          if (!localStorage.getItem('marsama_pan_hint')) {
            localStorage.setItem('marsama_pan_hint', '1');
            if (M.toast) M.toast('اللوحة أكبر من الشاشة — حرّكها بإصبعين، أو اضغط «ضبط العرض»');
          }
        } catch (e) {}
      }
    }
    M.renderAll();
  };
  M.applyZoom = function () { M.applyView(); };

  // دمج الطبقات الظاهرة لفريم على سياق
  M.flatten = function (ctx, fi, skipOnion) {
    const s = M.state, f = s.frames[fi];
    ctx.clearRect(0, 0, s.w, s.h);
    f.layers.forEach(l => {
      if (!l.visible) return;
      ctx.save(); ctx.globalAlpha = l.opacity / 100;
      ctx.drawImage(l.canvas, 0, 0);
      ctx.restore();
    });
    // جلد البصل: شبح الفريم السابق بلون معاكس للي تحته (غامق ← فاتح، فاتح ← غامق)
    if (!skipOnion && M.onion && fi === s.activeFrame && s.frames.length > 1) {
      const n = s.frames.length;
      const ghost = (fr, dark, light) => {
        const t = document.createElement('canvas'); t.width = s.w; t.height = s.h;
        const tc = t.getContext('2d');
        fr.layers.forEach(l => { if (l.visible) tc.drawImage(l.canvas, 0, 0); });
        const mask = tc.getImageData(0, 0, s.w, s.h).data;
        const under = ctx.getImageData(0, 0, s.w, s.h).data;
        // خلفية الفريم السابق: ألوان حدود الفريم (اللي بتغطي أغلب الحواف) — مش لون السطر،
        // عشان خط الأفق في الرسم الافتراضي مايتحسبش رسم ويفضل شبح
        const hb = new Map();
        const addB = (x, y) => {
          const k = (y * s.w + x) * 4;
          if (mask[k + 3] < 200) return;
          const key = (mask[k] << 16) | (mask[k + 1] << 8) | mask[k + 2];
          hb.set(key, (hb.get(key) || 0) + 1);
        };
        for (let x = 0; x < s.w; x++) { addB(x, 0); addB(x, s.h - 1); }
        for (let y = 1; y < s.h - 1; y++) { addB(0, y); addB(s.w - 1, y); }
        let bTotal = 0; hb.forEach(v => { bTotal += v; });
        // كل لون لامس حدود الفريم = خلفية. الرسم اللي جوه مش لامس الحدود فمش بيتشال
        const bgSet = new Set();
        if (bTotal) hb.forEach((v, k) => { if (v >= 2) bgSet.add(k); });
        const out = tc.createImageData(s.w, s.h);
        const o = out.data;
        for (let k = 0; k < mask.length; k += 4) {
          if (mask[k + 3] < 40) continue;
          if (bgSet.size && bgSet.has((mask[k] << 16) | (mask[k + 1] << 8) | mask[k + 2])) continue;
          const a = under[k + 3];
          const lum = a < 20 ? 18 : 0.299 * under[k] + 0.587 * under[k + 1] + 0.114 * under[k + 2];
          const c = lum > 128 ? dark : light;
          o[k] = c[0]; o[k + 1] = c[1]; o[k + 2] = c[2]; o[k + 3] = Math.round(mask[k + 3] * 0.62);
        }
        tc.putImageData(out, 0, 0);
        ctx.save(); ctx.drawImage(t, 0, 0); ctx.restore();
      };
      if (fi > 0) ghost(s.frames[fi - 1], [8, 10, 24], [235, 248, 255]);
      if (M.onionNext && fi < n - 1) ghost(s.frames[fi + 1], [70, 20, 0], [255, 205, 150]);
    }
  };

  // ---------- التدرج اللوني المنقّط (Bayer 4x4) ----------
  M.applyGradient = function (x0, y0, x1, y1, before) {
    const s = M.state, ctx = M.layer().canvas.getContext('2d');
    const hex2rgb = h => { const m = /^#([0-9a-f]{6})$/i.exec(h); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : [255, 255, 255]; };
    const colA = hex2rgb(M.color), colB = hex2rgb(M.gradColor2 || '#ffffff');
    let rx0 = 0, ry0 = 0, rx1 = s.w - 1, ry1 = s.h - 1;
    if (M.sel) { rx0 = M.sel.x0; ry0 = M.sel.y0; rx1 = M.sel.x1; ry1 = M.sel.y1; }
    const dx = x1 - x0, dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    const B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const w = rx1 - rx0 + 1, h = ry1 - ry0 + 1;
    const img = ctx.getImageData(rx0, ry0, w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const gx = rx0 + x, gy = ry0 + y;
        let t = ((gx - x0) * dx + (gy - y0) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const th = (B[gy & 3][gx & 3] + 0.5) / 16;
        const c = t > th ? colB : colA;
        const i = (y * w + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, rx0, ry0);
    if (before) M.pushUndo({ label: 'تدرج لوني', type: 'pixels', f: s.activeFrame, l: s.activeLayer, before });
    M.renderArt(); M.afterStroke();
    M.toast('اتعمل التدرج — Ctrl+Z للتراجع');
  };

  // ---------- الصورة المرجعية: تظهر تحت اللوحة في المحرر فقط ----------
  M.refVisible = true;
  M.refOpacity = 0.5;
  M.setRefImage = function (url) {
    let img = document.getElementById('ref-image');
    if (!img) {
      img = document.createElement('img');
      img.id = 'ref-image';
      img.alt = '';
      const holder = document.getElementById('canvas-holder');
      holder.insertBefore(img, holder.firstChild);
    }
    img.src = url;
    img.style.opacity = M.refOpacity;
    img.style.display = M.refVisible ? 'block' : 'none';
  };
  M.hasRefImage = function () { return !!document.getElementById('ref-image'); };
  M.setRefOpacity = function (v) {
    M.refOpacity = v;
    const i = document.getElementById('ref-image');
    if (i) i.style.opacity = v;
  };
  M.setRefVisible = function (b) {
    M.refVisible = b;
    const i = document.getElementById('ref-image');
    if (i) i.style.display = b ? 'block' : 'none';
  };
  M.clearRefImage = function () {
    const i = document.getElementById('ref-image');
    if (i) i.remove();
  };

  M.renderArt = function () {
    const ctx = art().getContext('2d');
    ctx.imageSmoothingEnabled = false;
    M.flatten(ctx, M.state.activeFrame);
    const fb = document.getElementById('float-bar');
    if (fb) fb.hidden = !M.selFloat;
  };

  M.renderGrid = function () {
    const c = grid(), ctx = c.getContext('2d');
    const s = M.state;
    ctx.clearRect(0, 0, s.w, s.h);
    if (M.showGrid && M.zoom >= 6) {
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 1 / M.zoom;
      ctx.beginPath();
      for (let x = 1; x < s.w; x++) { ctx.moveTo(x, 0); ctx.lineTo(x, s.h); }
      for (let y = 1; y < s.h; y++) { ctx.moveTo(0, y); ctx.lineTo(s.w, y); }
      ctx.stroke();
      // خطوط أقوى كل خطوة شبكة (مفيدة للبلاطات 8×8 مثلًا) — عمود/صف بكسل مظلل عند كل حد
      const step = M.gridStep || 1;
      if (step > 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (let x = step; x < s.w; x += step) ctx.fillRect(x - 1, 0, 1, s.h);
        for (let y = step; y < s.h; y += step) ctx.fillRect(0, y - 1, s.w, 1);
      }
    }
    // خط المرآة
    if (M.mirror !== 'none') {
      ctx.strokeStyle = 'rgba(124,92,255,0.5)';
      ctx.lineWidth = Math.max(1 / M.zoom, 1 / 32);
      ctx.beginPath();
      if (M.mirror.includes('x')) { ctx.moveTo(s.w / 2, 0); ctx.lineTo(s.w / 2, s.h); }
      if (M.mirror.includes('y')) { ctx.moveTo(0, s.h / 2); ctx.lineTo(s.w, s.h / 2); }
      if (M.mirror === 'r4' || M.mirror === 'r8') {
        ctx.moveTo(s.w / 2, 0); ctx.lineTo(s.w / 2, s.h);
        ctx.moveTo(0, s.h / 2); ctx.lineTo(s.w, s.h / 2);
        if (M.mirror === 'r8') { ctx.moveTo(0, 0); ctx.lineTo(s.w, s.h); ctx.moveTo(s.w, 0); ctx.lineTo(0, s.h); }
      }
      ctx.stroke();
    }
  };

  M.renderAll = function () {
    if (!M.state) return;
    M.renderArt(); M.renderGrid();
    if (M.renderFramesStrip) M.renderFramesStrip();
    if (M.renderLayersList) M.renderLayersList();
    if (M.renderTileView) M.renderTileView();
    M.autosave();
  };

  // معاينة البلاطة 3×3: تظهر اللوحة مكررة أثناء الرسم
  M.tileView = false;
  M.renderTileView = function () {
    const box = document.getElementById('preview-box');
    if (!box || M.playing || !M.state) return;
    if (!M.tileView) { box.classList.add('hidden'); return; }
    const s = M.state, pc = document.getElementById('preview-canvas');
    pc.width = s.w * 3; pc.height = s.h * 3;
    const ctx = pc.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const flat = document.createElement('canvas');
    flat.width = s.w; flat.height = s.h;
    M.flatten(flat.getContext('2d'), s.activeFrame, true);
    ctx.clearRect(0, 0, pc.width, pc.height);
    for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 3; dy++)
      ctx.drawImage(flat, dx * s.w, dy * s.h);
    box.classList.remove('hidden');
  };

  // ---------- أدوات الرسم ----------
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  M.hexToRgb = hexToRgb;

  function shadeHex(hex, amt) { // amt: -40..40
    const [r, g, b] = hexToRgb(hex);
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt) / 100;
    const f = v => Math.round((t - v) * p + v);
    return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  M.shadeHex = shadeHex;
  // جولة 87: عزل الأكواد اللاتينية (زي #9B282E) جوه نص عربي عشان bidi مبيقلبهاش
  M.ltr = function (s) { return '\u2066' + s + '\u2069'; };

  // نقاط المرآة (+ التكرار البلاطي: الرسم يلف حوالين الحواف)
  function mirrorPoints(x, y) {
    const s = M.state, pts = [[x, y]];
    const mx = s.w - 1 - x, my = s.h - 1 - y;
    if (M.mirror === 'x' || M.mirror === 'xy') pts.push([mx, y]);
    if (M.mirror === 'y' || M.mirror === 'xy') pts.push([x, my]);
    if (M.mirror === 'xy') pts.push([mx, my]);
    if (M.mirror === 'r4' || M.mirror === 'r8') { // ماندالا: تدوير حوالين المركز
      const cx = (s.w - 1) / 2, cy = (s.h - 1) / 2;
      const steps = M.mirror === 'r4' ? 4 : 8;
      const dx = x - cx, dy = y - cy;
      for (let k = 1; k < steps; k++) {
        const a = k * Math.PI / (steps === 4 ? 2 : 4);
        const ca = Math.cos(a), sa = Math.sin(a);
        pts.push([Math.round(cx + dx * ca - dy * sa), Math.round(cy + dx * sa + dy * ca)]);
      }
    }
    if (M.tile) {
      const base = pts.slice();
      base.forEach(([px, py]) => {
        for (const dx of [-s.w, 0, s.w]) for (const dy of [-s.h, 0, s.h]) {
          if (dx || dy) pts.push([px + dx, py + dy]);
        }
      });
    }
    return pts;
  }

  function putPixel(ctx, x, y, color, size) {
    const s = M.state, half = (size - 1) / 2;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x - half), Math.round(y - half), size, size);
  }

  function drawBrush(ctx, x, y, erase) {
    mirrorPoints(x, y).forEach(([px, py]) => {
      if (M.tool === 'dither' && ((px + py) & 1)) return; // تنقيط: نصف البكسلات بنمط شطرنجي ثابت
      if (M.tool === 'hatch' && ((px + py) % 3)) return; // تهشير: خطوط قطرية كل 3 بكسلات
      if (M.tool === 'grid' && (px % 3) && (py % 3)) return; // شبكة: خطوط أفقية ورأسية كل 3 بكسلات
      if (erase) {
        const half = (M.brush - 1) / 2;
        ctx.clearRect(Math.round(px - half), Math.round(py - half), M.brush, M.brush);
      } else if (M.tool === 'shade') {
        // تظليل: يفتّح/يغمّق البكسل الموجود
        if (px < 0 || py < 0 || px >= M.state.w || py >= M.state.h) return;
        const img = ctx.getImageData(px, py, 1, 1).data;
        if (img[3] > 0) {
          const cur = '#' + [img[0], img[1], img[2]].map(v => v.toString(16).padStart(2, '0')).join('');
          putPixel(ctx, px, py, shadeHex(cur, M._shadeDir || 22), M.brush);
        }
      } else if (M.tool === 'spray') {
        for (let i = 0; i < M.brush + 2; i++) {
          const dx = Math.round((Math.random() - 0.5) * M.brush * 3);
          const dy = Math.round((Math.random() - 0.5) * M.brush * 3);
          if (Math.random() < 0.45) putPixel(ctx, px + dx, py + dy, M.color, 1);
        }
      } else {
        putPixel(ctx, px, py, M.color, M.brush);
      }
    });
  }

  function linePoints(x0, y0, x1, y1) {
    const pts = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) {
      pts.push([x, y]);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
    return pts;
  }
  M.linePoints = linePoints;

  // إزالة زوايا "الدرج" عند البكسل المثالي
  function perfectFilter(path) {
    if (!M.perfect || path.length < 3) return path;
    const out = [path[0]];
    for (let i = 1; i < path.length - 1; i++) {
      const [px, py] = path[i - 1], [nx, ny] = path[i + 1];
      // نحذف البكسل بس لو اللي قبله واللي بعده لازقين فيه (جيرة ٨ اتجاهات)،
      // كده بنشيل زوايا الدرج الزيادة والخط يفضل متصل من غير أي نقط مقطوعة.
      if (Math.abs(nx - px) <= 1 && Math.abs(ny - py) <= 1) continue;
      out.push(path[i]);
    }
    out.push(path[path.length - 1]);
    return out;
  }

  function floodFill(ctx, sx, sy, color) {
    const s = M.state, w = s.w, h = s.h;
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const i0 = (sy * w + sx) * 4;
    const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
    const [fr, fg, fb] = hexToRgb(color);
    if (tr === fr && tg === fg && tb === fb && ta === 255) return;
    const tol = M.fillTolerance || 0;
    const match = tol <= 0
      ? i => d[i] === tr && d[i + 1] === tg && d[i + 2] === tb && d[i + 3] === ta
      : i => Math.abs(d[i] - tr) <= tol && Math.abs(d[i + 1] - tg) <= tol && Math.abs(d[i + 2] - tb) <= tol && Math.abs(d[i + 3] - ta) <= tol;
    const stack = [[sx, sy]];
    while (stack.length) {
      const [x, y] = stack.pop();
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const i = (y * w + x) * 4;
      if (!match(i)) continue;
      d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    ctx.putImageData(img, 0, 0);
  }

  function replaceColorAll(ctx, sx, sy, color) { // استبدال شامل بلمسة Alt
    const s = M.state, w = s.w, h = s.h;
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const i0 = (sy * w + sx) * 4;
    const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
    const [fr, fg, fb] = hexToRgb(color);
    if (tr === fr && tg === fg && tb === fb && ta === 255) return 0;
    const tol = M.fillTolerance || 0;
    const match = tol <= 0
      ? i => d[i] === tr && d[i + 1] === tg && d[i + 2] === tb && d[i + 3] === ta
      : i => Math.abs(d[i] - tr) <= tol && Math.abs(d[i + 1] - tg) <= tol && Math.abs(d[i + 2] - tb) <= tol && Math.abs(d[i + 3] - ta) <= tol;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (match(i)) {
        d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255; n++;
      }
    }
    ctx.putImageData(img, 0, 0);
    return n;
  }

  // ---------- التراجع والإعادة ----------
  M.undoStack = []; M.redoStack = [];
  function snapshotLayer() {
    const l = M.layer(), s = M.state;
    return l.canvas.getContext('2d').getImageData(0, 0, s.w, s.h);
  }
  function restoreLayer(img) {
    M.layer().canvas.getContext('2d').putImageData(img, 0, 0);
  }
  function snapshotProject() { // للعمليات الهيكلية
    return M.serialize();
  }
  // جولة 91: ظل بكسل آرت — تحت/يمين بس، عمق ١/٢/٣ بكسل (بحد ١٥٪ من أصغر بعد للشكل)، وانتقال بـ ordered dithering
  M.SHADE_LEVELS = [
    { key: 'light',  label: 'خفيف',  depth: 1 },
    { key: 'medium', label: 'متوسط', depth: 2 },
    { key: 'strong', label: 'قوي',   depth: 3 }
  ];
  M.shadeSettings = { level: 'medium', outer: true, inner: true };
  M.loadShadeSettings = function () {
    try {
      const s = JSON.parse(localStorage.getItem('marsama:shade') || 'null');
      if (s && typeof s === 'object') M.shadeSettings = Object.assign(M.shadeSettings, s);
    } catch (e) {}
    if (!M.SHADE_LEVELS.some(l => l.key === M.shadeSettings.level)) M.shadeSettings.level = 'medium';
  };
  M.saveShadeSettings = function () {
    try { localStorage.setItem('marsama:shade', JSON.stringify(M.shadeSettings)); } catch (e) {}
  };
  M.shadeLevel = function () {
    const k = (M.shadeSettings && M.shadeSettings.level) || 'medium';
    return M.SHADE_LEVELS.find(l => l.key === k) || M.SHADE_LEVELS[1];
  };

  // تدرّج حقيقي: مسافة كل بكسل عن الحافة (chamfer 3-4) → تغميق ناعم بيختفي عند العمق
  // جولة 95: الظل بقى طبقة منفصلة اسمها «ظل» فوق الرسم — تقدر تخفيها أو تمسحها،
  // وإعادة الظل بتحسب الطبقة من الرسم نفسه (مش فوق نفسها)، فتغيير العمق مش محتاج تراجع
  M.SHADE_LAYER_NAME = 'ظل';
  const isShadeLayer = (l) => !!(l && (l.isShade || l.name === M.SHADE_LAYER_NAME));
  const shadeLayerOf = (f) => f.layers.find(isShadeLayer) || null;
  const artComposite = (f) => {   // الرسم كله مجمّع، من غير طبقة الظل
    const st = M.state, c = document.createElement('canvas');
    c.width = st.w; c.height = st.h;
    const cx = c.getContext('2d');
    f.layers.forEach(l => { if (!l.visible || isShadeLayer(l)) return; cx.drawImage(l.canvas, 0, 0); });
    return cx.getImageData(0, 0, st.w, st.h);
  };

  M.autoShade = function () {
    const s = M.state, lay = M.layer(), f = M.frame();
    if (!lay || !f) return;
    if (lay.locked) { if (!M._shadeSilent) M.toast('الطبقة مقفولة — افتحها الأول'); return; }
    const cfg = Object.assign({ level: 'medium', outer: true, inner: true }, M.shadeSettings || {});
    const lvl = M.shadeLevel();
    const W = s.w, H = s.h, N = W * H;
    const before = artComposite(f);
    const d = before.data;
    const out = new Uint8ClampedArray(N * 4);   // شفاف إلا عند بكسلات الظل
    const op = new Uint8Array(N);
    for (let i = 0; i < N; i++) op[i] = d[i * 4 + 3] >= 20 ? 1 : 0;
    const differ = (a, b) => Math.abs(d[a * 4] - d[b * 4]) + Math.abs(d[a * 4 + 1] - d[b * 4 + 1]) + Math.abs(d[a * 4 + 2] - d[b * 4 + 2]) > 60;

    // كل شكل متصل لوحده: أصغر بعد ليه بيمنع العمق إنه يعدّي ١٥٪ منه
    const comp = new Int32Array(N).fill(-1);
    const compMin = [];
    let nc = 0;
    for (let i = 0; i < N; i++) {
      if (!op[i] || comp[i] >= 0) continue;
      const id = nc++;
      const st = [i]; comp[i] = id;
      let x0 = i % W, x1 = x0, y0 = (i / W) | 0, y1 = y0;
      while (st.length) {
        const j = st.pop(), x = j % W, y = (j / W) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && op[j - 1] && comp[j - 1] < 0) { comp[j - 1] = id; st.push(j - 1); }
        if (x < W - 1 && op[j + 1] && comp[j + 1] < 0) { comp[j + 1] = id; st.push(j + 1); }
        if (y > 0 && op[j - W] && comp[j - W] < 0) { comp[j - W] = id; st.push(j - W); }
        if (y < H - 1 && op[j + W] && comp[j + W] < 0) { comp[j + W] = id; st.push(j + W); }
      }
      compMin[id] = Math.min(x1 - x0 + 1, y1 - y0 + 1);
    }

    // مناطق نفس اللون — عشان انتشار المسافة ما يعدّيش من لون للون (الظل ما يطلعش فوق الحد)
    const reg = new Int32Array(N).fill(-1);
    const regMin = [];
    const same = (a, b) => d[a * 4] === d[b * 4] && d[a * 4 + 1] === d[b * 4 + 1] && d[a * 4 + 2] === d[b * 4 + 2] && d[a * 4 + 3] === d[b * 4 + 3];
    let nr = 0;
    for (let i = 0; i < N; i++) {
      if (!op[i] || reg[i] >= 0) continue;
      const id = nr++;
      const st = [i]; reg[i] = id;
      let x0 = i % W, x1 = x0, y0 = (i / W) | 0, y1 = y0;
      while (st.length) {
        const j = st.pop(), x = j % W, y = (j / W) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && op[j - 1] && reg[j - 1] < 0 && same(j, j - 1)) { reg[j - 1] = id; st.push(j - 1); }
        if (x < W - 1 && op[j + 1] && reg[j + 1] < 0 && same(j, j + 1)) { reg[j + 1] = id; st.push(j + 1); }
        if (y > 0 && op[j - W] && reg[j - W] < 0 && same(j, j - W)) { reg[j - W] = id; st.push(j - W); }
        if (y < H - 1 && op[j + W] && reg[j + W] < 0 && same(j, j + W)) { reg[j + W] = id; st.push(j + W); }
      }
      regMin[id] = Math.min(x1 - x0 + 1, y1 - y0 + 1);
    }

    // خريطة مسافة (chamfer 1/1.4142) من حدود تحت/يمين بس — فوق وشمال صفر تغميق
    // capArr: أقصى عمق مسموح لكل بكسل بذرة، بيتنقل مع الانتشار (عشان الشكل الصغير ما ياخدش عمق كبير)
    const distMap = (boundary, capArr) => {
      const dist = new Float32Array(N);
      const cap = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        dist[i] = boundary[i] ? 1 : (op[i] ? 1e9 : -1);
        cap[i] = boundary[i] ? (capArr ? capArr[i] : 1e9) : 1e9;
      }
      const relax = (i, j, w) => { if (dist[j] > 0 && reg[j] === reg[i] && dist[j] + w < dist[i]) { dist[i] = dist[j] + w; cap[i] = cap[j]; } };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (dist[i] <= 0) continue;
        if (x > 0) relax(i, i - 1, 1);
        if (y > 0) relax(i, i - W, 1);
        if (x > 0 && y > 0) relax(i, i - W - 1, 1.4142);
        if (x < W - 1 && y > 0) relax(i, i - W + 1, 1.4142);
      }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
        const i = y * W + x;
        if (dist[i] <= 0) continue;
        if (x < W - 1) relax(i, i + 1, 1);
        if (y < H - 1) relax(i, i + W, 1);
        if (x < W - 1 && y < H - 1) relax(i, i + W + 1, 1.4142);
        if (x > 0 && y < H - 1) relax(i, i + W - 1, 1.4142);
      }
      return { dist, cap };
    };

    const oBR = new Uint8Array(N), iBR = new Uint8Array(N), iCap = new Float32Array(N);
    const nb = (x, y) => (x < 0 || x >= W || y < 0 || y >= H) ? -1 : y * W + x;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!op[i]) continue;
      const below = nb(x, y + 1), right = nb(x + 1, y), above = nb(x, y - 1), left = nb(x - 1, y);
      const trans = j => j < 0 || !op[j];
      const diffCol = j => j >= 0 && op[j] && !same(i, j);
      // ظل الشكل: البكسل اللي تحت/يمينه شفاف
      if (trans(below) || trans(right)) oBR[i] = 1;
      // ظل الحدود بين الألوان: البكسل اللي فوقه/شماله لون تاني (الجزء الغاطس بيتظلّل من فوق)
      let capI = 1e9;
      if (diffCol(above)) capI = Math.min(capI, Math.min(regMin[reg[i]], regMin[reg[above]]));
      if (diffCol(left)) capI = Math.min(capI, Math.min(regMin[reg[i]], regMin[reg[left]]));
      if (capI < 1e8) { iBR[i] = 1; iCap[i] = Math.max(1, Math.min(lvl.depth, Math.floor(capI * 0.15))); }
    }
    const dOBR = cfg.outer ? distMap(oBR, null) : null;
    const dIBR = cfg.inner ? distMap(iBR, iCap) : null;

    // ordered dithering: ٥٠٪ شطرنج كامل، ٢٥٪ بكسل من كل أربعة على قطر
    const ditherHit = (x, y, p) => p >= 1 ? true : (p >= 0.5 ? ((x + y) & 1) === 0 : ((x + y) % 4) === 0);
    const DR = 0.70, DG = 0.76, DB = 0.86;   // تغميق مع إزاحة hue ناحية الأزرق، مش أسود
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (!op[i]) continue;
      // العمق محدود بـ١٥٪ من أصغر بعد للشكل الكبير وأصغر بعد للمنطقة اللونية نفسها (السقف الرفيع ياخد ١ بكسل بس)
      const dim = Math.min(compMin[comp[i]], regMin[reg[i]]);
      // جولة 94: شكل أقل من ٣ بكسل في أصغر بعد (خط ١ بكسل، ٢×٢) ماياخدش ظل خالص —
      // عمق ١ بكسل كان بيغطي الشكل كله فيبان كأنه اتلوّن بلون تاني مش متظلّل
      if (dim < 3) continue;
      const shapeCap = Math.max(1, Math.min(lvl.depth, Math.floor(dim * 0.15)));
      let dd = 1e9;
      if (dOBR && dOBR.dist[i] > 0 && dOBR.dist[i] <= shapeCap) dd = Math.min(dd, dOBR.dist[i]);
      if (dIBR && dIBR.dist[i] > 0 && dIBR.dist[i] <= dIBR.cap[i]) dd = Math.min(dd, dIBR.dist[i]);
      if (!(dd > 0) || dd > 1e8) continue;
      const p = dd <= 1.01 ? 1 : (dd <= 2.01 ? 0.5 : 0.25);
      if (p < 1) {
        const x = i % W, y = (i / W) | 0;
        if (!ditherHit(x, y, p)) continue;
      }
      out[i * 4] = Math.round(d[i * 4] * DR);
      out[i * 4 + 1] = Math.round(d[i * 4 + 1] * DG);
      out[i * 4 + 2] = Math.round(d[i * 4 + 2] * DB);
      out[i * 4 + 3] = 255;
      n++;
    }
    if (!M._shadeSilent) M.pushUndo({ label: 'ظل تلقائي', type: 'project', data: M.serialize() });
    let sl = shadeLayerOf(f);
    if (!sl && n) { sl = M.makeLayer(M.SHADE_LAYER_NAME, W, H); sl.isShade = true; f.layers.push(sl); }
    if (sl) {
      // جولة 96: طبقة الظل دايمًا فوق كل الطبقات — أي طبقة جديدة تتضاف بعدين ما تغطّيهاش
      if (f.layers[f.layers.length - 1] !== sl) {
        const act = f.layers[s.activeLayer];
        f.layers = f.layers.filter(l => l !== sl);
        f.layers.push(sl);
        const ni = f.layers.indexOf(act);
        s.activeLayer = ni >= 0 ? ni : Math.min(s.activeLayer, f.layers.length - 1);
      }
      const sctx = sl.canvas.getContext('2d');
      sctx.clearRect(0, 0, W, H);
      if (n) sctx.putImageData(new ImageData(out, W, H), 0, 0);
    }
    if (!n) { if (!M._shadeSilent) { M.renderAll(); M.toast('مفيش شكل ياخد ظل — الأشكال أقل من ٣ بكسل مابتتظلّلش'); } return; }
    M._shadeTotal = (M._shadeTotal || 0) + n;
    if (M._shadeSilent) return;
    M.renderAll();
    if (M.renderUsedColors) M.renderUsedColors();
    M.autosave();
    M.toast('اتظلّل ' + n + ' بكسل (' + lvl.label + ') على طبقة «ظل» — تقدر تخفيها أو تمسحها');
  };

  // جولة 94: ظل بضغطة واحدة على كل الفريمات والطبقات (للأنيميشن) — تراجع واحد يرجّع الكل
  M.autoShadeAllFrames = function () {
    const s = M.state;
    if (!s || !s.frames || !s.frames.length) return;
    const af = s.activeFrame, al = s.activeLayer;
    M.pushUndo({ label: 'ظل لكل الفريمات', type: 'project', data: M.serialize() });
    M._shadeSilent = true; M._shadeTotal = 0;
    let framesTouched = 0;
    try {
      s.frames.forEach((f, fi) => {
        s.activeFrame = fi;
        s.activeLayer = 0;
        const mark = M._shadeTotal;
        try { M.autoShade(); } catch (e) {}
        if (M._shadeTotal > mark) framesTouched++;
      });
    } finally {
      s.activeFrame = af;
      s.activeLayer = Math.min(al, s.frames[af].layers.length - 1);
      M._shadeSilent = false;
    }
    const n = M._shadeTotal || 0;
    M._shadeTotal = 0;
    if (!n) {
      M.undoStack.pop();
      M.toast('مفيش شكل ياخد ظل في الفريمات دي');
      return;
    }
    M.renderAll();
    if (M.renderUsedColors) M.renderUsedColors();
    M.autosave();
    M.toast('اتظلّل ' + n + ' بكسل في ' + framesTouched + ' فريم على طبقات «ظل» (' + M.shadeLevel().label + ') — Ctrl+Z يرجّع الكل');
  };

  // جولة 88: تصدير/استيراد اللوحة المخصصة كملف
  M.exportCustomPalette = function () {
    const pal = (M.PALETTES['مخصصة'] || []);
    if (!pal.length) { M.toast('لوحة «مخصصة» فاضية — ضيف ألوان الأول'); return; }
    const blob = new Blob([JSON.stringify({ app: 'marsama', kind: 'palette', colors: pal }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'marsama-palette.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    M.toast('اتصدّرت ' + pal.length + ' لون');
  };
  M.importCustomPalette = function (text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { M.toast('الملف مش JSON صالح'); return; }
    const list = Array.isArray(data) ? data : (data && Array.isArray(data.colors) ? data.colors : null);
    if (!list) { M.toast('الملف مفيهوش ألوان'); return; }
    const clean = list.filter(c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)).map(c => c.toLowerCase());
    if (!clean.length) { M.toast('مفيش أكواد ألوان صالحة في الملف'); return; }
    if (!M.PALETTES['مخصصة']) M.PALETTES['مخصصة'] = [];
    let added = 0;
    clean.forEach(c => { if (!M.PALETTES['مخصصة'].includes(c)) { M.PALETTES['مخصصة'].push(c); added++; } });
    M.saveCustomPalette();
    M.setPalette('مخصصة');
    M.rebuildPaletteSelect('مخصصة');
    M.toast('اتضاف ' + added + ' لون للوحة «مخصصة»');
  };

  // ---------- اسم المشروع في الهيدر ----------
  M.isDemo = function () {
    try { return localStorage.getItem('marsama:isDemo') === '1'; } catch (e) { return false; }
  };

  M.syncNameField = function (force) {
    const el = document.getElementById('proj-name');
    if (el && (force || document.activeElement !== el)) el.value = (M.state && M.state.name) || 'بدون عنوان';
  };

  // أول تعديل على المثال: المثال الأصلي بيفضل في المعرض، والشغل بيبقى نسخة اسمها «مشروعي»
  M.materializeDemo = function () {
    if (!M.isDemo()) return false;
    try { localStorage.removeItem('marsama:isDemo'); } catch (e) {}
    if (M.state) M.state.name = 'مشروعي';
    M.syncNameField();
    try { if (M.autosave) M.autosave(); } catch (e) {}
    return true;
  };

  (function bindNameField() {
    const el = document.getElementById('proj-name');
    if (!el) return;
    el.addEventListener('input', () => {
      if (M.materializeDemo && M.state && M.state.name === 'كرة بتتنطط') M.materializeDemo();
      if (M.state) M.state.name = el.value.trim() || 'بدون عنوان';
      M.dirty = true;
    });
    el.addEventListener('change', () => { if (M.autosave) M.autosave(); });
    el.addEventListener('blur', () => {
      if (!el.value.trim()) { el.value = 'بدون عنوان'; if (M.state) M.state.name = 'بدون عنوان'; }
      if (M.autosave) M.autosave();
    });
  })();

  M.pushUndo = function (entry) {
    if (M.materializeDemo) M.materializeDemo();
    M.undoStack.push(entry);
    if (M.undoStack.length > 60) M.undoStack.shift();
    M.redoStack = [];
  };
  M.undo = function () {
    const e = M.undoStack.pop();
    if (!e) { M.toast('لا يوجد ما تتراجع عنه'); return; }
    M.sfx('undo');
    if (e.type === 'pixels') {
      const s = M.state;
      M.redoStack.push({ type: 'pixels', f: e.f, l: e.l, before: s.frames[e.f].layers[e.l].canvas.getContext('2d').getImageData(0, 0, s.w, s.h) });
      s.activeFrame = e.f; s.activeLayer = Math.min(e.l, s.frames[e.f].layers.length - 1);
      restoreLayer(e.before);
    } else { // project
      M.redoStack.push({ type: 'project', data: M.serialize() });
      M.deserialize(e.data);
    }
    M.renderAll();
    if (M.refreshShade) setTimeout(() => M.refreshShade(), 200);
  };
  M.redo = function () {
    const e = M.redoStack.pop();
    if (!e) { M.toast('لا يوجد ما تعيده'); return; }
    M.sfx('redo');
    if (e.type === 'pixels') {
      const s = M.state;
      M.undoStack.push({ type: 'pixels', f: e.f, l: e.l, before: s.frames[e.f].layers[e.l].canvas.getContext('2d').getImageData(0, 0, s.w, s.h) });
      s.activeFrame = e.f; s.activeLayer = Math.min(e.l, s.frames[e.f].layers.length - 1);
      restoreLayer(e.before);
    } else {
      M.undoStack.push({ type: 'project', data: M.serialize() });
      M.deserialize(e.data);
    }
    M.renderAll();
    if (M.refreshShade) setTimeout(() => M.refreshShade(), 200);
  };

  // ---------- التسلسل (حفظ/تحميل) ----------
  M.serialize = function () {
    const s = M.state;
    return {
      app: 'marsama', v: 1, name: s.name, w: s.w, h: s.h,
      activeFrame: s.activeFrame, activeLayer: s.activeLayer,
      paletteName: M.paletteName,
      view: { grid: M.showGrid, gridStep: M.gridStep || 1, mirror: M.mirror || 'none', tol: M.fillTolerance || 0, fps: M.fps || 6 },
      frames: s.frames.map(f => ({
        name: f.name || '',
        delay: f.delay || 1,
        layers: f.layers.map(l => ({
          name: l.name, visible: l.visible, opacity: l.opacity, locked: !!l.locked,
          data: l.canvas.toDataURL('image/png'),
        })),
      })),
    };
  };

  M.deserialize = function (obj) {
    let pendingImgs = 0;
    const afterImgs = () => {
      M.renderArt();
      if (M.renderFramesStrip) { try { M.renderFramesStrip(); } catch (e) {} }
      if (M.renderTileView) { try { M.renderTileView(); } catch (e) {} }
    };
    const s = {
      name: obj.name || 'بدون عنوان', w: obj.w, h: obj.h,
      activeFrame: obj.activeFrame || 0, activeLayer: obj.activeLayer || 0,
      frames: obj.frames.map(f => ({
        name: f.name || '',
        delay: f.delay || 1,
        layers: f.layers.map(l => {
          const nl = M.makeLayer(l.name, obj.w, obj.h);
          nl.visible = l.visible !== false; nl.opacity = l.opacity == null ? 100 : l.opacity;
          nl.locked = !!l.locked;
          if (l.data) {
            const img = new Image();
            img.src = l.data; // متزامن للرسم بعد onload
            pendingImgs++;
            img.onload = () => {
              nl.canvas.getContext('2d').drawImage(img, 0, 0);
              // بعد آخر صورة: نعيد رسم اللوحة ومصغرات الفريمات (فتح من المعرض)
              if (--pendingImgs <= 0) afterImgs();
            };
          }
          return nl;
        }),
      })),
    };
    if (obj.paletteName && M.PALETTES[obj.paletteName]) M.setPalette(obj.paletteName);
    // إعدادات العرض المحفوظة مع المشروع (الشبكة/خطوتها/المرآة/تسامح التعبئة/سرعة العرض)
    if (obj.view) {
      const v = obj.view;
      M.showGrid = v.grid !== false;
      M.gridStep = v.gridStep || 1;
      if (v.mirror) M.mirror = v.mirror;
      M.fillTolerance = v.tol || 0;
      if (v.fps) M.fps = v.fps;
      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val; };
      const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
      setChk('opt-grid', M.showGrid);
      setVal('opt-gridstep', String(M.gridStep));
      setVal('opt-mirror', M.mirror);
      setVal('opt-tol', String(M.fillTolerance));
      setVal('anim-fps', String(M.fps));
      const tl = document.getElementById('tol-label'); if (tl) tl.textContent = String(M.fillTolerance);
      const fl = document.getElementById('fps-label'); if (fl) fl.textContent = String(M.fps);
    }
    M.state = s;
    if (M.syncNameField) M.syncNameField(true);
    M.panX = 0; M.panY = 0;
    M.applyZoom();
  };

  // ---------- التحديد والنقل ----------
  M.sel = null;      // {x0,y0,x1,y1}
  M.selFloat = null; // {canvas, x, y, homeX, homeY, before}
  let selDragging = false, selMoving = false, selGrab = null;

  function selNormalize(a, b) {
    return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
  }
  function inSel(p, r) { return r && p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1; }

  function drawSelOverlay() {
    clearOverlay();
    const ctx = over().getContext('2d');
    if (M.selFloat) {
      ctx.save();
      ctx.clearRect(0, 0, M.state.w, M.state.h);
      ctx.drawImage(M.selFloat.canvas, M.selFloat.x, M.selFloat.y);
      ctx.restore();
      dashedRect(ctx, M.selFloat.x, M.selFloat.y, M.selFloat.x + M.selFloat.canvas.width - 1, M.selFloat.y + M.selFloat.canvas.height - 1);
    } else if (M.sel) {
      dashedRect(ctx, M.sel.x0, M.sel.y0, M.sel.x1, M.sel.y1);
    }
  }
  function dashedRect(ctx, x0, y0, x1, y1) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1 / M.zoom, 0.08);
    ctx.setLineDash([4 / M.zoom, 3 / M.zoom]);
    ctx.strokeRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    ctx.restore();
  }

  function cutToFloat() {
    const s = M.state, l = M.layer(), ctx = l.canvas.getContext('2d');
    const r = M.sel;
    const buf = document.createElement('canvas');
    buf.width = r.x1 - r.x0 + 1; buf.height = r.y1 - r.y0 + 1;
    buf.getContext('2d').drawImage(l.canvas, r.x0, r.y0, buf.width, buf.height, 0, 0, buf.width, buf.height);
    M.selFloat = {
      canvas: buf, x: r.x0, y: r.y0, homeX: r.x0, homeY: r.y0,
      before: ctx.getImageData(0, 0, s.w, s.h),
    };
    ctx.clearRect(r.x0, r.y0, buf.width, buf.height);
    M.sel = null;
    M.renderArt();
  }

  M.commitFloat = function () {
    if (!M.selFloat) return;
    const f = M.selFloat, ctx = M.layer().canvas.getContext('2d');
    ctx.drawImage(f.canvas, f.x, f.y);
    M.pushUndo({ label: 'تثبيت تحديد', type: 'pixels', f: M.state.activeFrame, l: M.state.activeLayer, before: f.before });
    M.selFloat = null;
    clearOverlay();
    M.renderArt(); M.afterStroke();
  };
  M.stampFloat = function () {
    if (!M.selFloat) return;
    const f = M.selFloat, ctx = M.layer().canvas.getContext('2d');
    const before = ctx.getImageData(0, 0, M.state.w, M.state.h);
    ctx.drawImage(f.canvas, f.x, f.y);
    M.pushUndo({ label: 'ختم', type: 'pixels', f: M.state.activeFrame, l: M.state.activeLayer, before });
    M.renderArt(); M.afterStroke();
    M.toast('خُتم في مكانه — حرّك واختم تاني (S)');
  };
  M.cancelFloat = function () {
    if (!M.selFloat) return;
    const f = M.selFloat, ctx = M.layer().canvas.getContext('2d');
    ctx.drawImage(f.canvas, f.homeX, f.homeY);
    M.selFloat = null;
    clearOverlay();
    M.renderArt();
  };
  M.selectAll = function () {
    const s = M.state;
    if (M.selFloat) M.commitFloat();
    if (M.tool !== 'select') M.selectTool('select');
    M.sel = { x0: 0, y0: 0, x1: s.w - 1, y1: s.h - 1 };
    drawSelOverlay();
    M.toast('اتحددت اللوحة كلها — انسخ أو قص أو احذف');
  };

  // ---------- نسخ/قص/لصق التحديد ----------
  M.selClipboard = null;
  M.copySelection = function () {
    if (M.selFloat) {
      const buf = document.createElement('canvas');
      buf.width = M.selFloat.canvas.width; buf.height = M.selFloat.canvas.height;
      buf.getContext('2d').drawImage(M.selFloat.canvas, 0, 0);
      M.selClipboard = buf;
      M.toast('اتنسخ التحديد');
      return true;
    }
    if (!M.sel) return false;
    const s = M.state, l = M.layer(), r = M.sel;
    const buf = document.createElement('canvas');
    buf.width = r.x1 - r.x0 + 1; buf.height = r.y1 - r.y0 + 1;
    buf.getContext('2d').drawImage(l.canvas, r.x0, r.y0, buf.width, buf.height, 0, 0, buf.width, buf.height);
    M.selClipboard = buf;
    M.toast('اتنسخ التحديد — Ctrl+V للصق');
    return true;
  };
  M.cutSelection = function () {
    if (!M.copySelection()) return false;
    M.deleteSelection();
    return true;
  };
  M.pasteFloat = function () {
    if (!M.selClipboard) return false;
    if (M.selFloat) M.commitFloat();
    const s = M.state;
    const buf = document.createElement('canvas');
    buf.width = M.selClipboard.width; buf.height = M.selClipboard.height;
    buf.getContext('2d').drawImage(M.selClipboard, 0, 0);
    const x = Math.max(0, Math.min(s.w - buf.width, 2));
    const y = Math.max(0, Math.min(s.h - buf.height, 2));
    M.selFloat = {
      canvas: buf, x, y, homeX: x, homeY: y,
      before: M.layer().canvas.getContext('2d').getImageData(0, 0, s.w, s.h),
    };
    M.sel = null;
    if (M.tool !== 'select') M.selectTool('select');
    M._suppressImagePaste = true; // منع حوار استيراد الصورة لو الحافظة فيها صورة كمان
    M.renderArt();
    drawSelOverlay();
    M.toast('اتلصق — حرّكه واضغط Enter للتثبيت');
    return true;
  };

  // ---------- العصا السحرية: تحديد كل بكسلات نفس اللون ----------
  M.wandPick = function (p, contiguous) {
    if (M.selFloat) M.commitFloat();
    const s = M.state, l = M.layer(), ctx = l.canvas.getContext('2d');
    if (p.x < 0 || p.y < 0 || p.x >= s.w || p.y >= s.h) return;
    const before = ctx.getImageData(0, 0, s.w, s.h);
    const img = ctx.getImageData(0, 0, s.w, s.h);
    const d = img.data;
    const i0 = (p.y * s.w + p.x) * 4;
    const r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2], a0 = d[i0 + 3];
    if (a0 === 0) { M.toast('لا يوجد لون هنا — اضغط على بكسل مرسوم'); return; }
    const match = (x, y) => {
      const i = (y * s.w + x) * 4;
      return d[i] === r0 && d[i + 1] === g0 && d[i + 2] === b0 && d[i + 3] === a0;
    };
    const chosen = new Set();
    if (contiguous) { // فيض من نقطة الضغط: المتصل فقط (4 اتجاهات)
      const q = [[p.x, p.y]];
      chosen.add(p.x + ',' + p.y);
      while (q.length) {
        const [qx, qy] = q.pop();
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = qx + dx, ny = qy + dy, k = nx + ',' + ny;
          if (nx < 0 || ny < 0 || nx >= s.w || ny >= s.h || chosen.has(k)) return;
          if (match(nx, ny)) { chosen.add(k); q.push([nx, ny]); }
        });
      }
    } else {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (match(x, y)) chosen.add(x + ',' + y);
    }
    let x0 = s.w, y0 = s.h, x1 = -1, y1 = -1, count = 0;
    chosen.forEach(k => {
      const [x, y] = k.split(',').map(Number);
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      count++;
    });
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const buf = document.createElement('canvas');
    buf.width = bw; buf.height = bh;
    const bctx = buf.getContext('2d');
    const bimg = bctx.createImageData(bw, bh);
    const bd = bimg.data;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * s.w + x) * 4;
        if (chosen.has(x + ',' + y)) {
          const j = ((y - y0) * bw + (x - x0)) * 4;
          bd[j] = d[i]; bd[j + 1] = d[i + 1]; bd[j + 2] = d[i + 2]; bd[j + 3] = d[i + 3];
          d[i + 3] = 0; // يتشال من الطبقة لحد ما يتثبت
        }
      }
    }
    bctx.putImageData(bimg, 0, 0);
    ctx.putImageData(img, 0, 0);
    M.selFloat = { canvas: buf, x: x0, y: y0, homeX: x0, homeY: y0, before };
    M.sel = null;
    if (M.tool !== 'select') M.selectTool('select');
    drawSelOverlay();
    M.renderArt();
    M.toast(`العصا السحرية حددت ${count} بكسل ${contiguous ? 'متصل' : 'من نفس اللون'} — حرّكها أو Enter للتثبيت`);
  };

  // نقل وتكبير التحديد العائم بالأسهم و +/-
  M.nudgeFloat = function (dx, dy, big) {
    const f = M.selFloat; if (!f) return false;
    const s = M.state, step = big ? 8 : 1;
    f.x = Math.max(-f.canvas.width + 1, Math.min(s.w - 1, f.x + dx * step));
    f.y = Math.max(-f.canvas.height + 1, Math.min(s.h - 1, f.y + dy * step));
    drawSelOverlay();
    return true;
  };
  M.scaleFloat = function (k) {
    const f = M.selFloat; if (!f) return false;
    const w2 = Math.max(1, Math.round(f.canvas.width * k));
    const h2 = Math.max(1, Math.round(f.canvas.height * k));
    if (w2 === f.canvas.width && h2 === f.canvas.height) return false;
    const buf = document.createElement('canvas');
    buf.width = w2; buf.height = h2;
    const bx = buf.getContext('2d');
    bx.imageSmoothingEnabled = false;
    bx.drawImage(f.canvas, 0, 0, w2, h2);
    f.canvas = buf;
    const s = M.state;
    f.x = Math.max(-w2 + 1, Math.min(s.w - 1, f.x));
    f.y = Math.max(-h2 + 1, Math.min(s.h - 1, f.y));
    drawSelOverlay();
    M.toast(k > 1 ? 'كبّرت التحديد \u2066×2\u2069' : 'صغّرت التحديد \u2066÷2\u2069');
    return true;
  };

  // ---------- أداة النص: تحويل النص إلى بكسل ----------
  M.textFloat = function (text, x, y, size) {
    text = (text || '').replace(/\s+$/, '');
    if (!text.trim()) { M.toast('اكتب نصًا أولًا'); return false; }
    if (M.selFloat) M.commitFloat();
    size = size || 12;
    const lines = text.split('\n').slice(0, 8);
    const pad = 2;
    const font = `bold ${size}px Cairo, sans-serif`;
    const meas = document.createElement('canvas').getContext('2d');
    meas.font = font;
    let w = 1;
    lines.forEach(l => { w = Math.max(w, Math.ceil(meas.measureText(l).width)); });
    const lh = Math.round(size * 1.35);
    const buf = document.createElement('canvas');
    buf.width = w + pad * 2; buf.height = lh * lines.length + pad * 2;
    const bctx = buf.getContext('2d');
    bctx.font = font;
    bctx.textBaseline = 'top';
    bctx.textAlign = 'left';
    bctx.fillStyle = M.color;
    lines.forEach((l, i) => bctx.fillText(l, pad, pad + i * lh));
    // تحويل إلى بكسل صافي: عتبة على قناة الشفافية
    const img = bctx.getImageData(0, 0, buf.width, buf.height);
    const d = img.data;
    const hex = /^#([0-9a-f]{6})$/i.exec(M.color);
    const rgb = hex ? [parseInt(hex[1].slice(0, 2), 16), parseInt(hex[1].slice(2, 4), 16), parseInt(hex[1].slice(4, 6), 16)] : null;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 110) { d[i + 3] = 0; }
      else {
        if (rgb) { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; }
        d[i + 3] = 255;
      }
    }
    bctx.putImageData(img, 0, 0);
    const s = M.state;
    const fx = Math.max(-buf.width + 1, Math.min(s.w - 1, x));
    const fy = Math.max(-buf.height + 1, Math.min(s.h - 1, y));
    M.selFloat = {
      canvas: buf, x: fx, y: fy, homeX: fx, homeY: fy,
      before: M.layer().canvas.getContext('2d').getImageData(0, 0, s.w, s.h),
    };
    M.sel = null;
    if (M.tool !== 'select') M.selectTool('select');
    M.renderArt();
    drawSelOverlay();
    M.toast('حرّك النص واضغط Enter للتثبيت');
    return true;
  };

  // قلب/تدوير التحديد العائم (H / V / T)
  M.flipFloat = function (mode) {
    const f = M.selFloat;
    if (!f) return false;
    const tmp = document.createElement('canvas');
    if (mode === 'rot') { tmp.width = f.canvas.height; tmp.height = f.canvas.width; }
    else { tmp.width = f.canvas.width; tmp.height = f.canvas.height; }
    const tctx = tmp.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    tctx.save();
    if (mode === 'x') { tctx.translate(tmp.width, 0); tctx.scale(-1, 1); }
    else if (mode === 'y') { tctx.translate(0, tmp.height); tctx.scale(1, -1); }
    else {
      tctx.translate(tmp.width / 2, tmp.height / 2);
      tctx.rotate(Math.PI / 2);
      tctx.translate(-f.canvas.width / 2, -f.canvas.height / 2);
    }
    tctx.drawImage(f.canvas, 0, 0);
    tctx.restore();
    f.canvas = tmp;
    drawSelOverlay();
    M.toast(mode === 'rot' ? 'اتدوّر التحديد 90°' : 'اتقلب التحديد');
    return true;
  };

  M.deleteSelection = function () {
    if (M.selFloat) { // حذف المحتوى العائم = قص بلا لصق
      M.pushUndo({ label: 'حذف المحدد', type: 'pixels', f: M.state.activeFrame, l: M.state.activeLayer, before: M.selFloat.before });
      M.selFloat = null; clearOverlay(); M.renderArt(); M.afterStroke();
      return;
    }
    if (!M.sel) return;
    const s = M.state, ctx = M.layer().canvas.getContext('2d');
    const before = ctx.getImageData(0, 0, s.w, s.h);
    ctx.clearRect(M.sel.x0, M.sel.y0, M.sel.x1 - M.sel.x0 + 1, M.sel.y1 - M.sel.y0 + 1);
    M.pushUndo({ label: 'حذف المحدد', type: 'pixels', f: s.activeFrame, l: s.activeLayer, before });
    M.sel = null; clearOverlay(); M.renderArt(); M.afterStroke();
  };

  // ---------- إدخال المؤشر ----------
  let drawing = false, startPt = null, lastPt = null, strokeBefore = null, curPath = [], shiftDraw = false;
  let curve = null; // المرحلة التانية من أداة المنحنى: {ax, ay, bx, by, before}

  // نقاط منحنى بيزيه تربيعي من A عبر نقطة التحكم C إلى B، متصلة بلا فجوات
  function bezierPoints(ax, ay, cx, cy, bx, by) {
    const dist = Math.abs(bx - ax) + Math.abs(by - ay) + Math.abs(cx - ax) + Math.abs(cy - ay);
    const steps = Math.max(24, dist * 2);
    const pts = [], set = new Set();
    let prev = null;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const x = Math.round(u * u * ax + 2 * u * t * cx + t * t * bx);
      const y = Math.round(u * u * ay + 2 * u * t * cy + t * t * by);
      if (prev && (prev[0] !== x || prev[1] !== y)) {
        linePoints(prev[0], prev[1], x, y).forEach(([lx, ly]) => {
          const k = lx + ',' + ly;
          if (!set.has(k)) { set.add(k); pts.push([lx, ly]); }
        });
      } else if (!prev) {
        const k = x + ',' + y;
        if (!set.has(k)) { set.add(k); pts.push([x, y]); }
      }
      prev = [x, y];
    }
    return pts;
  }

  function previewCurve(cp) { // معاينة حية أثناء اختيار نقطة التحكم
    clearOverlay();
    const ctx = over().getContext('2d');
    ctx.save();
    ctx.globalAlpha = 0.75;
    bezierPoints(curve.ax, curve.ay, cp.x, cp.y, curve.bx, curve.by).forEach(([x, y]) =>
      mirrorPoints(x, y).forEach(([mx, my]) => putPixel(ctx, mx, my, M.color, M.brush)));
    ctx.restore();
  }

  M.cancelCurve = function () {
    if (!curve) return false;
    curve = null; clearOverlay();
    M.toast('اتلغى المنحنى');
    return true;
  };
  M._suppressImagePaste = false;

  // معاينة خط مستقيم أثناء الرسم الحر (Shift)
  function previewShiftLine(p) {
    clearOverlay();
    const ctx = over().getContext('2d');
    ctx.save();
    ctx.globalAlpha = 0.75;
    const col = M.tool === 'eraser' ? 'rgba(255,255,255,0.7)' : M.color;
    linePoints(startPt.x, startPt.y, p.x, p.y).forEach(([x, y]) =>
      mirrorPoints(x, y).forEach(([mx, my]) => putPixel(ctx, mx, my, col, M.tool === 'eraser' ? 1 : M.brush)));
    ctx.restore();
  }

  function canvasPos(ev) {
    const c = over(), r = c.getBoundingClientRect();
    const cx = (ev.clientX - r.left) / r.width, cy = (ev.clientY - r.top) / r.height;
    const s = M.state;
    return {
      x: Math.max(0, Math.min(s.w - 1, Math.floor(cx * s.w))),
      y: Math.max(0, Math.min(s.h - 1, Math.floor(cy * s.h))),
    };
  }

  function clearOverlay() {
    const s = M.state;
    over().getContext('2d').clearRect(0, 0, s.w, s.h);
  }

  // نقاط المستطيل/البيضاوي — محيط أو ممتلئ حسب M.fillShape
  function shapePts(tool, sx, sy, px, py) {
    const pts = [];
    const x0 = Math.min(sx, px), x1 = Math.max(sx, px);
    const y0 = Math.min(sy, py), y1 = Math.max(sy, py);
    if (tool === 'rect') {
      if (M.fillShape) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) pts.push([x, y]);
      } else {
        for (let x = x0; x <= x1; x++) { pts.push([x, y0], [x, y1]); }
        for (let y = y0; y <= y1; y++) { pts.push([x0, y], [x1, y]); }
      }
      return pts;
    }
    const rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, cx = x0 + rx, cy = y0 + ry;
    if (M.fillShape) {
      if (rx < 0.5 || ry < 0.5) { // بيضاوي رفيع جدًا: املأ المستطيل
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) pts.push([x, y]);
        return pts;
      }
      for (let y = y0; y <= y1; y++) {
        const t = (y - cy) / ry;
        const w = rx * Math.sqrt(Math.max(0, 1 - t * t));
        for (let x = Math.ceil(cx - w); x <= Math.floor(cx + w); x++) pts.push([x, y]);
      }
      return pts;
    }
    const steps = Math.max(24, (x1 - x0 + y1 - y0) * 2);
    const set = new Set();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = Math.round(cx + rx * Math.cos(a)), y = Math.round(cy + ry * Math.sin(a));
      const k = x + ',' + y;
      if (!set.has(k)) { set.add(k); pts.push([x, y]); }
    }
    return pts;
  }

  function previewShape(p) {
    clearOverlay();
    if (!p) return;
    const ctx = over().getContext('2d');
    ctx.save();
    ctx.globalAlpha = 0.75;
    const col = M.tool === 'eraser' ? 'rgba(255,255,255,0.7)' : M.color;
    if (M.tool === 'gradient') {
      ctx.strokeStyle = M.color;
      ctx.lineWidth = Math.max(1 / M.zoom, 0.15);
      ctx.setLineDash([2 / M.zoom, 2 / M.zoom]);
      ctx.beginPath();
      ctx.moveTo(startPt.x + 0.5, startPt.y + 0.5);
      ctx.lineTo(p.x + 0.5, p.y + 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = M.gradColor2 || '#ffffff';
      ctx.fillRect(p.x, p.y, 1, 1);
      ctx.restore();
      return;
    }
    const pts = [];
    if (M.tool === 'line' || M.tool === 'curve') {
      linePoints(startPt.x, startPt.y, p.x, p.y).forEach(([x, y]) => pts.push([x, y]));
    } else if (M.tool === 'rect' || M.tool === 'ellipse') {
      shapePts(M.tool, startPt.x, startPt.y, p.x, p.y).forEach(([x, y]) => pts.push([x, y]));
    }
    pts.forEach(([x, y]) => {
      mirrorPoints(x, y).forEach(([mx, my]) => putPixel(ctx, mx, my, col, M.tool === 'eraser' ? 1 : M.brush));
    });
    ctx.restore();
  }

  function commitShape(p) {
    const ctx = M.layer().canvas.getContext('2d');
    const erase = M.tool === 'eraser';
    ctx.save();
    if (erase) ctx.globalCompositeOperation = 'destination-out';
    const apply = (x, y) => mirrorPoints(x, y).forEach(([mx, my]) =>
      erase ? ctx.fillRect(mx, my, 1, 1) : putPixel(ctx, mx, my, M.color, M.brush));
    if (M.tool === 'line') linePoints(startPt.x, startPt.y, p.x, p.y).forEach(([x, y]) => apply(x, y));
    else if (M.tool === 'rect' || M.tool === 'ellipse') {
      // نعيد استخدام حساب المعاينة برسمه على الطبقة مباشرة
      const tmp = document.createElement('canvas');
      tmp.width = M.state.w; tmp.height = M.state.h;
      const tctx = tmp.getContext('2d');
      const bakTool = M.tool;
      // حساب النقاط بنفس منطق المعاينة
      const pts = shapePts(bakTool, startPt.x, startPt.y, p.x, p.y);
      pts.forEach(([x, y]) => mirrorPoints(x, y).forEach(([mx, my]) =>
        erase ? tctx.fillRect(mx, my, 1, 1) : putPixel(tctx, mx, my, erase ? '#000' : M.color, M.brush)));
      if (erase) { ctx.fillStyle = '#000'; }
      ctx.drawImage(tmp, 0, 0);
    }
    ctx.restore();
  }

  M.initInput = function () {
    const c = over();
    // قرصة التكبير بإصبعين
    const activePtrs = new Map();
    let pinch = null;
    const pDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    c.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      try { c.setPointerCapture(ev.pointerId); } catch (e) {}
      activePtrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (activePtrs.size === 2) {
        drawing = false; selDragging = false; selMoving = false; strokeBefore = null;
        clearOverlay();
        const pts = [...activePtrs.values()];
        const wrap = document.getElementById('canvas-wrap'), wr = wrap.getBoundingClientRect();
        pinch = {
          d0: pDist(pts[0], pts[1]), z0: M.zoom,
          mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
          px: M.panX, py: M.panY,
          w0: M.state.w * M.zoom, h0: M.state.h * M.zoom,
          cx: wr.left + wr.width / 2, cy: wr.top + wr.height / 2,
        };
        return;
      }
      // جولة 81: الطبقة المقفولة مينفعش ترسم عليها
      const lk = M.layer();
      if (lk && lk.locked && M.tool !== 'picker') {
        M.toast('الطبقة «' + lk.name + '» مقفولة — افتحها من قائمة الطبقات');
        return;
      }
      const p = canvasPos(ev);
      if (M.tool === 'picker') {
        const s = M.state;
        const flat = document.createElement('canvas');
        flat.width = s.w; flat.height = s.h;
        M.flatten(flat.getContext('2d'), s.activeFrame, true);
        const d = flat.getContext('2d').getImageData(p.x, p.y, 1, 1).data;
        if (d[3] > 0) M.setColor('#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''));
        else M.toast('لا يوجد لون هنا');
        return;
      }
      if (M.tool === 'text') {
        if (M.selFloat) M.commitFloat();
        if (M.textDialog) M.textDialog(p.x, p.y);
        return;
      }
      if (M.tool === 'wand') {
        M.wandPick(p, ev.shiftKey);
        return;
      }
      if (M.tool === 'select') {
        if (M.selFloat) {
          const f = M.selFloat;
          const fr = { x0: f.x, y0: f.y, x1: f.x + f.canvas.width - 1, y1: f.y + f.canvas.height - 1 };
          if (inSel(p, fr)) { selMoving = true; selGrab = { dx: p.x - f.x, dy: p.y - f.y }; }
          else M.commitFloat();
          return;
        }
        if (M.sel && inSel(p, M.sel)) {
          cutToFloat();
          selMoving = true; selGrab = { dx: p.x - M.selFloat.x, dy: p.y - M.selFloat.y };
          drawSelOverlay();
          return;
        }
        selDragging = true; startPt = p; lastPt = p; M.sel = null; clearOverlay();
        return;
      }
      if (M.tool === 'curve') {
        if (curve) { // الضغطة التانية: تثبيت نقطة التحكم ورسم المنحنى
          const ctx = M.layer().canvas.getContext('2d');
          bezierPoints(curve.ax, curve.ay, p.x, p.y, curve.bx, curve.by).forEach(([x, y]) =>
            mirrorPoints(x, y).forEach(([mx, my]) => putPixel(ctx, mx, my, M.color, M.brush)));
          M.pushUndo({ label: 'منحنى', type: 'pixels', f: M.state.activeFrame, l: M.state.activeLayer, before: curve.before });
          curve = null;
          clearOverlay();
          M.renderArt(); M.afterStroke();
          M.toast('اترسم المنحنى');
          return;
        }
        drawing = true; startPt = p; lastPt = p;
        strokeBefore = snapshotLayer();
        return;
      }
      drawing = true; startPt = p; lastPt = p; curPath = [[p.x, p.y]];
      strokeBefore = snapshotLayer();
      M._shadeDir = ev.shiftKey ? -26 : 22;
      shiftDraw = ev.shiftKey && (M.tool === 'pencil' || M.tool === 'eraser');
      if (M.tool === 'pencil' || M.tool === 'eraser' || M.tool === 'spray' || M.tool === 'shade' || M.tool === 'dither' || M.tool === 'hatch' || M.tool === 'grid') {
        if (shiftDraw) previewShiftLine(p);
        else {
          const ctx = M.layer().canvas.getContext('2d');
          drawBrush(ctx, p.x, p.y, M.tool === 'eraser');
          M.renderArt();
          M.sfx('draw');
        }
      } else if (M.tool === 'fill') {
        const fctx = M.layer().canvas.getContext('2d');
        if (ev.altKey) {
          const n = replaceColorAll(fctx, p.x, p.y, M.color);
          if (n) M.toast('استُبدل ' + n + ' بكسل في الطبقة كلها');
        } else {
          floodFill(fctx, p.x, p.y, M.color);
        }
        M.pushUndo({ label: ev.altKey ? 'استبدال لون' : 'تعبئة', type: 'pixels', f: M.state.activeFrame, l: M.state.activeLayer, before: strokeBefore });
        M.buzz(14);
        M.sfx('fill');
        drawing = false;
        M.renderArt(); M.afterStroke();
      }
    });
    c.addEventListener('pointermove', ev => {
      if (activePtrs.has(ev.pointerId)) activePtrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pinch && activePtrs.size === 2) {
        const pts = [...activePtrs.values()];
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        const d = pDist(pts[0], pts[1]);
        const z = Math.max(2, Math.min(64, Math.round(pinch.z0 * d / Math.max(1, pinch.d0))));
        // البكسل اللي كان تحت صوابع المستخدم يفضل تحتها بالظبط بعد التكبير/التحريك
        const ax = (pinch.mid.x - (pinch.cx - pinch.w0 / 2 + pinch.px)) / pinch.z0;
        const ay = (pinch.mid.y - (pinch.cy - pinch.h0 / 2 + pinch.py)) / pinch.z0;
        M.zoom = z;
        M.panX = mid.x - ax * z - (pinch.cx - (M.state.w * z) / 2);
        M.panY = mid.y - ay * z - (pinch.cy - (M.state.h * z) / 2);
        M.applyView();
        return;
      }
      const p = canvasPos(ev);
      if (selMoving && M.selFloat) {
        M.selFloat.x = Math.max(-M.selFloat.canvas.width + 1, Math.min(M.state.w - 1, p.x - selGrab.dx));
        M.selFloat.y = Math.max(-M.selFloat.canvas.height + 1, Math.min(M.state.h - 1, p.y - selGrab.dy));
        drawSelOverlay();
        return;
      }
      if (selDragging) {
        M.sel = selNormalize(startPt, p);
        drawSelOverlay();
        lastPt = p;
        return;
      }
      if (M.tool === 'curve' && curve) { // مرحلة نقطة التحكم: معاينة حية من غير زرار
        previewCurve(p);
        lastPt = p;
        return;
      }
      if (!drawing) return;
      if (shiftDraw) { previewShiftLine(p); lastPt = p; return; }
      if (p.x === lastPt.x && p.y === lastPt.y && M.tool !== 'spray') return;
      if (M.tool === 'line' || M.tool === 'rect' || M.tool === 'ellipse' || M.tool === 'gradient' || M.tool === 'curve') {
        previewShape(p);
      } else {
        const ctx = M.layer().canvas.getContext('2d');
        const seg = linePoints(lastPt.x, lastPt.y, p.x, p.y);
        let drawSeg = seg;
        if (M.tool === 'pencil' && M.brush === 1 && M.perfect) {
          curPath = curPath.concat(seg.slice(1));
          if (curPath.length > 96) curPath = curPath.slice(-48); // نحافظ على سرعة الرسم في السحبات الطويلة
          drawSeg = perfectFilter(curPath).slice(-seg.length);
        }
        drawSeg.forEach(([x, y]) => drawBrush(ctx, x, y, M.tool === 'eraser'));
        M.renderArt();
        M.sfxTick();
      }
      lastPt = p;
    });
    const endStroke = ev => {
      activePtrs.delete(ev.pointerId);
      if (activePtrs.size < 2) pinch = null;      if (selMoving) { selMoving = false; return; } // العائم يفضل لحد ما يتثبت
      if (selDragging) { selDragging = false; if (M.sel) drawSelOverlay(); return; }
      if (!drawing) return;
      drawing = false;
      const p = lastPt;
      if (M.tool === 'curve') { // أول سحبة: ثبّت الطرفين واستنى نقطة التحكم
        curve = { ax: startPt.x, ay: startPt.y, bx: p.x, by: p.y, before: strokeBefore };
        strokeBefore = null;
        M.renderArt();
        M.toast('حرّك المؤشر واضغط نقطة التحكم عشان تثني المنحنى — Esc للإلغاء');
        return;
      }
      if (shiftDraw) {
        const ctx = M.layer().canvas.getContext('2d');
        linePoints(startPt.x, startPt.y, p.x, p.y).forEach(([x, y]) =>
          drawBrush(ctx, x, y, M.tool === 'eraser'));
        clearOverlay();
        shiftDraw = false;
      }
      if (M.tool === 'line' || M.tool === 'rect' || M.tool === 'ellipse') {
        commitShape(p);
        clearOverlay();
      }
      if (M.tool === 'gradient') {
        clearOverlay();
        if (p.x !== startPt.x || p.y !== startPt.y) {
          const sb = strokeBefore; strokeBefore = null;
          M.applyGradient(startPt.x, startPt.y, p.x, p.y, sb);
        }
      }
      if (strokeBefore) {
        const TL = { pencil: 'قلم', eraser: 'ممحاة', spray: 'بخاخ', shade: 'تظليل', dither: 'تنقيط', hatch: 'تهشير', grid: 'شبكة', line: 'خط', rect: 'مستطيل', ellipse: 'بيضاوي', gradient: 'تدرج لوني' };
        M.pushUndo({ label: TL[M.tool] || 'رسم', type: 'pixels', f: M.state.activeFrame, l: M.state.activeLayer, before: strokeBefore });
        strokeBefore = null;
      }
      M.renderArt(); M.afterStroke();
    };
    c.addEventListener('pointerup', endStroke);
    c.addEventListener('pointercancel', endStroke);
    c.addEventListener('contextmenu', ev => {
      ev.preventDefault(); // زر أيمن = قطارة سريعة
      const p = canvasPos(ev);
      const s = M.state;
      const flat = document.createElement('canvas');
      flat.width = s.w; flat.height = s.h;
      M.flatten(flat.getContext('2d'), s.activeFrame, true);
      const d = flat.getContext('2d').getImageData(p.x, p.y, 1, 1).data;
      if (d[3] > 0) M.setColor('#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''));
    });
    // تكبير بعجلة الفأرة
    document.getElementById('canvas-wrap').addEventListener('wheel', ev => {
      ev.preventDefault();
      M.zoom = Math.max(2, Math.min(64, M.zoom + (ev.deltaY < 0 ? 2 : -2)));
      M.applyZoom();
    }, { passive: false });
  };

  // جولة 96: لو الفريم فيه طبقة «ظل»، حدّثها بعد كل خطوة رسم عشان الظل يمشي مع الرسم
  M.refreshShade = function () {
    if (M._shadeSilent || !M.state) return;
    const s = M.state, f = M.frame();
    if (!f) return;
    if (!shadeLayerOf(f)) return;
    const lay = M.layer();
    const wasLocked = !!(lay && lay.locked);
    const af = s.activeFrame, al = s.activeLayer;
    M._shadeSilent = true; M._shadeTotal = 0;
    try { if (lay) lay.locked = false; M.autoShade(); }
    catch (e) {}
    finally { if (lay) lay.locked = wasLocked; s.activeFrame = af; s.activeLayer = al; M._shadeSilent = false; M._shadeTotal = 0; }
    M.renderArt();
    if (M.renderLayersList) M.renderLayersList();
  };

  M.afterStroke = function () {
    M.buzz(6);
    if (M.refreshShade) M.refreshShade();
    if (M.renderFramesStrip) M.renderFramesStrip();
    if (M.renderLayersList) M.renderLayersList();
    M.pushRecent(M.color);
    if (M.renderUsedColors) M.renderUsedColors();
    M.autosave();
  };

  // ---------- ألوان ----------
  M.setColor = function (hex) {
    M.color = hex;
    const sw = document.getElementById('fg-swatch');
    if (sw) sw.style.background = hex;
    // جولة 132: الزرار الظاهر في شريط الأدوات بيعرض اللون الحالي
    const dot = document.getElementById('c-dot');
    const dotT = document.getElementById('c-dot-t');
    if (dot) dot.style.background = hex;
    if (dotT) dotT.style.background = hex;
    const hx = document.getElementById('color-hex');
    if (hx) hx.textContent = hex.toUpperCase();
    const ci = document.getElementById('color-input');
    if (ci) ci.value = hex;
    document.querySelectorAll('#palette-grid .swatch').forEach(el =>
      el.classList.toggle('active', el.dataset.c === hex));
    M.updateShades();
  };
  // جولة 83: ظل وضوء بضغطة واحدة من اللون الحالي
  M.updateShades = function () {
    const dark = document.getElementById('shade-dark');
    const light = document.getElementById('shade-light');
    if (!dark || !light) return;
    const d = M.shadeHex(M.color, -32), l = M.shadeHex(M.color, 34);
    dark.style.background = d; dark.dataset.c = d;
    light.style.background = l; light.dataset.c = l;
    dark.title = 'ظل: ' + M.ltr(d.toUpperCase());
    light.title = 'ضوء: ' + M.ltr(l.toUpperCase());
  };
  // جولة 82: نخفي أقسام الألوان الفاضية بدل ما تاخد مساحة فاضية في اللوحة
  M.syncColorSections = function () {
    [['recent-colors', 'recent-sub'], ['used-colors', 'used-sub']].forEach(([boxId, subId]) => {
      const box = document.getElementById(boxId), sub = document.getElementById(subId);
      if (!box || !sub) return;
      const has = box.children.length > 0;
      box.style.display = has ? '' : 'none';
      sub.style.display = has ? '' : 'none';
    });
  };
  // جولة 84: على الموبايل «الأخيرة» صف واحد بس عشان اللوحة تفضل كلها ظاهرة
  M.colorCap = function () { return (window.innerWidth <= 430 ? 6 : 12); };
  M.pushRecent = function (hex) {
    M.recentColors = [hex, ...M.recentColors.filter(c => c !== hex)].slice(0, M.colorCap());
    try { localStorage.setItem('marsama:recent', JSON.stringify(M.recentColors)); } catch (e) {}
    const box = document.getElementById('recent-colors');
    if (!box) return;
    box.innerHTML = '';
    M.recentColors.forEach(c => {
      const b = document.createElement('button');
      b.className = 'swatch'; b.style.background = c; b.dataset.c = c; b.title = c;
      b.onclick = () => M.setColor(c);
      box.appendChild(b);
    });
    if (M.renderQuickColors) M.renderQuickColors();
    M.syncColorSections();
  };
  M.saveCustomPalette = function () {
    try { localStorage.setItem('marsama:custom-palette', JSON.stringify(M.PALETTES['مخصصة'] || [])); } catch (e) {}
  };
  // استرجاع الألوان المحفوظة: لوحة «مخصصة» والألوان الأخيرة
  M.loadSavedColors = function () {
    try {
      const cp = JSON.parse(localStorage.getItem('marsama:custom-palette') || 'null');
      if (Array.isArray(cp) && cp.length) M.PALETTES['مخصصة'] = cp;
      const rc = JSON.parse(localStorage.getItem('marsama:recent') || 'null');
      if (Array.isArray(rc) && rc.length) {
        M.recentColors = rc.slice(0, M.colorCap());
        const box = document.getElementById('recent-colors');
        if (box) {
          box.innerHTML = '';
          M.recentColors.forEach(c => {
            const b = document.createElement('button');
            b.className = 'swatch'; b.style.background = c; b.dataset.c = c; b.title = c;
            b.onclick = () => M.setColor(c);
            box.appendChild(b);
          });
        }
      }
    } catch (e) {}
    M.syncColorSections();
  };
  M.setPalette = function (name) {
    if (!M.PALETTES[name]) return;
    M.paletteName = name; M.palette = M.PALETTES[name].slice();
    if (M.renderPalette) M.renderPalette();
  };

  M.leaveSelect = function () {
    if (M.selFloat) M.commitFloat();
    M.sel = null;
    clearOverlay();
  };

  // ---------- حفظ تلقائي ----------
  // جولة 115: المؤشر ما بيكدبش — «اتحفظ» مابتظهرش غير بعد ما الكتابة تنجح فعلًا،
  // ولو فشلت (الذاكرة مليانة) بيقول «مش قادر أحفظ» ويفضل ظاهر + تنبيه بالحل.
  let autosaveT = null, saveNoteT = null;
  const snEl = () => document.getElementById('save-note');
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const snIcon = n => '<svg class="ic sn-ic" aria-hidden="true"><use href="#i-' + n + '"></use></svg>';
  function paintSave(state, txt) {
    const el = snEl(); if (!el) return;
    el.classList.remove('sn-show', 'sn-ok', 'sn-err');
    // جولة 132: التنبيه اللي فوق الكانفس ليه الأولوية على شارة الحفظ — مايتقاطعوش أبدًا
    const _co = document.getElementById('coach');
    const _coachUp = !!(_co && !_co.classList.contains('hidden'));
    if (state === 'pending') { el.innerHTML = snIcon('save') + 'بيتحفظ…'; if (!_coachUp) el.classList.add('sn-show'); }
    else if (state === 'ok') { el.innerHTML = snIcon('check') + txt; if (!_coachUp) el.classList.add('sn-show', 'sn-ok'); }
    else if (state === 'err') { el.innerHTML = snIcon('warn') + 'مش قادر أحفظ'; el.classList.add('sn-show', 'sn-err'); }
    // جولة 129: المثال الأصلي مفتوح = مفيش شارة حفظ خالص.
    // «اتحفظ 09:52» وهو مجرد مثال من المعرض بتوحي إن المستخدم حفظ شغله للتو، وده مش صحيح.
    else if (state === 'demo' || state === 'clear') { el.innerHTML = ''; }
    clearTimeout(saveNoteT);
    if (state === 'ok') saveNoteT = setTimeout(() => { el.classList.remove('sn-show'); }, 2600);
    // حالة الخطأ بتفضل ظاهرة لحد ما حفظ بعدها ينجح
  }
  function writeAutosave() {
    try {
      localStorage.setItem('marsama:autosave', JSON.stringify(M.serialize()));
      M._saveFailed = false; M._saveWarned = false;
      M.saveAt = new Date();
      if (M.isDemo()) paintSave('demo');
      else paintSave('ok', 'اتحفظ ' + M.ltr(hhmm(M.saveAt)));
      return true;
    } catch (e) {
      M._saveFailed = true;
      paintSave('err');
      if (!M._saveWarned) {
        M._saveWarned = true;
        M.toast('المساحة مليانة — نزّل ملف المشروع عشان متخسرش شغلك', { bottom: true, ms: 5000 });
      }
      return false;
    }
  }
  M.autosave = function () {
    // جولة 129: والمثال الأصلي مفتوح مفيش شارة خالص — لا «بيتحفظ…» ولا «اتحفظ»
    if (M._saveFailed) paintSave('err'); else if (!M.isDemo()) paintSave('pending');
    clearTimeout(autosaveT);
    autosaveT = setTimeout(writeAutosave, 800);
  };
  // كتابة فورية عند إخفاء الصفحة/قفل التاب — الموبايل بيقتل التابات من غير تحذير
  M.autosaveNow = function () { clearTimeout(autosaveT); return writeAutosave(); };
  M.paintSaveState = paintSave;

  // ---------- توست ----------
  let toastT = null;
  M.toast = function (msg, opts) {
    const t = document.getElementById('toast');
    opts = opts || {};
    t.textContent = msg;
    // جولة 129: التوست والتنبيه في نفس الشريط — التنبيه بيسيب مكانه للتوست
    const _co = document.getElementById('coach'); if (_co) _co.classList.add('hidden');
    t.classList.toggle('toast-bottom', !!opts.bottom);
    t.classList.remove('hidden');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.add('hidden'), opts.ms || (opts.bottom ? 5000 : 2200));
    if (opts.bottom) {
      // الشريط تحت بيعدّي اللمس للأزرار اللي تحته، فأي لمسة في الصفحة بتشيله
      if (!t._tapBound) {
        t._tapBound = true;
        document.addEventListener('pointerdown', () => {
          if (!t.classList.contains('toast-bottom') || t.classList.contains('hidden')) return;
          clearTimeout(toastT); t.classList.add('hidden');
        }, true);
      }
    }
  };

  // ---------- تشغيل الحركة ----------
  M.stopPlay = function () {
    M.playing = false;
    clearInterval(M._playTimer);
    M.sfx('stop');
    document.getElementById('anim-play').innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-play"></use></svg>';
    document.getElementById('preview-box').classList.add('hidden');
    M.renderArt();
    if (M.renderTileView) M.renderTileView();
  };
  M.togglePlay = function () {
    if (M.playing) { M.stopPlay(); return; }
    if (M.state.frames.length < 2) { M.toast('أضف فريمًا ثانيًا أولًا'); return; }
    M.playing = true; M._playIdx = 0; M._playDir = 1;
    M.sfx('play');
    document.getElementById('anim-play').innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-pause"></use></svg>';
    document.getElementById('preview-box').classList.remove('hidden');
    const pc = document.getElementById('preview-canvas');
    pc.width = M.state.w; pc.height = M.state.h;
    // جولة 101: المعاينة بمقاس الرسمة الحقيقي وبقد الشاشة (كانت 128×128 ثابتة فبتشدّ الرسمة المستطيلة)
    const pMaxW = Math.min(window.innerWidth - 48, 320), pMaxH = Math.min(window.innerHeight * 0.42, 320);
    const pSc = Math.max(1, Math.min(pMaxW / M.state.w, pMaxH / M.state.h));
    pc.style.width = Math.round(M.state.w * pSc) + 'px';
    pc.style.height = Math.round(M.state.h * pSc) + 'px';
    const step = () => {
      const s = M.state, n = s.frames.length;
      const ctx = pc.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      M.flatten(ctx, M._playIdx, true);
      const held = s.frames[M._playIdx].delay || 1; // مدة عرض الفريم الحالي
      if (M.pingpong) {
        M._playIdx += M._playDir;
        if (M._playIdx >= n) { M._playIdx = n - 2; M._playDir = -1; }
        if (M._playIdx < 0) { M._playIdx = Math.min(1, n - 1); M._playDir = 1; }
      } else {
        M._playIdx = (M._playIdx + 1) % n;
      }
      M._playTimer = setTimeout(step, (1000 / M.fps) * held);
    };
    step();
  };

  // ---------- وضع العرض بملء الشاشة ----------
  M.present = function () {
    const s = M.state;
    if (!s) return;
    if (s.frames.length < 2) { M.toast('أضف فريمًا ثانيًا أولًا'); return; }
    const ov = document.getElementById('present-overlay');
    const cv = document.getElementById('present-canvas');
    const zoom = Math.max(1, Math.floor(Math.min((innerWidth - 40) / s.w, (innerHeight - 80) / s.h)));
    cv.width = s.w; cv.height = s.h;
    cv.style.width = s.w * zoom + 'px'; cv.style.height = s.h * zoom + 'px';
    ov.classList.remove('hidden');
    M._presenting = true;
    if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
    let idx = 0;
    const ctx = cv.getContext('2d');
    const step = () => {
      if (!M._presenting) return;
      ctx.imageSmoothingEnabled = false;
      M.flatten(ctx, idx, true);
      const held = s.frames[idx].delay || 1;
      idx = (idx + 1) % s.frames.length;
      M._presentTimer = setTimeout(step, (1000 / M.fps) * held);
    };
    step();
  };
  M.exitPresent = function () {
    if (!M._presenting) return;
    M._presenting = false;
    clearTimeout(M._presentTimer);
    document.getElementById('present-overlay').classList.add('hidden');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  return M;
})();
