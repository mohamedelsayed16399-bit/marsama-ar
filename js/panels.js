/* مرسمة — اللوحات: طبقات، فريمات، لوحة ألوان */
(function () {
  const M = window.M;
  const $ = id => document.getElementById(id);

  // ---------- لوحة الألوان ----------
  M.renderPalette = function () {
    const g = $('palette-grid');
    g.innerHTML = '';
    M.palette.forEach(c => {
      const b = document.createElement('button');
      b.className = 'swatch' + (c === M.color ? ' active' : '');
      b.style.background = c; b.dataset.c = c; b.title = c;
      b.onclick = () => M.setColor(c);
      g.appendChild(b);
    });
  };

  // إعادة بناء قائمة اللوحات (عند إضافة لوحة جديدة)
  M.rebuildPaletteSelect = function (selectName) {
    const sel = $('palette-select');
    if (!sel) return;
    sel.innerHTML = '';
    Object.keys(M.PALETTES).forEach(name => {
      const o = document.createElement('option');
      o.value = name; o.textContent = name;
      sel.appendChild(o);
    });
    sel.value = selectName || M.paletteName;
  };

  // جولة 82: مؤشر واضح إن لوحة الألوان/الطبقات فيها محتوى تحت (بدل ما يبان مقصوص)
  function initSideHint() {
    const sp = document.getElementById('sidepanel');
    if (!sp) return;
    const upd = () => {
      const canScroll = sp.scrollHeight > sp.clientHeight + 4;
      const atBottom = sp.scrollHeight - sp.scrollTop - sp.clientHeight < 10;
      sp.classList.toggle('scrollable', canScroll);
      sp.classList.toggle('at-bottom', atBottom);
    };
    sp.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    setTimeout(upd, 400); setTimeout(upd, 1500);
    M.updateSideHint = upd;
  }

  function initColors() {
    const sel = $('palette-select');
    M.rebuildPaletteSelect();
    sel.onchange = () => M.setPalette(sel.value);
    $('palette-add').onclick = () => {
      if (!M.PALETTES['مخصصة']) M.PALETTES['مخصصة'] = [];
      if (!M.PALETTES['مخصصة'].includes(M.color)) M.PALETTES['مخصصة'].push(M.color);
      M.setPalette('مخصصة');
      M.rebuildPaletteSelect('مخصصة');
      M.saveCustomPalette();
      M.toast('أُضيف اللون للوحة المخصصة');
    };
    $('palette-ramp').onclick = () => {
      if (!M.PALETTES['مخصصة']) M.PALETTES['مخصصة'] = [];
      const steps = [-40, -20, 0, 20, 40];
      let added = 0;
      steps.forEach(a => {
        const c = M.shadeHex(M.color, a);
        if (!M.PALETTES['مخصصة'].includes(c)) { M.PALETTES['مخصصة'].push(c); added++; }
      });
      M.setPalette('مخصصة');
      M.rebuildPaletteSelect('مخصصة');
      M.saveCustomPalette();
      M.toast(added ? 'أُضيفت ' + added + ' درجات للوحة المخصصة' : 'الدرجات موجودة بالفعل');
    };
    const sh = $('palette-shade');
    if (sh) sh.onclick = () => { if (M.autoShade) M.autoShade(); };
    if (M.loadShadeSettings) M.loadShadeSettings();
    const pm = $('palette-menu');
    if (pm) pm.onclick = () => M.paletteMenuDialog();
    $('color-input').oninput = ev => { M.setColor(ev.target.value); M.pushRecent(ev.target.value); };
    $('fg-swatch').onclick = () => $('color-input').click();
    // جولة 83: ظل / ضوء — ياخد الدرجة بضغطة ويسجّلها في «الأخيرة»
    ['shade-dark', 'shade-light'].forEach(id => {
      const b = $(id);
      if (!b) return;
      b.onclick = () => {
        const c = b.dataset.c;
        if (!c) return;
        M.setColor(c);
        M.pushRecent(c);
        // جولة 86: الظل/الضوء بيتحفظوا في اللوحة المخصصة على طول
        if (!M.PALETTES['مخصصة']) M.PALETTES['مخصصة'] = [];
        const label = (id === 'shade-dark' ? 'ظل ' : 'ضوء ') + M.ltr(c.toUpperCase());
        if (M.PALETTES['مخصصة'].includes(c)) {
          M.toast(label + ' — موجود');
        } else {
          M.PALETTES['مخصصة'].push(c);
          M.saveCustomPalette();
          if (M.paletteName === 'مخصصة') { M.palette = M.PALETTES['مخصصة'].slice(); if (M.renderPalette) M.renderPalette(); }
          M.rebuildPaletteSelect(M.paletteName);
          M.toast(label + ' — اتحفظ في «مخصصة»');
        }
      };
    });
    if (M.updateShades) M.updateShades();
  }

  // جولة 90: نافذة إعدادات الظل + تصدير/استيراد لوحة الألوان (من لوحة الألوان نفسها)
  M.paletteMenuDialog = function () {
    const cfg = M.shadeSettings || { level: 'medium', outer: true, inner: true };
    const levels = M.SHADE_LEVELS || [{ key: 'medium', label: 'متوسط', depth: 2 }];
    const arD = { 1: '١', 2: '٢', 3: '٣' };
    M.openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg> لوحة الألوان والظل</h2>
      <p style="font-size:13px;color:var(--muted);line-height:1.8;margin-bottom:4px">عمق الظل بالبكسل (تحت ويمين بس):</p>
      <div class="seg" id="sh-seg">
        ${levels.map(l => `<button data-k="${l.key}" class="${cfg.level === l.key ? 'on' : ''}">${l.label} · ${arD[l.depth] || l.depth}</button>`).join('')}
      </div>
      <label class="chk"><input type="checkbox" id="sh-outer" ${cfg.outer ? 'checked' : ''}> ظل حواف الشكل</label>
      <label class="chk"><input type="checkbox" id="sh-inner" ${cfg.inner ? 'checked' : ''}> ظل الحدود بين الألوان جوه الشكل</label>
      <div class="export-list" style="margin-top:10px">
        <button class="export-item" id="pm-export"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-export"></use></svg></span><span class="et"><b>تصدير لوحة «مخصصة»</b><span>ملف JSON بألوانك</span></span></button>
        <button class="export-item" id="pm-import"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-new"></use></svg></span><span class="et"><b>استيراد لوحة ألوان</b><span>اختار ملف JSON وضيف ألوانه</span></span></button>
      </div>
      <div class="mbtns"><button class="mbtn primary" id="pm-done">تم</button></div>
      <input type="file" id="pm-file" accept="application/json,.json" class="hidden">`);
    const seg = $('sh-seg');
    seg.querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === btn));
        M.shadeSettings.level = btn.dataset.k;
        M.saveShadeSettings();
      };
    });
    $('sh-outer').onchange = ev => { M.shadeSettings.outer = ev.target.checked; M.saveShadeSettings(); };
    $('sh-inner').onchange = ev => { M.shadeSettings.inner = ev.target.checked; M.saveShadeSettings(); };
    $('pm-export').onclick = () => M.exportCustomPalette();
    $('pm-import').onclick = () => $('pm-file').click();
    $('pm-file').onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { M.importCustomPalette(String(r.result || '')); M.closeModal(); };
      r.readAsText(f);
    };
    $('pm-done').onclick = () => M.closeModal();
  };

  // ألوان مستخدمة في الطبقة الحالية — اضغط لاختيارها
  M.renderUsedColors = function () {
    const box = $('used-colors');
    if (!box) return;
    const s = M.state, ctx = M.layer().canvas.getContext('2d');
    const d = ctx.getImageData(0, 0, s.w, s.h).data;
    const freq = new Map();
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const hex = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
      freq.set(hex, (freq.get(hex) || 0) + 1);
    }
    const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, M.colorCap ? M.colorCap() : 12);
    box.innerHTML = '';
    top.forEach(([c, n]) => {
      const b = document.createElement('button');
      b.className = 'swatch' + (c === M.color.toLowerCase() ? ' active' : '');
      b.style.background = c; b.title = M.ltr(c) + ' (' + n + ' بكسل)';
      b.onclick = () => M.setColor(c);
      box.appendChild(b);
    });
    if (!top.length) box.innerHTML = '<span class="muted">الطبقة فاضية</span>';
    if (M.syncColorSections) M.syncColorSections();
  };
  M.refreshUsedColors = M.renderUsedColors;

  // ---------- قائمة الطبقات ----------
  M.renderLayersList = function () {
    setTimeout(() => M.renderUsedColors && M.renderUsedColors(), 0);
    const list = $('layers-list');
    const f = M.frame();
    list.innerHTML = '';
    // الأعلى في القائمة = آخر طبقة (ترسم فوق)
    for (let i = f.layers.length - 1; i >= 0; i--) {
      const l = f.layers[i];
      const row = document.createElement('div');
      row.className = 'layer-row' + (i === M.state.activeLayer ? ' active' : '');
      const th = document.createElement('canvas');
      th.width = M.state.w; th.height = M.state.h;
      th.getContext('2d').drawImage(l.canvas, 0, 0);
      const name = document.createElement('span');
      name.className = 'lname'; name.textContent = l.name;
      name.title = 'دوس على الاسم عشان تغيّره';
      name.ondblclick = () => renameLayerDialog(l);
      // جولة 80: على الموبايل مفيش دبل كليك — ضغطة واحدة على الاسم بتفتح نافذة التسمية
      name.onclick = ev => {
        ev.stopPropagation();
        if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) renameLayerDialog(l);
      };
      const vis = document.createElement('button');
      vis.className = 'lvis'; vis.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + (l.visible ? 'eye' : 'eye-off') + '"></use></svg>';
      vis.title = 'إظهار/إخفاء';
      vis.onclick = ev => {
        ev.stopPropagation();
        M.pushUndo({ label: l.visible ? 'إخفاء طبقة' : 'إظهار طبقة', type: 'project', data: M.serialize() });
        l.visible = !l.visible; M.renderAll();
      };
      const up = document.createElement('button');
      up.className = 'lup'; up.textContent = '▲'; up.title = 'لأعلى';
      up.onclick = ev => {
        ev.stopPropagation();
        if (i < f.layers.length - 1) {
          M.pushUndo({ label: 'ترتيب طبقة', type: 'project', data: M.serialize() });
          [f.layers[i], f.layers[i + 1]] = [f.layers[i + 1], f.layers[i]];
          M.state.activeLayer = i + 1; M.renderAll();
        }
      };
      const down = document.createElement('button');
      down.className = 'ldown'; down.textContent = '▼'; down.title = 'لأسفل';
      down.onclick = ev => {
        ev.stopPropagation();
        if (i > 0) {
          M.pushUndo({ label: 'ترتيب طبقة', type: 'project', data: M.serialize() });
          [f.layers[i], f.layers[i - 1]] = [f.layers[i - 1], f.layers[i]];
          M.state.activeLayer = i - 1; M.renderAll();
        }
      };
      const lock = document.createElement('button');
      lock.className = 'llock' + (l.locked ? ' on' : '');
      lock.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + (l.locked ? 'lock' : 'unlock') + '"></use></svg>';
      lock.title = l.locked ? 'افتح الطبقة للرسم' : 'اقفل الطبقة (منع الرسم عليها بالغلط)';
      lock.onclick = ev => {
        ev.stopPropagation();
        M.pushUndo({ label: l.locked ? 'فتح طبقة' : 'قفل طبقة', type: 'project', data: M.serialize() });
        l.locked = !l.locked;
        M.renderAll();
        M.toast(l.locked ? 'الطبقة «' + l.name + '» اتقفلت — مفيش رسم عليها' : 'الطبقة «' + l.name + '» اتفتحت للرسم');
      };
      row.append(th, name, up, down, lock, vis);
      row.classList.toggle('locked', !!l.locked);
      row.dataset.li = i;
      // جولة 81: سحب الطبقة لإعادة ترتيبها — من الصورة المصغّرة (ضغطة مطوّلة)
      // touch-action: none على المصغّرة عشان سحب الطبقة مايتلخبطش مع تمرير اللوحة
      th.style.touchAction = 'none';
      th.title = 'اضغط مطوّل واسحب الطبقة لتغيير ترتيبها';
      th.addEventListener('pointerdown', ev => {
        if (ev.button > 0) return;
        const startY = ev.clientY, startX = ev.clientX;
        let dragging = false, moved = false, done = false;
        const timer = setTimeout(() => {
          if (moved || done) return;
          dragging = true;
          row.classList.add('dragging');
          if (M.buzz) M.buzz(14);
          M.pushUndo({ label: 'ترتيب الطبقات', type: 'project', data: M.serialize() });
        }, 380);
        const blockScroll = e2 => { if (dragging) e2.preventDefault(); };
        const move = e2 => {
          if (!dragging) {
            if (Math.abs(e2.clientY - startY) > 8 || Math.abs(e2.clientX - startX) > 8) { moved = true; clearTimeout(timer); cleanup(); }
            return;
          }
          const el = document.elementFromPoint(e2.clientX, e2.clientY);
          const target = el && el.closest ? el.closest('.layer-row') : null;
          if (target && target !== row && target.parentNode === list) {
            const r = target.getBoundingClientRect();
            const after = e2.clientY > r.top + r.height / 2;
            list.insertBefore(row, after ? target.nextSibling : target);
          }
        };
        const up2 = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (dragging) {
            dragging = false;
            row.classList.remove('dragging');
            const dom = [...list.children].map(el => +el.dataset.li);
            const layers = f.layers;
            f.layers = dom.slice().reverse().map(k => layers[k]);
            M.state.activeLayer = Math.max(0, f.layers.indexOf(l));
            M.renderAll();
            M.autosave();
            M.toast('اتغيّر ترتيب الطبقات');
          }
          cleanup();
        };
        const cleanup = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('touchmove', blockScroll);
          window.removeEventListener('pointerup', up2);
          window.removeEventListener('pointercancel', up2);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('touchmove', blockScroll, { passive: false });
        window.addEventListener('pointerup', up2);
        window.addEventListener('pointercancel', up2);
      });
      row.onclick = () => {
        M.state.activeLayer = i;
        $('layer-opacity').value = l.opacity;
        $('opacity-label').textContent = M.ltr(l.opacity + '%');
        M.renderLayersList();
      };
      list.appendChild(row);
    }
    $('layer-opacity').value = M.layer().opacity;
    $('opacity-label').textContent = M.ltr(M.layer().opacity + '%');
  };

  function initLayers() {
    $('layer-add').onclick = () => {
      M.pushUndo({ label: 'إضافة طبقة', type: 'project', data: M.serialize() });
      const f = M.frame();
      f.layers.push(M.makeLayer('طبقة ' + (f.layers.length + 1), M.state.w, M.state.h));
      M.state.activeLayer = f.layers.length - 1;
      M.renderAll();
    };
    $('layer-dup').onclick = () => {
      M.pushUndo({ label: 'تكرار طبقة', type: 'project', data: M.serialize() });
      const f = M.frame(), src = M.layer();
      const nl = M.makeLayer(src.name + ' نسخة', M.state.w, M.state.h);
      nl.visible = src.visible; nl.opacity = src.opacity;
      nl.canvas.getContext('2d').drawImage(src.canvas, 0, 0);
      f.layers.splice(M.state.activeLayer + 1, 0, nl);
      M.state.activeLayer++;
      M.renderAll();
    };
    $('layer-merge').onclick = () => {
      const f = M.frame();
      if (M.state.activeLayer <= 0) { M.toast('لا توجد طبقة تحتها'); return; }
      M.pushUndo({ label: 'دمج طبقات', type: 'project', data: M.serialize() });
      const top = M.layer(), below = f.layers[M.state.activeLayer - 1];
      const bctx = below.canvas.getContext('2d');
      bctx.save(); bctx.globalAlpha = top.opacity / 100;
      bctx.drawImage(top.canvas, 0, 0); bctx.restore();
      f.layers.splice(M.state.activeLayer, 1);
      M.state.activeLayer--;
      M.renderAll();
      M.toast('تم الدمج');
    };
    $('layer-del').onclick = () => {
      const f = M.frame();
      if (f.layers.length <= 1) { M.toast('لا يمكن حذف آخر طبقة'); return; }
      M.pushUndo({ label: 'حذف طبقة', type: 'project', data: M.serialize() });
      f.layers.splice(M.state.activeLayer, 1);
      M.state.activeLayer = Math.min(M.state.activeLayer, f.layers.length - 1);
      M.renderAll();
    };
    const moveLayer = dir => {
      const f = M.frame(), i = M.state.activeLayer, j = i + dir;
      if (j < 0 || j >= f.layers.length) { M.toast(dir > 0 ? 'دي أعلى طبقة' : 'دي أوطى طبقة'); return; }
      M.pushUndo({ label: 'ترتيب طبقة', type: 'project', data: M.serialize() });
      const t = f.layers[i]; f.layers[i] = f.layers[j]; f.layers[j] = t;
      M.state.activeLayer = j;
      M.renderAll();
      M.toast(dir > 0 ? 'اتطلّعت الطبقة' : 'اتنزّلت الطبقة');
    };
    $('layer-up').onclick = () => moveLayer(1);
    $('layer-down').onclick = () => moveLayer(-1);
    let opacityBefore = null;
    $('layer-opacity').onpointerdown = () => { opacityBefore = M.serialize(); };
    $('layer-opacity').oninput = ev => {
      M.layer().opacity = +ev.target.value;
      $('opacity-label').textContent = M.ltr(ev.target.value + '%');
      M.renderArt();
    };
    $('layer-opacity').onchange = () => {
      if (opacityBefore) { M.pushUndo({ label: 'شفافية طبقة', type: 'project', data: opacityBefore }); opacityBefore = null; }
      M.autosave();
    };
  }

  // ---------- شريط الفريمات ----------
  M.setBrush = function (v) {
    M.brush = Math.max(1, Math.min(6, v));
    const ob = $('opt-brush');
    if (ob) ob.value = M.brush;
    const bl = $('brush-label');
    if (bl) bl.textContent = M.brush;
    document.querySelectorAll('#brush-quick .bq').forEach(b =>
      b.classList.toggle('active', +b.dataset.brush === M.brush));
  };
  // مدة الحركة الكلية بالثواني
  M.updateAnimDur = function () {
    const el = $('anim-dur');
    if (el && M.state) {
      const total = M.state.frames.reduce((a, f) => a + (f.delay || 1), 0);
      el.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-timer"></use></svg> <span class="dur-w">إجمالي </span>' + M.ltr((total / M.fps).toFixed(1)) + ' ث';
    }
    const fd = $('fd-val');
    if (fd && M.state) fd.textContent = M.ltr((M.frame().delay || 1) + '×');
  };
  M.renderFramesStrip = function () {
    const strip = $('frames-strip');
    const s = M.state;
    M.updateFramesCount();
    M.updateAnimDur();
    strip.innerHTML = '';
    s.frames.forEach((f, i) => {
      const t = document.createElement('div');
      t.className = 'frame-thumb' + (i === s.activeFrame ? ' active' : '');
      const c = document.createElement('canvas');
      c.width = s.w; c.height = s.h;
      const ctx = c.getContext('2d');
      f.layers.forEach(l => {
        if (!l.visible) return;
        ctx.save(); ctx.globalAlpha = l.opacity / 100;
        ctx.drawImage(l.canvas, 0, 0); ctx.restore();
      });
      const num = document.createElement('span');
      num.className = 'fnum'; num.textContent = i + 1;
      t.append(c, num);
      if (f.name) {
        const nm = document.createElement('span');
        nm.className = 'fname'; nm.textContent = f.name;
        t.appendChild(nm);
      }
      t.title = (f.name ? f.name + ' — ' : '') + 'دبل كليك لتسمية الفريم · ضغطة مطوّلة تسحب الفريم لمكانه';
      t.ondblclick = () => renameFrameDialog(i);
      t.dataset.fi = i;
      // جولة 80: إعادة ترتيب الفريمات بالسحب — ضغطة مطوّلة (٣٨٠ms) وبعدها تسحب
      t.addEventListener('pointerdown', ev => {
        if (ev.button > 0) return;
        const startX = ev.clientX, startY = ev.clientY;
        let dragging = false, moved = false, done = false;
        const timer = setTimeout(() => {
          if (moved || done) return;
          dragging = true;
          t.classList.add('dragging');
          if (M.buzz) M.buzz(14);
          M.pushUndo({ label: 'ترتيب الفريمات', type: 'project', data: M.serialize() });
        }, 380);
        const blockScroll = e2 => { if (dragging) e2.preventDefault(); };
        const move = e2 => {
          if (!dragging) {
            if (Math.abs(e2.clientX - startX) > 8 || Math.abs(e2.clientY - startY) > 8) { moved = true; clearTimeout(timer); cleanup(); }
            return;
          }
          const el = document.elementFromPoint(e2.clientX, e2.clientY);
          const target = el && el.closest ? el.closest('.frame-thumb') : null;
          if (target && target !== t && target.parentNode === strip) {
            const r = target.getBoundingClientRect();
            const after = e2.clientX > r.left + r.width / 2;
            strip.insertBefore(t, after ? target.nextSibling : target);
          }
        };
        const up = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (dragging) {
            dragging = false;
            t.classList.remove('dragging');
            const order = [...strip.children].map(el => +el.dataset.fi);
            const frames = M.state.frames;
            M.state.frames = order.map(k => frames[k]);
            M.state.activeFrame = Math.max(0, order.indexOf(i));
            M.__suppressFrameClick = true;
            setTimeout(() => { M.__suppressFrameClick = false; }, 400);
            M.renderAll();
            M.autosave();
            M.toast('اتغيّر ترتيب الفريم');
          }
          cleanup();
        };
        const cleanup = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('touchmove', blockScroll);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('touchmove', blockScroll, { passive: false });
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      });
      if ((f.delay || 1) > 1) {
        const bd = document.createElement('span');
        bd.className = 'fnum'; bd.style.right = 'auto'; bd.style.left = '2px';
        bd.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-timer"></use></svg>' + f.delay;
        bd.title = 'مدة الفريم: ' + M.ltr(f.delay + '×');
        t.appendChild(bd);
      }
      t.onclick = () => {
        if (M.__suppressFrameClick) return;
        M.state.activeFrame = i; M.state.activeLayer = Math.min(s.activeLayer, f.layers.length - 1); M.renderAll();
      };
      strip.appendChild(t);
    });
  };

  function renameLayerDialog(l) { // جولة 80: نافذة تسمية الطبقة (بدل prompt)
    M.openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-pencil"></use></svg> اسم الطبقة</h2>
      <div class="mrow"><input id="ly-name" type="text" maxlength="24" placeholder="مثال: الخلفية، الشخصية، الظل..." style="width:100%;box-sizing:border-box;background:var(--bg3);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:8px;font-family:inherit;font-size:14px"></div>
      <div style="font-size:12px;color:var(--muted);line-height:1.8">الاسم بيظهر في قائمة الطبقات، وبيتحفظ مع المشروع (حد أقصى ٢٤ حرف).</div>
      <div class="mbtns">
        <button class="mbtn" id="ly-cancel">إلغاء</button>
        <button class="mbtn primary" id="ly-save">حفظ</button>
      </div>`);
    const inp = document.getElementById('ly-name');
    inp.value = l.name || '';
    inp.focus(); inp.select();
    const save = () => {
      const v = inp.value.trim().slice(0, 24);
      if (v && v !== l.name) {
        M.pushUndo({ label: 'تسمية طبقة', type: 'project', data: M.serialize() });
        l.name = v;
        M.renderLayersList();
        M.autosave();
      }
      M.closeModal();
      M.toast(v ? `الطبقة اسمها الآن «${v}»` : 'الاسم زي ما هو');
    };
    document.getElementById('ly-save').onclick = save;
    document.getElementById('ly-cancel').onclick = () => M.closeModal();
    inp.onkeydown = e => { if (e.key === 'Enter') save(); };
  }

  function renameFrameDialog(i) { // تسمية الفريم بدبل كليك على الصورة المصغّرة
    const f = M.state.frames[i];
    M.openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-pencil"></use></svg> تسمية الفريم ${i + 1}</h2>
      <div class="mrow"><input id="fr-name" type="text" maxlength="24" placeholder="مثال: وقوف، جري ١، قفزة..." style="width:100%;box-sizing:border-box;background:var(--bg3);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:8px;font-family:inherit;font-size:14px"></div>
      <div style="font-size:12px;color:var(--muted);line-height:1.8">الاسم بيظهر على الفريم في الشريط تحت، وبيتحفظ مع المشروع (حد أقصى ٢٤ حرف).</div>
      <div class="mbtns">
        <button class="mbtn" id="fr-clear">مسح الاسم</button>
        <button class="mbtn" id="fr-cancel">إلغاء</button>
        <button class="mbtn primary" id="fr-save">حفظ</button>
      </div>`);
    const inp = document.getElementById('fr-name');
    inp.value = f.name || '';
    inp.focus(); inp.select();
    const save = () => {
      f.name = inp.value.trim().slice(0, 24);
      M.renderFramesStrip();
      M.autosave();
      M.closeModal();
      M.toast(f.name ? `الفريم ${i + 1} اسمه الآن «${f.name}»` : `اتمسح اسم الفريم ${i + 1}`);
    };
    document.getElementById('fr-save').onclick = save;
    inp.onkeydown = e => { if (e.key === 'Enter') save(); };
    document.getElementById('fr-clear').onclick = () => { inp.value = ''; save(); };
    document.getElementById('fr-cancel').onclick = () => M.closeModal();
  }

  function syncLayerCount(dirFrame) { // كل الفريمات لها نفس عدد الطبقات عند الإضافة؟ لا: نسمح بالاختلاف لكن نبقي المؤشر سليمًا
    M.state.activeLayer = Math.min(M.state.activeLayer, dirFrame.layers.length - 1);
  }

  function initFrames() {
    $('frame-add').onclick = () => {
      M.pushUndo({ label: 'إضافة فريم', type: 'project', data: M.serialize() });
      const s = M.state;
      const layers = M.frame().layers.map((l, i) => M.makeLayer(l.name, s.w, s.h));
      s.frames.splice(s.activeFrame + 1, 0, { layers });
      s.activeFrame++;
      M.renderAll();
      // جولة 134: أول مرة يضيف فريم — نلمّح له إن «نسخ» بتكمّل من نفس الرسمة بدل فريم فاضي
      try {
        if (!localStorage.getItem('marsama:hintCopyFrame')) {
          localStorage.setItem('marsama:hintCopyFrame', '1');
          if (M.coachMsg) M.coachMsg('عايز تكمل من الرسمة؟ استخدم نسخ', 8000);
        }
      } catch (e) {}
    };
    // جولة 81: نسخ فريم ولصقه في أي مكان (حتى بعد تغيير الفريم أو المشروع)
    $('frame-copy').onclick = () => {
      const s = M.state, src = M.frame();
      M.frameClip = {
        delay: src.delay || 1,
        layers: src.layers.map(l => {
          const c = document.createElement('canvas');
          c.width = s.w; c.height = s.h;
          c.getContext('2d').drawImage(l.canvas, 0, 0);
          return { name: l.name, visible: l.visible, opacity: l.opacity, locked: !!l.locked, canvas: c };
        }),
      };
      M.toast('اتنسخ الفريم (' + M.ltr(String(M.frameClip.layers.length)) + ' طبقة) — اضغط لصق في المكان اللي تحبه');
    };
    $('frame-paste').onclick = () => {
      if (!M.frameClip) { M.toast('مفيش فريم منسوخ — اضغط «نسخ» الأول'); return; }
      const s = M.state;
      M.pushUndo({ label: 'لصق فريم', type: 'project', data: M.serialize() });
      const layers = M.frameClip.layers.map(l => {
        const nl = M.makeLayer(l.name, s.w, s.h);
        nl.visible = l.visible; nl.opacity = l.opacity; nl.locked = !!l.locked;
        nl.canvas.getContext('2d').drawImage(l.canvas, 0, 0);
        return nl;
      });
      s.frames.splice(s.activeFrame + 1, 0, { layers, delay: M.frameClip.delay });
      s.activeFrame++;
      M.renderAll();
      M.autosave();
      M.toast('اتلصق الفريم بعد الحالي');
    };
    $('frame-dup').onclick = () => {
      M.pushUndo({ label: 'تكرار فريم', type: 'project', data: M.serialize() });
      const s = M.state, src = M.frame();
      const layers = src.layers.map(l => {
        const nl = M.makeLayer(l.name, s.w, s.h);
        nl.visible = l.visible; nl.opacity = l.opacity;
        nl.canvas.getContext('2d').drawImage(l.canvas, 0, 0);
        return nl;
      });
      s.frames.splice(s.activeFrame + 1, 0, { layers, delay: src.delay || 1 });
      s.activeFrame++;
      M.renderAll();
    };
    $('frame-dupn').onclick = () => {
      M.openModal(`
        <h2>⧉ⁿ تكرار الفريم عدة مرات</h2>
        <p style="font-size:13px;color:var(--muted);margin-bottom:8px">انسخ الفريم الحالي نسخ متتالية — مفيدة لتثبيت وضعية في الأنيميشن (hold) بدل ما تكرر بإيدك</p>
        <div class="mrow"><label>عدد النسخ (1–24)</label>
          <input type="number" id="dupn-count" min="1" max="24" value="4" style="background:var(--bg3);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:6px;width:90px"></div>
        <div class="mbtns"><button class="mbtn" id="dupn-go">كرّر</button><button class="mbtn" id="dupn-cancel">إلغاء</button></div>`);
      $('dupn-cancel').onclick = M.closeModal;
      $('dupn-count').focus(); $('dupn-count').select();
      $('dupn-go').onclick = () => {
        const s = M.state;
        const n = Math.max(1, Math.min(24, Math.round(+$('dupn-count').value) || 1));
        M.pushUndo({ label: 'تكرار فريم ×' + n, type: 'project', data: M.serialize() });
        const src = M.frame(), copies = [];
        for (let k = 0; k < n; k++) {
          copies.push({
            name: src.name, delay: src.delay || 1,
            layers: src.layers.map(l => {
              const nl = M.makeLayer(l.name, s.w, s.h);
              nl.visible = l.visible; nl.opacity = l.opacity;
              nl.canvas.getContext('2d').drawImage(l.canvas, 0, 0);
              return nl;
            })
          });
        }
        s.frames.splice(s.activeFrame + 1, 0, ...copies);
        s.activeFrame += n;
        M.renderAll();
        M.closeModal();
        M.toast('اتكرر الفريم ' + M.ltr('×' + n) + ' — Ctrl+Z للتراجع');
      };
    };
    $('frame-del').onclick = () => {
      const s = M.state;
      if (s.frames.length <= 1) { M.toast('لا يمكن حذف آخر فريم'); return; }
      M.pushUndo({ label: 'حذف فريم', type: 'project', data: M.serialize() });
      s.frames.splice(s.activeFrame, 1);
      s.activeFrame = Math.min(s.activeFrame, s.frames.length - 1);
      M.renderAll();
    };
    $('frame-rev').onclick = () => {
      const s = M.state;
      if (s.frames.length < 2) { M.toast('محتاج فريمين على الأقل'); return; }
      M.pushUndo({ label: 'عكس الفريمات', type: 'project', data: M.serialize() });
      s.frames.reverse();
      s.activeFrame = s.frames.length - 1 - s.activeFrame;
      M.renderAll();
      M.toast('اتعكس ترتيب الفريمات');
    };
    $('frame-boom').onclick = () => {
      const s = M.state;
      if (s.frames.length < 2) { M.toast('محتاج فريمين على الأقل'); return; }
      M.pushUndo({ label: 'بوميرانج', type: 'project', data: M.serialize() });
      const clones = [];
      for (let i = s.frames.length - 2; i >= 1; i--) {
        const src = s.frames[i];
        const layers = src.layers.map(l => {
          const nl = M.makeLayer(l.name, s.w, s.h);
          nl.visible = l.visible; nl.opacity = l.opacity;
          nl.canvas.getContext('2d').drawImage(l.canvas, 0, 0);
          return nl;
        });
        clones.push({ layers, delay: src.delay || 1 });
      }
      s.frames.push(...clones);
      M.renderAll();
      M.toast('اتعمل بوميرانج: الحركة هتلف رايح جاي');
    };
    // جولة 109: خمس أزرار فريمات ثابتة + «المزيد» بيفتح نفس الأيقونات في شبكة
    const fmore = $('frames-more');
    if (fmore) fmore.onclick = () => {
      const items = [...document.querySelectorAll('#frames-bar .fh-extra button')];
      const html = '<h2>فريمات إضافية</h2><div class="fs-grid">' + items.map(b => {
        const use = b.querySelector('use');
        const href = use ? use.getAttribute('href') : '';
        const t2 = (b.getAttribute('title') || '').replace(/"/g, '&quot;');
        return '<button class="fs-item" data-for="' + b.id + '" title="' + t2 + '"><svg class="ic" aria-hidden="true"><use href="' + href + '"></use></svg></button>';
      }).join('') + '</div>';
      M.openModal(html);
      document.querySelectorAll('#modal .fs-item').forEach(el => {
        el.onclick = () => { const src = document.getElementById(el.dataset.for); M.closeModal(); if (src) src.click(); };
      });
    };
    // جولة 110: زرار طي لوحة الفريمات — يفضى مساحة للرسم ويحفظ الحالة
    const FC_KEY = 'marsama:frames-collapsed';
    M.updateFramesCount = function () {
      const el = $('frames-count');
      if (el && M.state) el.textContent = M.ltr(M.state.frames.length + ' فريم');
    };
    M.setFramesCollapsed = function (on, silent) {
      const bar = $('frames-bar');
      if (!bar) return;
      bar.classList.toggle('collapsed', !!on);
      const btn = $('frames-collapse');
      if (btn) btn.setAttribute('aria-expanded', on ? 'false' : 'true');
      try { localStorage.setItem(FC_KEY, on ? '1' : '0'); } catch (e) {}
      M.updateFramesCount();
      document.body.classList.toggle('frames-collapsed', !!on);
      if (!silent) { M.fitZoom(); if (M.renderAll) M.renderAll(); }
      if (M.renderQuickColors) M.renderQuickColors();
      requestAnimationFrame(() => { if (M.syncQuickColorsRoom) M.syncQuickColorsRoom(); });
      setTimeout(() => { if (M.syncQuickColorsRoom) M.syncQuickColorsRoom(); }, 220);
    };
    // اللمسة الطويلة بتفتح الدرج وهو بيغطي الشريط، فرفع الصباع كان بيدوس على تبويب تحته
    // (الطبقات) — بنبلع أول كليك بعد الفتح
    let qcSwallowUntil = 0;
    document.addEventListener('click', ev => {
      if (Date.now() < qcSwallowUntil) { ev.stopPropagation(); ev.preventDefault(); qcSwallowUntil = 0; }
    }, true);
    // جولة 147: صف البالِت تحت الكانفس — نفس مصدر ألوان الدرج (الحالي + الأخيرة + اللوحة)،
    // مساحة محجوزة في التخطيط، سكرول أفقي لو أكتر من ١٢، واللمسة الطويلة تفتح المنتقي الكامل
    M.renderQuickColors = function () {
      const box = $('quick-colors');
      if (!box) return;
      const seen = Object.create(null), list = [];
      const add = c => {
        if (!c) return;
        const k = String(c).toLowerCase();
        if (seen[k]) return;
        seen[k] = 1; list.push(c);
      };
      add(M.color);
      (M.recentColors || []).forEach(add);
      (M.palette || []).forEach(add);
      const cur = String(M.color || '').toLowerCase();
      box.innerHTML = '';
      list.slice(0, 12).forEach(c => {
        const b = document.createElement('button');
        b.className = 'qc-sw' + (String(c).toLowerCase() === cur ? ' on' : '');
        b.style.background = c;
        b.dataset.c = c;
        b.title = c;
        b.setAttribute('aria-label', 'اللون ' + c);
        let hold = null, fired = false;
        const cancel = () => { if (hold) { clearTimeout(hold); hold = null; } b.classList.remove('hold'); };
        b.addEventListener('pointerdown', () => {
          fired = false;
          b.classList.add('hold');
          hold = setTimeout(() => {
            hold = null; fired = true;
            b.classList.remove('hold');
            M.setColor(c); M.pushRecent(c);
            qcSwallowUntil = Date.now() + 700;
            if (M.openColorDrawer) M.openColorDrawer();
          }, 480);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, cancel));
        b.addEventListener('pointermove', cancel);
        b.onclick = () => { if (fired) { fired = false; return; } M.setColor(c); M.pushRecent(c); };
        box.appendChild(b);
      });
      box.hidden = list.length === 0;
    };
    // اللمسة الطويلة = المنتقي الكامل (الدرج على تبويب الألوان)
    M.openColorDrawer = function () {
      window.__qcHold = Date.now();
      document.body.classList.remove('hide-side');
      const tab = document.querySelector('#side-tabs [data-tab="colors"]');
      if (tab) tab.click();
      if (M.buzz) M.buzz(10);
      if (M.updateSideHint) { setTimeout(() => M.updateSideHint(), 80); setTimeout(() => M.updateSideHint(), 350); }
    };
    M.syncQuickColorsRoom = function () {
      const wrap = $('canvas-wrap'), holder = $('canvas-holder');
      if (!wrap || !holder) return;
      const wr = wrap.getBoundingClientRect(), hr = holder.getBoundingClientRect();
      const room = wr.bottom - hr.bottom;
      const on = document.body.classList.contains('frames-collapsed') && room >= 64;
      document.body.classList.toggle('fc-room', on);
    };
    const fcol = $('frames-collapse');
    if (fcol) fcol.onclick = () => M.setFramesCollapsed(!$('frames-bar').classList.contains('collapsed'));
    // جولة 136: على الموبايل لوحة الفريمات بتبدأ مطوية — الكانفس ياخد المساحة.
    // أي اختيار صريح من المستخدم بيتحفظ وبيغلب الافتراضي ده.
    let fcsaved = null;
    try { fcsaved = localStorage.getItem(FC_KEY); } catch (e) {}
    const startCollapsed = fcsaved === null ? window.innerWidth <= 430 : fcsaved === '1';
    M.setFramesCollapsed(startCollapsed, true);
    $('frame-right').onclick = () => moveFrame(1);
    $('frame-left').onclick = () => moveFrame(-1);
    function moveFrame(dir) {
      const s = M.state, i = s.activeFrame, j = i + dir;
      if (j < 0 || j >= s.frames.length) return;
      M.pushUndo({ label: 'بوميرانج', type: 'project', data: M.serialize() });
      [s.frames[i], s.frames[j]] = [s.frames[j], s.frames[i]];
      s.activeFrame = j;
      M.renderAll();
    }
    const setDelay = d => {
      const f = M.frame();
      f.delay = Math.max(1, Math.min(8, (f.delay || 1) + d));
      M.renderFramesStrip();
      M.autosave();
    };
    $('fd-dec').onclick = () => setDelay(-1);
    $('fd-inc').onclick = () => setDelay(1);
    $('fd-all').onclick = () => {
      const s = M.state;
      if (s.frames.length < 2) { M.toast('مفيش غير فريم واحد'); return; }
      M.pushUndo({ label: 'مدة موحدة لكل الفريمات', type: 'project', data: M.serialize() });
      const d = M.frame().delay || 1;
      s.frames.forEach(f => f.delay = d);
      M.renderFramesStrip(); M.autosave();
      M.toast('كل الفريمات بقت بمدة ' + M.ltr(d + '×') + ' — Ctrl+Z للتراجع');
    };
    $('anim-play').onclick = () => M.togglePlay();
    $('anim-present').onclick = () => M.present();
    $('present-overlay').onclick = () => M.exitPresent();
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && M._presenting) M.exitPresent();
    });
    $('anim-fps').oninput = ev => {
      M.fps = +ev.target.value;
      $('fps-label').textContent = M.fps;
      M.updateAnimDur();
      if (M.playing) { M.stopPlay(); M.togglePlay(); }
    };
    const onionBtn = $('frame-onion');
    const syncOnion = () => {
      const on = !!M.onion;
      if (onionBtn) { onionBtn.classList.toggle('on', on); onionBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    };
    if (onionBtn) onionBtn.onclick = () => {
      M.onion = !M.onion; syncOnion(); M.renderArt();
      if (M.toast) M.toast(M.onion ? 'شفافية الفريم السابق: شغّالة' : 'شفافية الفريم السابق: مقفولة');
    };
    syncOnion();
    $('anim-onion-next').onchange = ev => { M.onionNext = ev.target.checked; M.renderArt(); };
    $('anim-pingpong').onchange = ev => { M.pingpong = ev.target.checked; };
  }

  // ---------- التكبير ----------
  function initZoom() {
    $('zoom-in').onclick = () => { M.zoom = Math.min(64, M.zoom + 2); M.applyZoom(); };
    $('zoom-out').onclick = () => { M.zoom = Math.max(2, M.zoom - 2); M.applyZoom(); };
    $('zoom-fit').onclick = () => M.fitZoom();
    // قياس فعلي: لو صف الحركة أوسع من الشاشة نختصر تدريجيًا لحد ما يدخل
    // جولة 105: صف الحركة بقى ٣ سطور مرتبة (تشغيل/سرعة، مدة الفريم، المفاتيح التلاتة)
    // فمفيش داعي نختصر اللابل أو نخفي أي مفتاح — بس بنشيل كلاسات الاختصار القديمة
    M.fitAnimControls = function () {
      const ac = $('anim-controls');
      if (!ac) return;
      ac.classList.remove('ac-l1', 'ac-l2', 'ac-l3');
    };
    M.fitAnimControls();
    let acT = null;
    window.addEventListener('resize', () => { clearTimeout(acT); acT = setTimeout(M.fitAnimControls, 150); });
    const ot = $('opts-toggle');
    if (ot) ot.onclick = () => { document.body.classList.toggle('opts-open'); if (M.buzz) M.buzz(6); if (M.sfx) M.sfx('tool'); };
    window.addEventListener('resize', () => { if (M.state) M.fitZoom(); });
    $('opt-grid').onchange = ev => { M.showGrid = ev.target.checked; M.renderGrid(); };
    $('opt-gridstep').onchange = ev => { M.gridStep = +ev.target.value || 1; M.renderGrid(); };
    $('opt-perfect').onchange = ev => { M.perfect = ev.target.checked; };
    $('opt-fillshape').onchange = ev => { M.fillShape = ev.target.checked; M.toast(M.fillShape ? 'المستطيل والبيضاوي هترسم ممتلئة' : 'المستطيل والبيضاوي هترسم محيط بس'); };
    $('opt-mirror').onchange = ev => { M.mirror = ev.target.value; M.renderGrid(); };
    $('opt-tile').onchange = ev => { M.tile = ev.target.checked; if (M.tile) M.toast('وضع البلاطة: الرسم يلف حوالين الحواف'); };
    $('opt-tileview').onchange = ev => { M.tileView = ev.target.checked; M.renderTileView(); };
    $('opt-brush').oninput = ev => M.setBrush(+ev.target.value);
    document.querySelectorAll('#brush-quick .bq').forEach(b => {
      b.onclick = () => { M.setBrush(+b.dataset.brush); M.buzz(8); if (M.sfx) M.sfx('tool'); };
    });
    $('opt-tol').oninput = ev => { M.fillTolerance = +ev.target.value; $('tol-label').textContent = ev.target.value; };
    $('opt-haptic').onchange = ev => { M.haptics = ev.target.checked; if (M.haptics) M.buzz(16); };
    // صوت: بيتحفظ على الجهاز، والافتراضي شغال
    try { if (localStorage.getItem('marsama:sound') === '0') M.sound = false; } catch (e) {}
    M.paintSound = () => {
      const b = $('btn-sound'), c = $('opt-sound');
      if (b) { b.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + (M.sound ? 'sound' : 'mute') + '"></use></svg><span class="tl">الصوت</span>'; b.classList.toggle('off', !M.sound); }
      if (c) c.checked = !!M.sound;
    };
    const setSound = (on) => {
      M.sound = on;
      try { localStorage.setItem('marsama:sound', on ? '1' : '0'); } catch (e) {}
      if (on) { M.audio(); M.sfx('save'); }
      M.paintSound();
    };
    const sndBtn = $('btn-sound');
    if (sndBtn) sndBtn.onclick = () => setSound(!M.sound);
    const sndChk = $('opt-sound');
    if (sndChk) sndChk.onchange = ev => setSound(ev.target.checked);
    M.paintSound();
  }

  // ---------- الأدوات ----------
  function initTools() {
    document.querySelectorAll('#toolbar .tool[data-tool]').forEach(btn => {
      btn.onclick = () => M.selectTool(btn.dataset.tool);
    });
    $('btn-undo').onclick = () => M.undo();
    const ut = $('btn-undo-t'); if (ut) ut.onclick = () => M.undo();
    const fb = (id, fn) => { const b = $(id); if (b) b.onclick = ev => { ev.preventDefault(); fn(); }; };
    fb('fb-stamp', () => M.stampFloat());
    fb('fb-flipx', () => M.flipFloat('x'));
    fb('fb-flipy', () => M.flipFloat('y'));
    fb('fb-rot', () => M.flipFloat('rot'));
    fb('fb-commit', () => M.commitFloat());
    fb('fb-cancel', () => { M.cancelFloat(); M.sel = null; });

    $('btn-redo').onclick = () => M.redo();
    const rt = $('btn-redo-t'); if (rt) rt.onclick = () => M.redo();
    const tm = $('tools-more');
    if (tm) tm.onclick = () => openToolsSheet();
  }
  // جولة 106: على الموبايل شريط الأدوات بيتزحلق أفقيًا وأغلب الأدوات كانت بره الشاشة،
  // فبقى فيه زر «أدوات» بيفتح كل الأدوات مرة واحدة في شبكة
  function openToolsSheet() {
    const tools = [...document.querySelectorAll('#toolbar .tool[data-tool]')];
    const html = '<h2>كل الأدوات</h2><div class="ts-grid">' + tools.map(b => {
      const use = b.querySelector('use');
      const href = use ? use.getAttribute('href') : '';
      const sp = b.querySelector('span');
      const label = sp ? sp.textContent : b.dataset.tool;
      const title = (b.getAttribute('title') || '').replace(/"/g, '&quot;');
      return '<button class="ts-item' + (b.classList.contains('active') ? ' active' : '') + '" data-tool="' + b.dataset.tool + '" title="' + title + '">'
        + '<svg class="ic" aria-hidden="true"><use href="' + href + '"></use></svg><span>' + label + '</span></button>';
    }).join('') + '</div>';
    M.openModal(html);
    document.querySelectorAll('#modal .ts-item').forEach(b => {
      b.onclick = () => { M.selectTool(b.dataset.tool); M.closeModal(); };
    });
  }

  M.selectTool = function (t) {
    if (t !== 'select' && M.tool === 'select') M.leaveSelect();
    if (M.cancelCurve) M.cancelCurve();
    if (t !== M.tool && M.sfx) M.sfx('tool');
    M.tool = t;
    document.querySelectorAll('#toolbar .tool[data-tool]').forEach(b => {
      const on = b.dataset.tool === t;
      b.classList.toggle('active', on);
      // جولة 134: الزحلقة تحصل جوه صف الأدوات نفسه بس. scrollIntoView كان بيحرّك الصفحة
      // كلها أفقيًا فيسيب الكانفس بره الشاشة.
      if (on && innerWidth <= 760) {
        const sc = b.closest('.tool-scroll');
        if (sc && sc.scrollWidth > sc.clientWidth + 2) {
          const br = b.getBoundingClientRect(), sr = sc.getBoundingClientRect();
          const delta = (br.left + br.width / 2) - (sr.left + sr.width / 2);
          try { sc.scrollBy({ left: delta, behavior: 'smooth' }); } catch (e) { sc.scrollLeft += delta; }
        }
      }
    });
  };

  M.initPanels = function () {
    M.loadSavedColors();
    initColors(); initLayers(); initFrames(); initZoom(); initTools(); initSideHint();
    M.renderPalette();
    M.setColor(M.color);
  };
})();
