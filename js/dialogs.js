/* مرسمة — النوافذ: جديد، قوالب، معرض، تصدير، مشاركة، استيراد */
(function () {
  const M = window.M;
  const $ = id => document.getElementById(id);

  function openModal(html) {
    $('modal').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }
  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    $('modal').innerHTML = '';
  }
  M.closeModal = closeModal;

  function download(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  M.download = download;

  function flatCanvas(fi, scale, transparent) {
    const s = M.state;
    const c = document.createElement('canvas');
    c.width = s.w * scale; c.height = s.h * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (!transparent) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
    const tmp = document.createElement('canvas');
    tmp.width = s.w; tmp.height = s.h;
    M.flatten(tmp.getContext('2d'), fi, true);
    ctx.drawImage(tmp, 0, 0, c.width, c.height);
    return c;
  }
  M.flatCanvas = flatCanvas;

  // ---------- مشروع جديد ----------
  function newProjectDialog() {
    openModal(`
      <h2>✦ مشروع جديد</h2>
      <div class="mrow"><label>اسم المشروع</label><input type="text" id="np-name" value="رسمتى"></div>
      <h3>الحجم (بكسل)</h3>
      <div class="size-presets" id="np-presets">
        <button data-w="16" data-h="16">16×16 أيقونة</button>
        <button data-w="32" data-h="32" class="sel">32×32 شخصية</button>
        <button data-w="48" data-h="48">48×48</button>
        <button data-w="64" data-h="64">64×64 مشهد</button>
        <button data-w="96" data-h="64">96×64 واسع</button>
        <button data-w="128" data-h="128">128×128 كبير</button>
      </div>
      <div class="mrow"><label>العرض</label><input type="number" id="np-w" value="32" min="4" max="256">
      <label>الارتفاع</label><input type="number" id="np-h" value="32" min="4" max="256"></div>
      <div class="mbtns">
        <button class="mbtn" id="np-cancel">إلغاء</button>
        <button class="mbtn primary" id="np-go">ابدأ الرسم</button>
      </div>`);
    $('np-presets').querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        $('np-presets').querySelectorAll('button').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel');
        $('np-w').value = b.dataset.w; $('np-h').value = b.dataset.h;
      };
    });
    $('np-cancel').onclick = closeModal;
    $('np-go').onclick = () => {
      const w = Math.max(4, Math.min(256, +$('np-w').value || 32));
      const h = Math.max(4, Math.min(256, +$('np-h').value || 32));
      M.newProject(w, h, $('np-name').value.trim() || 'بدون عنوان');
      closeModal();
      M.toast('مشروع جديد جاهز — بالتوفيق!');
    };
  }

  // ---------- قوالب ----------
  // كل قالب: دالة ترسم على طبقة بحجم معين
  const TEMPLATES = [
    { name: 'شخصية واقفة', w: 32, h: 32, draw: ctx => {
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(13, 4, 6, 6);           // رأس
      ctx.fillStyle = '#3b5dc9'; ctx.fillRect(11, 10, 10, 10);        // جسم
      ctx.fillStyle = '#29366f'; ctx.fillRect(12, 20, 3, 8); ctx.fillRect(17, 20, 3, 8); // رجلين
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(9, 11, 2, 6); ctx.fillRect(21, 11, 2, 6); // ذراعين
      ctx.fillStyle = '#000'; ctx.fillRect(14, 6, 1, 2); ctx.fillRect(17, 6, 1, 2);     // عينين
    }},
    { name: 'بلاطة عشب', w: 16, h: 16, draw: ctx => {
      ctx.fillStyle = '#3e8948'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#63c74d';
      [[2,3],[7,1],[12,4],[4,9],[10,11],[14,13],[1,14],[6,13]].forEach(([x,y]) => ctx.fillRect(x,y,2,2));
      ctx.fillStyle = '#265c42';
      [[3,6],[9,7],[13,9],[5,2],[11,14]].forEach(([x,y]) => ctx.fillRect(x,y,1,2));
    }},
    { name: 'بلاطة طوب', w: 16, h: 16, draw: ctx => {
      ctx.fillStyle = '#b13e53'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#7a2c3d';
      ctx.fillRect(0, 4, 16, 1); ctx.fillRect(0, 9, 16, 1); ctx.fillRect(0, 14, 16, 1);
      ctx.fillRect(8, 0, 1, 4); ctx.fillRect(3, 5, 1, 4); ctx.fillRect(12, 5, 1, 4);
      ctx.fillRect(7, 10, 1, 4); ctx.fillRect(2, 10, 1, 4); ctx.fillRect(13, 10, 1, 4);
    }},
    { name: 'قلب', w: 16, h: 16, draw: ctx => {
      ctx.fillStyle = '#e43b44';
      ctx.fillRect(3, 3, 4, 2); ctx.fillRect(9, 3, 4, 2);
      ctx.fillRect(2, 5, 12, 4);
      ctx.fillRect(3, 9, 10, 2); ctx.fillRect(5, 11, 6, 2); ctx.fillRect(7, 13, 2, 2);
      ctx.fillStyle = '#f77622'; ctx.fillRect(4, 5, 2, 2);
    }},
    { name: 'نجمة متحركة (٤ فريمات)', w: 16, h: 16, frames: 4, draw: (ctx, fi) => {
      const cols = ['#fee761', '#feae34', '#f77622', '#feae34'];
      ctx.fillStyle = cols[fi % 4];
      ctx.fillRect(7, 2 + (fi % 2), 2, 12); ctx.fillRect(2, 7, 12, 2);
      ctx.fillRect(4, 4, 2, 2); ctx.fillRect(10, 4, 2, 2);
      ctx.fillRect(4, 10, 2, 2); ctx.fillRect(10, 10, 2, 2);
      ctx.fillStyle = '#fff'; ctx.fillRect(7, 7, 2, 2);
    }},
    { name: 'هرم وشمس', w: 32, h: 32, draw: ctx => {
      ctx.fillStyle = '#0d3b66'; ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#fee761'; ctx.fillRect(22, 4, 6, 6);
      ctx.fillStyle = '#c09300';
      for (let i = 0; i < 12; i++) ctx.fillRect(4 + i, 24 - i, 24 - 2 * i, 1);
      ctx.fillStyle = '#e8c469';
      for (let i = 0; i < 12; i++) ctx.fillRect(4 + i, 24 - i, 2, 1);
      ctx.fillStyle = '#d4a373'; ctx.fillRect(0, 25, 32, 7);
    }},
  ];

  function templatesDialog() {
    openModal(`
      <h2>▦ قوالب جاهزة</h2>
      <p style="font-size:13px;color:var(--muted);margin-bottom:10px">ابدأ من قالب وعدّل عليه بحرية. اختيار قالب يبدأ مشروعًا جديدًا.</p>
      <div class="templates-grid" id="tpl-grid"></div>
      <div class="mbtns"><button class="mbtn" id="tpl-cancel">إلغاء</button></div>`);
    const grid = document.getElementById('tpl-grid');
    TEMPLATES.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tpl-card';
      const c = document.createElement('canvas');
      c.width = t.w; c.height = t.h;
      t.draw(c.getContext('2d'), 0);
      const s = document.createElement('span');
      s.textContent = t.name;
      card.append(c, s);
      card.onclick = () => {
        M.newProject(t.w, t.h, t.name);
        const nf = t.frames || 1;
        for (let fi = 0; fi < nf; fi++) {
          if (fi > 0) {
            const layers = M.frame().layers.map(l => M.makeLayer(l.name, t.w, t.h));
            M.state.frames.push({ layers });
          }
          M.state.activeFrame = fi; M.state.activeLayer = 0;
          t.draw(M.frame().layers[0].canvas.getContext('2d'), fi);
        }
        M.state.activeFrame = 0;
        M.renderAll();
        closeModal();
        M.toast('قالب "' + t.name + '" جاهز للتعديل');
      };
      grid.appendChild(card);
    });
    $('tpl-cancel').onclick = closeModal;
  }

  // ---------- المعرض ----------
  function galleryList() {
    try { return JSON.parse(localStorage.getItem('marsama:gallery') || '[]'); }
    catch (e) { return []; }
  }
  function gallerySaveList(l) { localStorage.setItem('marsama:gallery', JSON.stringify(l)); }

  M.saveToGallery = function () {
    const list = galleryList();
    const thumb = flatCanvas(M.state.activeFrame, 4, true).toDataURL('image/png');
    const item = {
      id: 'g' + Date.now().toString(36),
      name: M.state.name, date: Date.now(),
      w: M.state.w, h: M.state.h, frames: M.state.frames.length,
      thumb, data: M.serialize(),
    };
    const ix = list.findIndex(g => g.name === M.state.name);
    if (ix >= 0) { item.id = list[ix].id; list[ix] = item; }
    else list.unshift(item);
    while (list.length > 40) list.pop();
    try { gallerySaveList(list); } catch (e) { list.shift(); gallerySaveList(list); }
    M.toast('حُفظ "' + item.name + '" في المعرض');
  };

  function galleryDialog() {
    const list = galleryList();
    openModal(`
      <h2>🖼 معرض أعمالك</h2>
      ${list.length ? '<div class="gallery-grid" id="g-grid"></div>' : '<div class="empty-note">المعرض فارغ — احفظ أول رسمة بزر 💾 حفظ</div>'}
      <div class="mbtns">
        <button class="mbtn" id="g-import">⬆ استيراد مشروع</button>
        <button class="mbtn" id="g-close">إغلاق</button>
      </div>
      <input type="file" id="g-file" accept=".json" class="hidden">`);
    const grid = document.getElementById('g-grid');
    if (grid) list.forEach(item => {
      const card = document.createElement('div');
      card.className = 'g-card';
      const img = document.createElement('img');
      img.src = item.thumb; img.alt = item.name;
      const meta = document.createElement('div');
      meta.className = 'g-meta';
      meta.innerHTML = '<div class="g-name"></div><div class="g-date"></div>';
      meta.querySelector('.g-name').textContent = item.name;
      meta.querySelector('.g-date').textContent =
        new Date(item.date).toLocaleDateString('ar-EG') + ' — ' + item.w + '×' + item.h +
        (item.frames > 1 ? ' — ' + item.frames + ' فريم' : '');
      const btns = document.createElement('div');
      btns.className = 'g-btns';
      const open = document.createElement('button'); open.textContent = 'فتح';
      const png = document.createElement('button'); png.textContent = 'PNG';
      const del = document.createElement('button'); del.textContent = '🗑';
      open.onclick = ev => {
        ev.stopPropagation();
        M.deserialize(JSON.parse(JSON.stringify(item.data)));
        M.renderAll(); closeModal();
        M.toast('فُتح "' + item.name + '"');
      };
      png.onclick = ev => {
        ev.stopPropagation();
        M.deserialize(JSON.parse(JSON.stringify(item.data)));
        flatCanvas(M.state.activeFrame, 8, true).toBlob(b => download(b, item.name + '.png'));
      };
      del.onclick = ev => {
        ev.stopPropagation();
        if (!confirm('حذف "' + item.name + '" من المعرض؟')) return;
        gallerySaveList(galleryList().filter(g => g.id !== item.id));
        closeModal(); galleryDialog();
      };
      btns.append(open, png, del);
      card.append(img, meta, btns);
      card.onclick = open.onclick;
      grid.appendChild(card);
    });
    $('g-close').onclick = closeModal;
    $('g-import').onclick = () => $('g-file').click();
    $('g-file').onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const obj = JSON.parse(r.result);
          if (obj.app !== 'marsama') throw 0;
          M.deserialize(obj); M.renderAll(); closeModal();
          M.toast('تم استيراد المشروع');
        } catch (e) { M.toast('ملف غير صالح'); }
      };
      r.readAsText(f);
    };
  }

  // ---------- التصدير ----------
  function exportDialog() {
    openModal(`
      <h2>⬇ تصدير</h2>
      <div class="mrow"><label>مقياس التكبير للصور</label>
        <select id="ex-scale" style="background:var(--bg3);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:6px">
          <option value="1">1× (الحجم الأصلي)</option>
          <option value="4">4×</option>
          <option value="8" selected>8× (للمشاركة)</option>
          <option value="16">16× (كبير جدًا)</option>
        </select></div>
      <div class="export-list">
        <button class="export-item" id="ex-png"><span class="ei">🖼</span><span class="et"><b>صورة PNG</b><span>الفريم الحالي بجودة كاملة وخلفية شفافة</span></span></button>
        <button class="export-item" id="ex-sheet"><span class="ei">🎞</span><span class="et"><b>ورقة سبرايتات PNG</b><span>كل الفريمات في صورة واحدة بجانب بعض</span></span></button>
        <button class="export-item" id="ex-gif"><span class="ei">✨</span><span class="et"><b>صورة متحركة GIF</b><span>كل الفريمات كحركة — مثالية للمشاركة</span></span></button>
        <button class="export-item" id="ex-json"><span class="ei">📦</span><span class="et"><b>ملف مشروع</b><span>احتفظ بكل الطبقات والفريمات وارجع له لاحقًا</span></span></button>
      </div>
      <div class="progress-wrap hidden" id="ex-progress">
        <p style="font-size:13px;color:var(--muted)">جارٍ صنع الـ GIF… <span id="ex-pct">0%</span></p>
        <div class="progress-bar"><div id="ex-bar"></div></div>
      </div>
      <div class="mbtns"><button class="mbtn" id="ex-close">إغلاق</button></div>`);
    $('ex-close').onclick = closeModal;
    const scale = () => +$('ex-scale').value;
    $('ex-png').onclick = () => {
      flatCanvas(M.state.activeFrame, scale(), true).toBlob(b => {
        download(b, M.state.name + '.png');
        M.toast('نزّلت الصورة');
      });
    };
    $('ex-sheet').onclick = () => {
      const s = M.state, sc = scale();
      const c = document.createElement('canvas');
      c.width = s.w * sc * s.frames.length; c.height = s.h * sc;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      s.frames.forEach((f, i) => {
        const fc = flatCanvas(i, sc, true);
        ctx.drawImage(fc, i * s.w * sc, 0);
      });
      c.toBlob(b => { download(b, M.state.name + '-spritesheet.png'); M.toast('نزّلت ورقة السبرايتات'); });
    };
    $('ex-gif').onclick = () => {
      const s = M.state, sc = Math.min(scale(), 8);
      document.getElementById('ex-progress').classList.remove('hidden');
      const gif = new GIF({
        workers: 2, quality: 10,
        width: s.w * sc, height: s.h * sc,
        workerScript: 'js/gif.worker.js',
        transparent: 0x000000,
      });
      s.frames.forEach((f, i) => {
        gif.addFrame(flatCanvas(i, sc, true), { delay: Math.round(1000 / M.fps), copy: true });
      });
      gif.on('progress', p => {
        const pct = Math.round(p * 100) + '%';
        $('ex-pct').textContent = pct;
        $('ex-bar').style.width = pct;
      });
      gif.on('finished', b => {
        download(b, M.state.name + '.gif');
        document.getElementById('ex-progress').classList.add('hidden');
        M.toast('نزّلت الصورة المتحركة');
      });
      gif.render();
    };
    $('ex-json').onclick = () => {
      const blob = new Blob([JSON.stringify(M.serialize())], { type: 'application/json' });
      download(blob, M.state.name + '.marsama.json');
      M.toast('نزّل ملف المشروع');
    };
  }

  // ---------- المشاركة بلينك ----------
  function shareDialog() {
    const json = JSON.stringify(M.serialize());
    const packed = LZString.compressToEncodedURIComponent(json);
    const base = location.origin + location.pathname;
    const link = base + '#p=' + packed;
    const tooBig = link.length > 60000;
    openModal(`
      <h2>🔗 شارك فنك بلينك</h2>
      <p style="font-size:13px;color:var(--muted);margin-bottom:8px">
        أي حد يفتح اللينك هيشوف رسمتك داخل مرسمة ويقدر يعدّل عليها أو يصدّرها — من غير حساب ولا تسجيل.
      </p>
      ${tooBig
        ? '<p style="color:var(--danger);font-size:13px">الرسمة كبيرة جدًا على لينك واحد (كثير من الفريمات/الطبقات). صدّرها كملف مشروع أو GIF بدلًا من ذلك.</p>'
        : '<div class="share-link-box" id="sh-link"></div>'}
      <div class="mbtns">
        ${tooBig ? '' : '<button class="mbtn primary" id="sh-copy">📋 نسخ اللينك</button>'}
        <button class="mbtn" id="sh-close">إغلاق</button>
      </div>`);
    if (!tooBig) {
      $('sh-link').textContent = link;
      $('sh-copy').onclick = () => {
        (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject())
          .then(() => M.toast('اتنسخ اللينك — ابعته لصحابك'))
          .catch(() => {
            const ta = document.createElement('textarea');
            ta.value = link; document.body.appendChild(ta); ta.select();
            document.execCommand('copy'); ta.remove();
            M.toast('اتنسخ اللينك — ابعته لصحابك');
          });
      };
    }
    $('sh-close').onclick = closeModal;
  }

  M.initDialogs = function () {
    document.getElementById('btn-new').onclick = newProjectDialog;
    document.getElementById('btn-templates').onclick = templatesDialog;
    document.getElementById('btn-gallery').onclick = galleryDialog;
    document.getElementById('btn-save').onclick = () => M.saveToGallery();
    document.getElementById('btn-export').onclick = exportDialog;
    document.getElementById('btn-share').onclick = shareDialog;
    document.getElementById('modal-backdrop').addEventListener('click', ev => {
      if (ev.target.id === 'modal-backdrop') closeModal();
    });
  };
})();
