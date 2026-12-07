/* مرسمة — النوافذ: جديد، قوالب، معرض، تصدير، مشاركة، استيراد */
(function () {
  const M = window.M;
  const $ = id => document.getElementById(id);

  function openModal(html) {
    $('modal').innerHTML = '<button class="modal-x" aria-label="إغلاق النافذة" title="إغلاق (Esc)"><svg class="ic" aria-hidden="true"><use href="#i-x"></use></svg></button>' + html;
    const xb = $('modal').querySelector('.modal-x');
    if (xb) xb.onclick = closeModal;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    // جولة 113: توست قديم كان بيفضل طاير فوق المودال (مثال: تنبيه «اللوحة أكبر من الشاشة») — بيتشال وقت الفتح
    const _t = document.getElementById('toast'); if (_t) _t.classList.add('hidden');
    if (M.sfx) M.sfx('open');
  }
  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    $('modal').innerHTML = '';
  }
  M.closeModal = closeModal;
  M.openModal = openModal;

  // جولة 100: المتصفح بيحوّل اسم الملف العربي لـ«download» من غير امتداد، فالملف مابيفتحش كصورة
  // على الموبايل. بقى كل تنزيل بياخد اسم لاتيني مضمون + وقت التنزيل + الامتداد الصح.
  function fileStamp() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }
  function safeName(name, ext) {
    let base = String(name == null ? '' : name).replace(/[\u200e\u200f\u2066-\u2069\u202a-\u202e]/g, '');
    base = base.replace(/[^A-Za-z0-9 _-]+/g, ' ').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 40).replace(/^-|-$/g, '');
    if (!base) base = 'marsama';
    ext = String(ext == null ? '' : ext).replace(/^\./, '');
    return base + '-' + fileStamp() + (ext ? '.' + ext : '');
  }
  M.safeName = safeName;
  // جولة 103: ملف الـ GIF كان بيطلع من غير البايت الأخير (0x3B) — بعض المشغلات (واتساب مثلًا) بترفضه
  // جولة 114: gif.js بيرجّع آخر صفحة مليانة أصفار بعد نهاية الـGIF (وكانت بتتضاف بعدها 0x3B كمان)،
  // فالملف كان بيطلع أكبر بـ٣٣٪ وفيه بيانات ميتة بعد النهاية. هنا بنقصّ الأصفار ونتأكد إن الخاتمة 0x3B بس.
  async function gifComplete(blob) {
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      let end = buf.length;
      while (end > 0 && buf[end - 1] === 0x00) end--;
      if (end > 0 && buf[end - 1] === 0x3b) {
        return end === buf.length ? blob : new Blob([buf.subarray(0, end)], { type: 'image/gif' });
      }
      const out = new Uint8Array(end + 1);
      out.set(buf.subarray(0, end)); out[end] = 0x3b;
      return new Blob([out], { type: 'image/gif' });
    } catch (e) { return blob; }
  }
  function download(blob, filename) {
    const raw = String(filename == null ? '' : filename);
    const m = /\.([A-Za-z0-9]{1,5})$/.exec(raw);
    const fname = safeName(m ? raw.slice(0, -m[0].length) : raw, m ? m[1] : 'png');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fname;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 4000);
    return fname;
  }
  M.download = download;
  try { document.fonts.load('700 16px Cairo'); document.fonts.load('400 12px Cairo'); } catch (e) {}

  // جولة 157: شريط صغير في آخر الصورة المصدَّرة — إعلان مجاني في كل صورة اللاعب بينشرها
  function addWatermark(c) {
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    // جولة 158: الشريط بيتقاس بنسبة من الصورة بحد أقصى وأدنى — التصدير الصغير كان الشريط بياكل خمُسه
    // جولة 158ج: حد أدنى ٢٢ بكسل عشان النص يفضل مقروء على التصدير الصغير، وحد أقصى ٢٨٪ من الصورة
    const h = Math.min(Math.round(H * 0.28), Math.max(22, Math.min(40, Math.round(H * 0.125))));
    ctx.fillStyle = 'rgba(10,10,16,.90)';
    ctx.fillRect(0, H - h, W, h);
    const S = 3, t = document.createElement('canvas');
    t.width = W * S; t.height = h * S;
    const g = t.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fam = ' Cairo, system-ui, sans-serif';
    const fits = (txt, f) => { g.font = '400 ' + (f * S) + 'px' + fam; return g.measureText(txt).width <= t.width * 0.94; };
    const NAME = 'رُسمت بـ مرسمة', LINK = 'mohamedelsayed16399-bit.github.io/marsama-ar';
    let f1 = Math.max(10, Math.round(h * 0.40));
    while (f1 > 8 && !fits(NAME, f1)) f1--;
    // جولة 158د: اللينك ما ينزلش عن ١٠ بكسل — تحت كده غبار مش إعلان، فبيتشال والاسم يتوسّط
    let f2 = Math.max(10, Math.round(h * 0.30));
    let showLink = fits(LINK, f2);
    g.fillStyle = '#ffffff';
    g.font = '700 ' + (f1 * S) + 'px' + fam;
    g.fillText(NAME, t.width / 2, h * S * (showLink ? 0.36 : 0.5));
    if (showLink) {
      g.fillStyle = 'rgba(255,255,255,.80)';
      g.font = '400 ' + (f2 * S) + 'px' + fam;
      g.fillText(LINK, t.width / 2, h * S * 0.72);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(t, 0, H - h, W, h);
  }

  function flatCanvas(fi, scale, transparent, bgColor, wm) {
    const s = M.state;
    const c = document.createElement('canvas');
    c.width = s.w * scale; c.height = s.h * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (!transparent) { ctx.fillStyle = bgColor || '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
    const tmp = document.createElement('canvas');
    tmp.width = s.w; tmp.height = s.h;
    M.flatten(tmp.getContext('2d'), fi, true);
    ctx.drawImage(tmp, 0, 0, c.width, c.height);
    if (wm) { try { if (localStorage.getItem('marsama:wm') !== '0') addWatermark(c); } catch (e) {} }
    return c;
  }
  M.flatCanvas = flatCanvas;

  // ---------- مشروع جديد ----------
  function newProjectDialog() {
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-new"></use></svg> مشروع جديد</h2>
      <div class="mrow"><label>اسم المشروع</label><input type="text" id="np-name" value="رسمتى"></div>
      <h3>الحجم (بكسل)</h3>
      <div class="size-presets" id="np-presets">
        <button data-w="16" data-h="16"><bdi>16×16</bdi> أيقونة</button>
        <button data-w="32" data-h="32" class="sel"><bdi>32×32</bdi> شخصية</button>
        <button data-w="48" data-h="48"><bdi>48×48</bdi></button>
        <button data-w="64" data-h="64"><bdi>64×64</bdi> مشهد</button>
        <button data-w="96" data-h="64"><bdi>96×64</bdi> واسع</button>
        <button data-w="128" data-h="128"><bdi>128×128</bdi> كبير</button>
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
    { name: 'شخصية تمشي (٤ فريمات)', w: 16, h: 32, frames: 4, draw: (ctx, fi) => {
      // وضعيات الرجلين: مفتوحتين، متقاربتين، معكوستين، متقاربتين
      const legs = [[-2, 2], [-1, 1], [2, -2], [1, -1]][fi % 4];
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(6, 3, 5, 5);                    // رأس
      ctx.fillStyle = '#000'; ctx.fillRect(fi % 2 ? 9 : 7, 5, 1, 1);         // عين بتبص
      ctx.fillStyle = '#b13e53'; ctx.fillRect(5, 8, 7, 9);                   // جسم
      ctx.fillStyle = '#f4d58d';                                             // ذراعين عكس الرجلين
      ctx.fillRect(4 - legs[0] / 2 | 0, 9, 1, 6); ctx.fillRect(12 + legs[0] / 2 | 0, 9, 1, 6);
      ctx.fillStyle = '#29366f';                                             // رجلين
      ctx.fillRect(7 + legs[0], 17, 2, 9); ctx.fillRect(9 + legs[1], 17, 2, 9);
      ctx.fillStyle = '#566c86'; ctx.fillRect(6 + legs[0], 26, 3, 2); ctx.fillRect(8 + legs[1], 26, 3, 2); // جزمة
    }},
    { name: 'كورة بتنطط (٤ فريمات)', w: 24, h: 24, frames: 4, draw: (ctx, fi) => {
      const ys = [4, 10, 15, 10];         // ارتفاع الكورة
      const squash = [0, 0, 1, 0];        // تسطيح عند الأرض
      const y = ys[fi % 4], sq = squash[fi % 4];
      ctx.fillStyle = '#566c86'; ctx.fillRect(0, 21, 24, 3);                // أرض
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      const shw = 10 - (15 - y) / 2 | 0;
      ctx.fillRect(12 - shw / 2, 22, shw, 1);                               // ظل
      ctx.fillStyle = '#f77622';
      if (sq) ctx.fillRect(8, y + 1, 9, 5);                                 // مسطحة
      else { ctx.fillRect(9, y, 7, 1); ctx.fillRect(8, y + 1, 9, 5); ctx.fillRect(9, y + 6, 7, 1); }
      ctx.fillStyle = '#fee761'; ctx.fillRect(10, y + 1 + (sq ? 0 : 0), 2, 2);
    }},
    { name: 'نخلة', w: 32, h: 32, draw: ctx => {
      ctx.fillStyle = '#7a5c3e';
      ctx.fillRect(15, 18, 3, 12); ctx.fillRect(14, 22, 1, 3); ctx.fillRect(18, 25, 1, 3);
      ctx.fillStyle = '#2d6a4f';
      ctx.fillRect(8, 10, 8, 3); ctx.fillRect(18, 10, 8, 3);   // سعف يمين وشمال
      ctx.fillRect(10, 7, 6, 3); ctx.fillRect(17, 7, 6, 3);
      ctx.fillRect(13, 4, 8, 4);                               // قمة
      ctx.fillStyle = '#40916c';
      ctx.fillRect(9, 11, 5, 1); ctx.fillRect(19, 11, 5, 1); ctx.fillRect(14, 5, 6, 1);
      ctx.fillStyle = '#c09300'; ctx.fillRect(14, 13, 2, 2); ctx.fillRect(17, 14, 2, 2); // بلح
      ctx.fillStyle = '#d4a373'; ctx.fillRect(0, 30, 32, 2);   // أرض
    }},
    { name: 'بيت', w: 32, h: 32, draw: ctx => {
      ctx.fillStyle = '#e8c469'; ctx.fillRect(6, 15, 20, 13);  // حيطان
      ctx.fillStyle = '#b13e53';                                // سقف
      for (let i = 0; i < 11; i++) ctx.fillRect(4 + i, 14 - i, 24 - 2 * i, 1);
      ctx.fillStyle = '#7a5c3e'; ctx.fillRect(14, 20, 5, 8);   // باب
      ctx.fillStyle = '#41a6f6'; ctx.fillRect(8, 18, 4, 4); ctx.fillRect(21, 18, 4, 4); // شبابيك
      ctx.fillStyle = '#fff'; ctx.fillRect(9, 19, 1, 1); ctx.fillRect(22, 19, 1, 1);
      ctx.fillStyle = '#3e8948'; ctx.fillRect(0, 28, 32, 4);   // أرض
    }},
    { name: 'سيارة', w: 32, h: 32, draw: ctx => {
      ctx.fillStyle = '#e43b44';
      ctx.fillRect(4, 17, 24, 6); ctx.fillRect(8, 12, 15, 5);  // جسم
      ctx.fillStyle = '#73eff7'; ctx.fillRect(10, 13, 5, 4); ctx.fillRect(17, 13, 5, 4); // زجاج
      ctx.fillStyle = '#1a1c2c';
      ctx.fillRect(7, 23, 5, 5); ctx.fillRect(21, 23, 5, 5);   // عجل
      ctx.fillStyle = '#94b0c2'; ctx.fillRect(8, 24, 3, 3); ctx.fillRect(22, 24, 3, 3);
      ctx.fillStyle = '#fee761'; ctx.fillRect(26, 18, 2, 2);   // نور
      ctx.fillStyle = '#566c86'; ctx.fillRect(0, 28, 32, 1);   // طريق
    }},
    { name: 'زخرفة نجمية', w: 16, h: 16, draw: ctx => {
      ctx.fillStyle = '#124e89'; ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(7, 1, 2, 14); ctx.fillRect(1, 7, 14, 2);
      ctx.fillRect(3, 3, 2, 2); ctx.fillRect(11, 3, 2, 2);
      ctx.fillRect(3, 11, 2, 2); ctx.fillRect(11, 11, 2, 2);
      ctx.fillStyle = '#f77622'; ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#fff'; ctx.fillRect(7, 7, 2, 2);
      ctx.fillStyle = '#0099db';
      ctx.fillRect(0, 0, 2, 2); ctx.fillRect(14, 0, 2, 2); ctx.fillRect(0, 14, 2, 2); ctx.fillRect(14, 14, 2, 2);
    }},
    { name: 'نار مخيم (٤ فريمات)', w: 24, h: 24, frames: 4, draw: (ctx, fi) => {
      ctx.fillStyle = '#566c86'; ctx.fillRect(0, 22, 24, 2);                    // أرض
      ctx.fillStyle = '#7a5c3e';                                              // جذوع متقاطعة
      ctx.fillRect(6, 19, 12, 2); ctx.fillRect(8, 21, 9, 2);
      ctx.fillStyle = '#5d4037'; ctx.fillRect(5, 20, 3, 2); ctx.fillRect(16, 18, 3, 2);
      const fh = [8, 10, 7, 9][fi % 4];                                       // ارتفاع اللهب
      const fx = [0, 1, -1, 0][fi % 4];                                       // ميل اللهب
      ctx.fillStyle = '#f77622'; ctx.fillRect(9 + fx, 19 - fh, 6, fh);        // لهب خارجي
      ctx.fillStyle = '#feae34'; ctx.fillRect(10 - fx, 19 - fh + 3, 4, fh - 4); // لهب وسط
      ctx.fillStyle = '#fee761'; ctx.fillRect(11 + fx, 19 - fh + 5, 2, 3);    // قلب اللهب
      // شرر يطلع
      ctx.fillStyle = '#fee761';
      const sparks = [[7, 9], [17, 7], [13, 5], [9, 4]];
      const [sx, sy] = sparks[fi % 4];
      ctx.fillRect(sx, sy, 1, 1); ctx.fillRect(24 - sx, sy + 3, 1, 1);
    }},
    { name: 'مطر (٤ فريمات)', w: 24, h: 24, frames: 4, draw: (ctx, fi) => {
      ctx.fillStyle = '#1a1c2c'; ctx.fillRect(0, 0, 24, 24);                  // سماء ليل
      ctx.fillStyle = '#fee761'; ctx.fillRect(19, 2, 2, 2);                   // قمر
      ctx.fillStyle = '#566c86'; ctx.fillRect(4, 4, 15, 4); ctx.fillRect(7, 3, 9, 2); // سحابة
      ctx.fillStyle = '#41a6f6';                                              // قطرات مطر
      for (let k = 0; k < 5; k++) {
        const x = 4 + k * 4 + (k % 2);
        const y = 10 + ((k * 3 + fi * 3) % 11);
        ctx.fillRect(x, y, 1, 3);
      }
      ctx.fillStyle = '#124e89'; ctx.fillRect(0, 21, 24, 3);                  // بركة
      ctx.fillStyle = '#41a6f6'; ctx.fillRect(2 + (fi * 6) % 18, 22, 4, 1);   // لمعة البركة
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
    { name: 'فطر', w: 16, h: 16, draw: ctx => {
      ctx.fillStyle = '#e43b44'; ctx.fillRect(4, 4, 8, 2); ctx.fillRect(3, 6, 10, 3);
      ctx.fillStyle = '#f77622'; ctx.fillRect(3, 8, 10, 1);
      ctx.fillStyle = '#fff'; ctx.fillRect(5, 5, 2, 1); ctx.fillRect(9, 6, 1, 1); ctx.fillRect(11, 7, 1, 1);
      ctx.fillStyle = '#f0e6d2'; ctx.fillRect(7, 9, 2, 5);
      ctx.fillStyle = '#c8b89a'; ctx.fillRect(7, 13, 2, 1);
      ctx.fillStyle = '#3e8948'; ctx.fillRect(4, 14, 8, 1);
    }},
    { name: 'قطة', w: 16, h: 16, draw: ctx => {
      ctx.fillStyle = '#e8a33d';
      ctx.fillRect(4, 3, 2, 2); ctx.fillRect(10, 3, 2, 2);   // ودان
      ctx.fillRect(4, 5, 8, 5);                              // راس
      ctx.fillRect(5, 10, 6, 5);                             // جسم
      ctx.fillStyle = '#ffd48f'; ctx.fillRect(6, 9, 4, 2);   // بوز فاتح
      ctx.fillStyle = '#000'; ctx.fillRect(6, 7, 1, 1); ctx.fillRect(9, 7, 1, 1);
      ctx.fillStyle = '#e43b44'; ctx.fillRect(7, 9, 2, 1);   // مناخير
      ctx.fillStyle = '#e8a33d'; ctx.fillRect(11, 12, 2, 1); ctx.fillRect(13, 11, 1, 1); // ديل
      ctx.fillStyle = '#c17c22'; ctx.fillRect(5, 14, 2, 1); ctx.fillRect(9, 14, 2, 1);   // كفوف
    }},
    { name: 'سمكة تسبح (٤ فريمات)', w: 24, h: 16, frames: 4, draw: (ctx, fi) => {
      ctx.fillStyle = '#124e89'; ctx.fillRect(0, 0, 24, 16);           // مية
      ctx.fillStyle = '#41a6f6'; ctx.fillRect(0, 1, 24, 1); ctx.fillRect(0, 13, 24, 1);
      const x = [2, 8, 14, 8][fi % 4];
      ctx.fillStyle = '#f77622';
      ctx.fillRect(x, 6, 7, 4); ctx.fillRect(x + 1, 5, 5, 1); ctx.fillRect(x + 1, 10, 5, 1);
      ctx.fillStyle = '#feae34'; ctx.fillRect(x + 1, 7, 5, 2);          // بطن
      ctx.fillStyle = '#e43b44'; ctx.fillRect(x - 2, 6, 2, 4);          // زعنفة
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 5, 6, 2, 2);
      ctx.fillStyle = '#000'; ctx.fillRect(x + 6, 7, 1, 1);             // عين
      ctx.fillStyle = '#9be7ff';
      ctx.fillRect(x + 8 + (fi % 3), 3 - (fi % 2), 1, 1); ctx.fillRect(x + 10, 11 + (fi % 2), 1, 1);
    }},
    { name: 'قلب ينبض (٢ فريمات)', w: 16, h: 16, frames: 2, draw: (ctx, fi) => {
      if (fi % 2) { // كبير — لحظة النبضة
        ctx.fillStyle = '#e43b44';
        ctx.fillRect(3, 3, 4, 2); ctx.fillRect(9, 3, 4, 2);
        ctx.fillRect(2, 5, 12, 4);
        ctx.fillRect(3, 9, 10, 2); ctx.fillRect(5, 11, 6, 2); ctx.fillRect(7, 13, 2, 2);
        ctx.fillStyle = '#f77622'; ctx.fillRect(4, 5, 2, 2);
        ctx.fillStyle = '#fee761'; ctx.fillRect(11, 4, 1, 1);
      } else { // صغير
        ctx.fillStyle = '#e43b44';
        ctx.fillRect(4, 4, 3, 2); ctx.fillRect(9, 4, 3, 2);
        ctx.fillRect(3, 6, 10, 3);
        ctx.fillRect(4, 9, 8, 2); ctx.fillRect(6, 11, 4, 1);
        ctx.fillStyle = '#f77622'; ctx.fillRect(5, 6, 1, 1);
      }
    }},
    { name: 'شمعة (٤ فريمات)', w: 16, h: 16, frames: 4, draw: (ctx, fi) => {
      const k = fi % 4;
      const dx = [0, 1, 0, -1][k];                            // اللهب بيرقص يمين وشمال
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(5, 6, 6, 9);    // جسم الشمعة
      ctx.fillStyle = '#fff3c4'; ctx.fillRect(5, 6, 6, 1);    // حرف الشمع الفوقاني
      ctx.fillStyle = '#d9b26a'; ctx.fillRect(9, 7, 2, 8);    // ظل على اليمين
      ctx.fillStyle = '#29366f'; ctx.fillRect(4, 15, 8, 1);   // قاعدة
      ctx.fillStyle = '#566c86'; ctx.fillRect(7, 5, 2, 1);    // فتيل
      ctx.fillStyle = '#f77622';                              // لهب: قمة مدببة ثم بطن
      ctx.fillRect(7 + dx, 1, 2, 1);
      ctx.fillRect(6 + dx, 2, 4, 2);
      ctx.fillStyle = '#feae34';
      ctx.fillRect(7 + dx, 2, 2, 3);
      ctx.fillStyle = '#fee761';
      ctx.fillRect(7 + dx, 3, 2, 2);
      if (k === 1) { ctx.fillStyle = '#fee761'; ctx.fillRect(9 + dx, 0, 1, 1); } // شرارة طايرة
    }},
    { name: 'فراشة تطير (٤ فريمات)', w: 24, h: 16, frames: 4, draw: (ctx, fi) => {
      const k = fi % 4;
      const spread = [6, 5, 4, 5][k];   // عرض الجناح
      const lift = [0, 1, 2, 1][k];     // الجناح بيعلى لما يرفرف
      const y0 = 4 - lift;
      // الجناح العلوي: ٣ صفوف بتتوسع
      ctx.fillStyle = '#41a6f6';
      [2, 4, spread].forEach((w, i) => {
        ctx.fillRect(10 - w, y0 + i, w, 1);
        ctx.fillRect(13, y0 + i, w, 1);
      });
      // الجناح السفلي: ٣ صفوف بتضيق
      ctx.fillStyle = '#9be7ff';
      [spread - 1, spread - 2, 2].forEach((w, i) => {
        ctx.fillRect(10 - w, 7 + i, w, 1);
        ctx.fillRect(13, 7 + i, w, 1);
      });
      // بقع على الجناح العلوي
      ctx.fillStyle = '#fee761';
      ctx.fillRect(10 - spread + 1, y0 + 1, 2, 1);
      ctx.fillRect(13 + spread - 3, y0 + 1, 2, 1);
      // الجسم والرأس والقرون
      ctx.fillStyle = '#29366f';
      ctx.fillRect(11, 5, 2, 6);
      ctx.fillRect(9, 1, 1, 1); ctx.fillRect(10, 2, 1, 1);
      ctx.fillRect(14, 1, 1, 1); ctx.fillRect(13, 2, 1, 1);
      ctx.fillStyle = '#3b5dc9'; ctx.fillRect(11, 3, 2, 2);
      ctx.fillStyle = '#fff'; ctx.fillRect(11, 3, 1, 1);
    }},
    { name: 'علم بيترفرف (٦ فريمات)', w: 24, h: 16, frames: 6, draw: (ctx, fi) => {
      // سارية
      ctx.fillStyle = '#94b0c2'; ctx.fillRect(3, 1, 1, 15);
      ctx.fillStyle = '#566c86'; ctx.fillRect(2, 14, 3, 2);
      ctx.fillStyle = '#fee761'; ctx.fillRect(3, 0, 1, 1);
      // العلم: ٣ شرايط بتموج
      const ph0 = (fi % 6) * (Math.PI / 3);
      for (let x = 0; x < 15; x++) {
        const dy = Math.round(Math.sin(x / 15 * Math.PI * 2 + ph0) * 1.5);
        const band = x < 5 ? '#e43b44' : x < 10 ? '#f4f4f4' : '#1a1c2c';
        ctx.fillStyle = band;
        ctx.fillRect(5 + x, 3 + dy, 1, 6);
      }
      const dyc = Math.round(Math.sin(10 / 15 * Math.PI * 2 + ph0) * 1.5);
      ctx.fillStyle = '#c09300'; ctx.fillRect(12, 5 + dyc, 2, 2);
    }},
    { name: 'بالون بيطير (٤ فريمات)', w: 24, h: 24, frames: 4, draw: (ctx, fi) => {
      const k = fi % 4;
      const y = [12, 9, 6, 9][k];
      const dx = [0, 1, 0, -1][k];
      ctx.fillStyle = '#e43b44';
      ctx.fillRect(9 + dx, y, 6, 1);
      ctx.fillRect(8 + dx, y + 1, 8, 4);
      ctx.fillRect(9 + dx, y + 5, 6, 1);
      ctx.fillRect(10 + dx, y + 6, 4, 1);
      ctx.fillStyle = '#f77622'; ctx.fillRect(10 + dx, y + 2, 2, 3);
      ctx.fillStyle = '#fff'; ctx.fillRect(10 + dx, y + 2, 1, 1);
      ctx.fillStyle = '#c8b89a';
      ctx.fillRect(10 + dx, y + 7, 1, 2); ctx.fillRect(13 + dx, y + 7, 1, 2);
      ctx.fillStyle = '#7a5c3e'; ctx.fillRect(10 + dx, y + 9, 4, 2);
      ctx.fillStyle = '#5d4037'; ctx.fillRect(10 + dx, y + 9, 4, 1);
    }},
    { name: 'شمس بتشرق (٤ فريمات)', w: 32, h: 32, frames: 4, draw: (ctx, fi) => {
      const skies = ['#1c2452', '#3b5dc9', '#6b4fa8', '#b13e53'];
      ctx.fillStyle = skies[fi % 4]; ctx.fillRect(0, 0, 32, 32);
      const sy = [24, 19, 14, 9][fi % 4], ray = [1, 2, 3, 4][fi % 4];
      ctx.fillStyle = '#feae34';
      ctx.fillRect(11, sy, 10, 10);                                   // قرص الشمس
      ctx.fillRect(15, sy - ray - 2, 2, ray); ctx.fillRect(15, sy + 12, 2, ray);
      ctx.fillRect(11 - ray - 2, sy + 4, ray, 2); ctx.fillRect(21 + 2, sy + 4, ray, 2);
      ctx.fillStyle = '#fee761'; ctx.fillRect(13, sy + 2, 6, 6);      // قلب الشمس
      ctx.fillStyle = '#257179'; ctx.fillRect(0, 26, 32, 6);          // بحر
      ctx.fillStyle = '#38b764';
      const off = (fi % 4) * 2;
      ctx.fillRect((off) % 32, 27, 4, 1); ctx.fillRect((8 + off) % 32, 27, 4, 1);
      ctx.fillRect((2 + off) % 32, 30, 4, 1); ctx.fillRect((14 + off) % 32, 30, 4, 1);
    }},
    { name: 'موج البحر (٤ فريمات)', w: 32, h: 16, frames: 4, draw: (ctx, fi) => {
      ctx.fillStyle = '#257179'; ctx.fillRect(0, 0, 32, 16);
      const f = fi % 4;
      for (let row = 0; row < 4; row++) {
        const off = ((f + row) % 4) * 4;
        ctx.fillStyle = row % 2 ? '#38b764' : '#94b0c2';
        for (let x = 0; x < 32; x += 16) ctx.fillRect((x + off) % 32, row * 4 + 2, 6, 1);
        ctx.fillStyle = '#1a4a52';
        for (let x = 0; x < 32; x += 16) ctx.fillRect((x + off + 8) % 32, row * 4 + 4, 5, 1);
      }
    }},
    { name: 'دخان بيتصاعد (٤ فريمات)', w: 16, h: 24, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      for (let k = 0; k < 3; k++) {
        const y = 21 - k * 6 - f, r = 2 + k, dx = [0, 1, -1, 1][(f + k) % 4];
        ctx.fillStyle = ['#c0cbdc', '#94b0c2', '#566c86'][k];
        ctx.fillRect(8 - r + dx, y, r * 2, 2);
        ctx.fillRect(9 - r + dx, y - 2, r * 2 - 2, 2);
        ctx.fillRect(7 - r + dx, y + 2, 2, 2);
      }
    }},
    { name: 'قطة بتحرك ديلها (٤ فريمات)', w: 16, h: 16, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      ctx.fillStyle = '#f77622';
      ctx.fillRect(3, 7, 9, 6);                                       // الجسم
      ctx.fillRect(4, 4, 6, 4);                                       // الراس
      ctx.fillRect(4, 2, 2, 2); ctx.fillRect(9, 2, 2, 2);             // الودان
      ctx.fillStyle = '#feae34'; ctx.fillRect(5, 5, 4, 3);            // الوش
      ctx.fillStyle = '#29366f'; ctx.fillRect(5, 5, 1, 1); ctx.fillRect(8, 5, 1, 1);
      ctx.fillStyle = '#b13e53'; ctx.fillRect(6, 7, 2, 1);            // البوز
      ctx.fillRect(4, 13, 2, 2); ctx.fillRect(9, 13, 2, 2);           // الارجل
      const tails = [[11, 10], [12, 9], [13, 8], [12, 11]][f];
      ctx.fillStyle = '#f77622';
      ctx.fillRect(tails[0], tails[1], 1, 4);
      ctx.fillRect(tails[0] + 1, tails[1] - 1, 1, 2);
    }},
    { name: 'صاروخ بيطير (٤ فريمات)', w: 16, h: 24, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      ctx.fillStyle = '#94b0c2'; ctx.fillRect(6, 4, 4, 10);           // الجسم
      ctx.fillRect(7, 2, 2, 2);                                       // الراس
      ctx.fillStyle = '#fee761'; ctx.fillRect(7, 3, 2, 1);            // لمعة
      ctx.fillStyle = '#e43b44'; ctx.fillRect(6, 6, 4, 2);            // شريط
      ctx.fillStyle = '#3b5dc9'; ctx.fillRect(4, 12, 2, 4); ctx.fillRect(10, 12, 2, 4); // اجنحة
      const flames = [[3, '#feae34'], [5, '#f77622'], [4, '#e43b44'], [6, '#fee761']][f];
      ctx.fillStyle = flames[1];
      ctx.fillRect(6, 14, 4, flames[0]);
      ctx.fillRect(7, 14 + flames[0], 2, 2);
    }},
    { name: 'برق (٣ فريمات)', w: 32, h: 32, frames: 3, draw: (ctx, fi) => {
      const f = fi % 3;
      ctx.fillStyle = f !== 2 ? '#29366f' : '#1a1c2c';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#3b5dc9';
      ctx.fillRect(2, 4, 10, 4); ctx.fillRect(8, 2, 14, 5); ctx.fillRect(20, 5, 10, 4);
      ctx.fillStyle = '#566c86';
      ctx.fillRect(4, 7, 8, 2); ctx.fillRect(22, 8, 6, 2);
      if (f === 2) return;
      const bright = f === 0;
      ctx.fillStyle = bright ? '#fee761' : '#feae34';
      ctx.fillRect(15, 10, 3, 4);
      ctx.fillRect(13, 14, 3, 4);
      ctx.fillRect(16, 14, 3, 4);
      ctx.fillRect(12, 18, 4, 4);
      ctx.fillRect(10, 22, 3, 4);
      if (bright) { ctx.fillStyle = '#fff'; ctx.fillRect(15, 11, 1, 3); }
    }},
    { name: 'زهرة بتتفتح (٤ فريمات)', w: 16, h: 16, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      ctx.fillStyle = '#3e8948'; ctx.fillRect(7, 9, 2, 7);
      ctx.fillRect(4, 11, 3, 2); ctx.fillRect(9, 12, 3, 2);
      const r = [1, 2, 3, 4][f];
      ctx.fillStyle = '#e43b44';
      ctx.fillRect(8 - r, 6, r, r); ctx.fillRect(8, 6, r, r);
      ctx.fillRect(8 - r, 6 - r, r, r); ctx.fillRect(8, 6 - r, r, r);
      ctx.fillRect(8 - r, 7, r, r - 1); ctx.fillRect(8, 7, r, r - 1);
      ctx.fillStyle = f === 3 ? '#fee761' : '#f77622';
      ctx.fillRect(7, 5, 2, 2);
    }},
    { name: 'سيف بيلمع (٤ فريمات)', w: 16, h: 16, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      ctx.fillStyle = '#c0cbdc';
      ctx.fillRect(4, 3, 2, 9); ctx.fillRect(3, 4, 2, 7);
      ctx.fillStyle = '#fff'; ctx.fillRect(4, 3, 1, 8);
      ctx.fillStyle = '#7a4b2a'; ctx.fillRect(3, 12, 4, 3);
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(2, 11, 6, 1);
      ctx.fillStyle = '#94b0c2'; ctx.fillRect(3, 15, 4, 1);
      const spots = [[4, 4], [4, 6], [4, 8], [4, 10]][f];
      ctx.fillStyle = '#fee761'; ctx.fillRect(spots[0], spots[1], 2, 2);
      ctx.fillStyle = '#fff'; ctx.fillRect(spots[0], spots[1], 1, 1);
    }},
    { name: 'شخصية بتقفز (٤ فريمات)', w: 16, h: 24, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      const lift = [0, 3, 5, 2][f];          // ارتفاع الجسم في كل فريم
      const tuck = [0, 1, 2, 1][f];          // ضم الرجلين
      const y0 = 8 - lift;
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(6, y0, 5, 5);                 // رأس
      ctx.fillStyle = '#000'; ctx.fillRect(7, y0 + 2, 1, 1); ctx.fillRect(9, y0 + 2, 1, 1);
      ctx.fillStyle = '#e43b44'; ctx.fillRect(5, y0 + 5, 7, 6);             // جسم
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(3, y0 + 5 - (f === 2 ? 3 : 0), 2, 5);  // ذراع
      ctx.fillRect(12, y0 + 5 - (f === 2 ? 3 : 0), 2, 5);
      ctx.fillStyle = '#29366f';
      ctx.fillRect(5, y0 + 11, 3, 5 - tuck); ctx.fillRect(9, y0 + 11, 3, 5 - tuck);  // رجلين
      ctx.fillRect(4 - tuck, y0 + 16 - tuck, 4, 2); ctx.fillRect(9, y0 + 16 - tuck, 4, 2); // قدمين
      // ظل على الأرض بيصغر وقت القفزة
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(4 + f, 22, 8 - f * 2, 1);
    }},
    { name: 'صندوق كنز (٤ فريمات)', w: 16, h: 16, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      ctx.fillStyle = '#7a4b2a'; ctx.fillRect(2, 7, 12, 8);          // جسم الصندوق
      ctx.fillStyle = '#5a3520'; ctx.fillRect(2, 12, 12, 1);
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(2, 10, 12, 1);         // حزام
      ctx.fillRect(7, 7, 2, 8);                                      // قفل
      // الغطاء: مقفول → مفتوح
      const lidY = [4, 2, 0, 0][f];
      const lidH = [3, 3, 3, 3][f];
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(2, lidY, 12, lidH);
      ctx.fillStyle = '#f4d58d'; ctx.fillRect(2, lidY + 1, 12, 1);
      if (f >= 1) { // كنز بيلمع من جوه
        ctx.fillStyle = '#fee761'; ctx.fillRect(4, 7 - (f === 2 ? 1 : 0), 8, 1);
      }
      if (f >= 2) { ctx.fillStyle = '#fff'; ctx.fillRect(6, 3, 2, 2); ctx.fillRect(10, 2, 1, 1); }
    }},
    { name: 'ساعة رملية (٤ فريمات)', w: 16, h: 16, frames: 4, draw: (ctx, fi) => {
      const f = fi % 4;
      ctx.fillStyle = '#94b0c2';
      ctx.fillRect(3, 1, 10, 1); ctx.fillRect(3, 14, 10, 1);         // قاعدة وفوق
      ctx.fillRect(4, 2, 1, 12); ctx.fillRect(11, 2, 1, 12);         // قوائم
      // الرمل العلوي (مثلث بيضيق لتحت) بيقل، والسفلي (مثلث بيوسع) بيزيد
      const topRows = 4 - f, botRows = 1 + f;
      ctx.fillStyle = '#fee761';
      for (let r = 0; r < topRows; r++) {
        const wRow = Math.max(1, 6 - r * 2);
        ctx.fillRect(8 - Math.ceil(wRow / 2), 2 + r, wRow, 1);
      }
      for (let r = 0; r < botRows; r++) {
        const wRow = Math.max(1, 2 + r * 2);
        ctx.fillRect(8 - Math.ceil(wRow / 2), 13 - botRows + 1 + r, wRow, 1);
      }
      ctx.fillRect(7, 5, 2, 5);                                      // الخيط النازل
      if (f === 3) { ctx.fillStyle = '#fff'; ctx.fillRect(7, 6, 1, 1); }
    }},
  ];

  function templatesDialog(firstRun) {
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-templates"></use></svg> ${firstRun ? 'ابدأ بحاجة' : 'قوالب جاهزة'}</h2>
      <p style="font-size:13px;color:var(--muted);margin-bottom:10px">ابدأ من قالب وعدّل عليه بحرية. اختيار قالب يبدأ مشروعًا جديدًا.</p>
      <div class="mbtns tpl-acts">
        <button class="mbtn" id="tpl-empty">كانفس فاضي</button>
      </div>
      <div class="templates-grid" id="tpl-grid"></div>
`);
    const grid = document.getElementById('tpl-grid');
    const animatedCards = [];
    const loadT = (t, animate) => {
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
      if (animate && nf === 1) {   // «شوفها بتتحرك»: فريم تاني بنسخة مزحزحة شوية
        const layers = M.frame().layers.map(l => M.makeLayer(l.name, t.w, t.h));
        M.state.frames.push({ layers });
        M.state.activeFrame = 1; M.state.activeLayer = 0;
        const c = M.frame().layers[0].canvas.getContext('2d');
        c.save(); c.translate(1, -1); t.draw(c, 0); c.restore();
        M.state.activeFrame = 0;
      }
      M.renderAll();
      closeModal();
      if (animate) { M.toast('شوفها بتتحرك — الفريم التاني جاهز'); if (M.togglePlay && !M.playing) M.togglePlay(); }
      else M.toast('قالب "' + t.name + '" جاهز للتعديل');
    };
    (firstRun ? TEMPLATES.slice(0, 6) : TEMPLATES).forEach(t => {
      const card = document.createElement('div');
      card.className = 'tpl-card';
      const c = document.createElement('canvas');
      c.width = t.w; c.height = t.h;
      t.draw(c.getContext('2d'), 0);
      // جولة 85: الاسم في سطر، وشارة «٤ فريمات» في سطر تحته كامل — مفيش قوس بيتكسر ولا رقم بيتفصل
      const meta = document.createElement('div');
      meta.className = 'tpl-meta';
      const s = document.createElement('span');
      s.className = 'tpl-name';
      const mm = t.name.match(/^(.*?)\s*\((.+)\)\s*$/);
      s.textContent = mm ? mm[1] : t.name;
      meta.appendChild(s);
      const badge = document.createElement('span');
      badge.className = 'tpl-badge';
      badge.textContent = mm ? mm[2] : '';
      if (!mm) badge.classList.add('tpl-badge-empty');
      meta.appendChild(badge);
      const mv = document.createElement('button');
      mv.className = 'tpl-play';
      mv.type = 'button';
      mv.setAttribute('aria-label', 'شوفها بتتحرك');
      mv.title = 'شوفها بتتحرك';
      mv.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-play"></use></svg>';
      // جولة 157: الـ▶ بقى في ركن الصورة تحت — مش فوق راس الشخصية
      const img = document.createElement('div');
      img.className = 'tpl-img';
      img.append(c, mv);
      const tap = document.createElement('div');
      tap.className = 'tpl-tap';
      tap.append(img, meta);
      card.append(tap);
      if ((t.frames || 1) > 1) animatedCards.push({ c, t });
      tap.onclick = () => loadT(t, false);
      mv.onclick = ev => { ev.stopPropagation(); loadT(t, true); };
      grid.appendChild(card);
    });
    $('tpl-empty').onclick = () => { M.newProject(32, 32, 'بدون عنوان'); M.renderAll(); closeModal(); M.toast('كانفس فاضي — ارسم براحتك'); };
    // جولة 79: القوالب المتحركة بتتحرك في المعرض نفسه عشان المستخدم يشوف الحركة قبل ما يختار
    if (animatedCards.length) {
      let fi = 0, last = 0;
      const tick = now => {
        if (!document.getElementById('tpl-grid')) return;
        if (now - last > 240) {
          last = now; fi++;
          animatedCards.forEach(a => {
            const cx = a.c.getContext('2d');
            cx.clearRect(0, 0, a.c.width, a.c.height);
            a.t.draw(cx, fi % a.t.frames);
          });
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // ---------- المعرض ----------
  function galleryList() {
    try { return JSON.parse(localStorage.getItem('marsama:gallery') || '[]'); }
    catch (e) { return []; }
  }
  function gallerySaveList(l) { localStorage.setItem('marsama:gallery', JSON.stringify(l)); }

  M.saveToGallery = function (opts) {
    const silent = !!(opts && opts.silent);
    if (!silent && M.buzz) M.buzz(18);
    if (!silent && M.sfx) M.sfx('save');
    const list = galleryList();
    const thumb = flatCanvas(M.state.activeFrame, 4, true).toDataURL('image/png');
    const item = {
      id: 'g' + Date.now().toString(36),
      name: M.state.name, date: Date.now(),
      w: M.state.w, h: M.state.h, frames: M.state.frames.length,
      demo: (M.isDemo && M.isDemo()) ? 1 : 0,
      thumb, data: M.serialize(),
    };
    const ix = list.findIndex(g => g.name === M.state.name);
    if (ix >= 0) { item.id = list[ix].id; list[ix] = item; }
    else list.unshift(item);
    while (list.length > 40) list.pop();
    try { gallerySaveList(list); } catch (e) { list.shift(); gallerySaveList(list); }
    if (!silent) M.toast('حُفظ "' + item.name + '" في المعرض');
  };

  function galleryDialog() {
    const list = galleryList();
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-gallery"></use></svg> معرض أعمالك</h2>
      ${list.length ? '<div class="gallery-grid" id="g-grid"></div>' : '<div class="empty-note">المعرض فارغ — احفظ أول رسمة بزر <svg class="ic" aria-hidden="true"><use href="#i-save"></use></svg> حفظ</div>'}
      <div class="mbtns">
        <button class="mbtn" id="g-import"><svg class="ic" aria-hidden="true"><use href="#i-upload"></use></svg> استيراد مشروع</button>
        <button class="mbtn" id="g-close">إغلاق</button>
      </div>
      <input type="file" id="g-file" accept=".json" class="hidden">`);
    // جولة 129: المشروع المفتوح من المعرض بياخد علم «مثال» صح — وشارة الحفظ بتتمسح
    const markDemo = it => {
      const d = !!(it && (it.demo || it.name === 'كرة بتتنطط'));
      try { if (d) localStorage.setItem('marsama:isDemo', '1'); else localStorage.removeItem('marsama:isDemo'); } catch (e) {}
      if (M.paintSaveState) M.paintSaveState(d ? 'demo' : 'clear');
      return d;
    };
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
        new Date(item.date).toLocaleDateString('ar-EG') + ' — ' + M.ltr(item.w + '×' + item.h) +
        (item.frames > 1 ? ' — ' + item.frames + ' فريم' : '');
      const btns = document.createElement('div');
      btns.className = 'g-btns';
      const open = document.createElement('button'); open.textContent = 'فتح';
      const png = document.createElement('button'); png.textContent = 'PNG';
      const del = document.createElement('button'); del.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-trash"></use></svg>';
      open.onclick = ev => {
        ev.stopPropagation();
        markDemo(item);
        M.deserialize(JSON.parse(JSON.stringify(item.data)));
        M.renderAll(); closeModal();
        M.toast('فُتح "' + item.name + '"');
      };
      png.onclick = ev => {
        ev.stopPropagation();
        markDemo(item);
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
          markDemo(null);
          M.deserialize(obj); M.renderAll(); closeModal();
          M.toast('تم استيراد المشروع');
        } catch (e) { M.toast('ملف غير صالح'); }
      };
      r.readAsText(f);
    };
  }

  // ---------- أدوات إضافية ----------
  function toolsDialog() {
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-tools"></use></svg> أدوات إضافية</h2>
      <div class="export-list">
        <button class="export-item" id="tl-import"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-image"></use></svg></span><span class="et"><b>استيراد صورة وتحويلها لبكسل</b><span>حوّل أي صورة من جهازك لبكسل آرت على مقاس لوحتك</span></span></button>
        <button class="export-item" id="tl-paste"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-clipboard"></use></svg></span><span class="et"><b>لصق صورة من الحافظة</b><span>أو اضغط Ctrl+V في أي وقت — تتحول لبكسل آرت</span></span></button>
        <button class="export-item" id="tl-extract"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-target"></use></svg></span><span class="et"><b>استخراج لوحة ألوان من صورة</b><span>ارفع أي صورة وخد أجمل ألوانها لوحة جاهزة للرسم</span></span></button>
        <button class="export-item" id="tl-resize"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-resize"></use></svg></span><span class="et"><b>تغيير حجم اللوحة</b><span>قص/توسيع أو تكبير/تصغير الرسم كله</span></span></button>
        <button class="export-item" id="tl-flipx"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-flipx"></use></svg></span><span class="et"><b>قلب الطبقة أفقيًا</b><span>مرآة يمين/شمال</span></span></button>
        <button class="export-item" id="tl-flipy"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-flipy"></use></svg></span><span class="et"><b>قلب الطبقة رأسيًا</b><span>مرآة فوق/تحت</span></span></button>
        <button class="export-item" id="tl-rot"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-rot"></use></svg></span><span class="et"><b>تدوير الطبقة 90°</b><span>اللوحة لازم تكون مربعة عشان الشكل يفضل مظبوط</span></span></button>
        <button class="export-item" id="tl-replace"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg></span><span class="et"><b>استبدال لون</b><span>غيّر كل بكسل من لون للون الحالي في الطبقة</span></span></button>
        <button class="export-item" id="tl-invert"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-invert"></use></svg></span><span class="et"><b>عكس ألوان الطبقة</b><span>كل لون يتحول لمتممه — الشفاف لا يتأثر</span></span></button>
        <button class="export-item" id="tl-gray"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-shade"></use></svg></span><span class="et"><b>تدرج رمادي للطبقة</b><span>حوّل الطبقة لأبيض وأسود بإضاءة طبيعية</span></span></button>
        <button class="export-item" id="tl-history"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-clock"></use></svg></span><span class="et"><b>سجل التراجع</b><span>كل خطواتك الأخيرة — ارجع لأي نقطة بضغطة</span></span></button>
        <button class="export-item" id="tl-stats"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-chart"></use></svg></span><span class="et"><b>إحصائيات المشروع</b><span>بكسلات مرسومة، ألوان مستخدمة، وتفصيل لكل طبقة</span></span></button>
        <button class="export-item" id="tl-trim"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-scissors"></use></svg></span><span class="et"><b>اقتصاص حول الرسم</b><span>يشيل الحواف الفاضية ويصغّر اللوحة على قد المحتوى — لكل الفريمات والطبقات</span></span></button>
        <button class="export-item" id="tl-clear"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-broom"></use></svg></span><span class="et"><b>مسح الطبقة الحالية</b><span>يمسح كل اللي على الطبقة (يتحفظ في التراجع)</span></span></button>
        <button class="export-item" id="tl-grad"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-gradient"></use></svg></span><span class="et"><b>لون التدرج الثاني</b><span>التدرج (A) يمتد من لونك الحالي لهذا اللون</span></span></button>
        <button class="export-item" id="tl-autoshade"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-shade"></use></svg></span><span class="et"><b>ظل تلقائي</b><span>يغمّق حواف الشكل السفلية على طبقة منفصلة اسمها «ظل» — تقدر تخفيها أو تمسحها</span></span></button>
        <button class="export-item" id="tl-autoshade-all"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-film"></use></svg></span><span class="et"><b>ظل تلقائي لكل الفريمات</b><span>نفس الظل على كل الفريمات مرة واحدة — طبقة «ظل» لكل فريم، وتراجع واحد يرجّع الكل</span></span></button>
        <button class="export-item" id="tl-pal-export"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg></span><span class="et"><b>تصدير لوحة الألوان المخصصة</b><span>ملف JSON فيه ألوانك — تشاركه أو تحتفظ بيه</span></span></button>
        <button class="export-item" id="tl-pal-import"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-new"></use></svg></span><span class="et"><b>استيراد لوحة ألوان</b><span>اختار ملف JSON وضيف ألوانه للوحة «مخصصة»</span></span></button>
        <button class="export-item" id="tl-ref"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-pin"></use></svg></span><span class="et"><b>صورة مرجعية</b><span>ثبّت صورة تحت اللوحة ترسم عليها زي الكالك — لا تدخل في التصدير</span></span></button>
      </div>
      <div class="mbtns"><button class="mbtn" id="tl-close">إغلاق</button></div>
      <input type="file" id="tl-file" accept="image/*" class="hidden">
      <input type="file" id="tl-palfile" accept="image/*" class="hidden">
      <input type="file" id="tl-paljson" accept="application/json,.json" class="hidden">`);
    $('tl-close').onclick = closeModal;
    $('tl-grad').onclick = () => {
      openModal(`
        <h2><svg class="ic" aria-hidden="true"><use href="#i-gradient"></use></svg> لون التدرج الثاني</h2>
        <p style="font-size:13px;color:var(--muted);line-height:1.9">أداة التدرج (A) بتمتلئ من اللون الحالي للون ده بنمط منقّط. اسحب خطًا على اللوحة والاتجاه يحدد مسار التدرج.</p>
        <div class="mrow"><label>اللون الثاني</label><input type="color" id="gc2" value="${M.gradColor2 || '#ffffff'}" style="width:64px;height:36px;border:none;background:none"></div>
        <div class="mbtns">
          <button class="mbtn" id="gc-cancel">إلغاء</button>
          <button class="mbtn primary" id="gc-ok">تم</button>
        </div>`);
      $('gc-ok').onclick = () => { M.gradColor2 = $('gc2').value; M.toast('لون التدرج الثاني اتحدّث'); closeModal(); };
      $('gc-cancel').onclick = closeModal;
    };
    $('tl-autoshade').onclick = () => { closeModal(); M.autoShade(); };
    $('tl-autoshade-all').onclick = () => { closeModal(); M.autoShadeAllFrames(); };
    $('tl-pal-export').onclick = () => { M.exportCustomPalette(); };
    $('tl-pal-import').onclick = () => $('tl-paljson').click();
    $('tl-paljson').onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { M.importCustomPalette(String(r.result || '')); closeModal(); };
      r.readAsText(f);
    };
    $('tl-ref').onclick = refImageDialog;
    // استخراج لوحة ألوان من صورة
    $('tl-extract').onclick = () => $('tl-palfile').click();
    $('tl-palfile').onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => {
        // نصغّر الصورة لتقليل الضوضاء ثم نجمّع الألوان المتقاربة
        const tw = 24, th = Math.max(1, Math.round(24 * img.height / img.width));
        const tmp = document.createElement('canvas');
        tmp.width = tw; tmp.height = th;
        const tctx = tmp.getContext('2d');
        tctx.drawImage(img, 0, 0, tw, th);
        const d = tctx.getImageData(0, 0, tw, th).data;
        const buckets = new Map();
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          const r = Math.round(d[i] / 24) * 24, g = Math.round(d[i + 1] / 24) * 24, b = Math.round(d[i + 2] / 24) * 24;
          const key = [r, g, b].map(v => Math.min(255, v).toString(16).padStart(2, '0')).join('');
          buckets.set(key, (buckets.get(key) || 0) + 1);
        }
        const colors = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k]) => '#' + k);
        if (!colors.length) { M.toast('لم أجد ألوانًا واضحة في الصورة'); return; }
        if (!M.PALETTES['مخصصة']) M.PALETTES['مخصصة'] = [];
        colors.forEach(c => { if (!M.PALETTES['مخصصة'].includes(c)) M.PALETTES['مخصصة'].push(c); });
        M.setPalette('مخصصة');
        M.rebuildPaletteSelect('مخصصة');
        M.saveCustomPalette();
        closeModal();
        M.toast('استُخرجت ' + colors.length + ' لونًا من الصورة إلى لوحة «مخصصة»');
      };
      img.src = URL.createObjectURL(f);
      ev.target.value = '';
    };
    $('tl-trim').onclick = () => {
      const s = M.state;
      let x0 = s.w, y0 = s.h, x1 = -1, y1 = -1;
      s.frames.forEach(f => f.layers.forEach(l => {
        const d = l.canvas.getContext('2d').getImageData(0, 0, s.w, s.h).data;
        for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
          if (d[(y * s.w + x) * 4 + 3]) {
            if (x < x0) x0 = x; if (x > x1) x1 = x;
            if (y < y0) y0 = y; if (y > y1) y1 = y;
          }
        }
      }));
      if (x1 < 0) { M.toast('الرسمة فاضية — مفيش حاجة تتقص حواليها'); return; }
      const nw = x1 - x0 + 1, nh = y1 - y0 + 1;
      if (nw === s.w && nh === s.h) { M.toast('الرسم واصل للحواف بالفعل'); return; }
      M.pushUndo({ label: 'اقتصاص حول الرسم', type: 'project', data: M.serialize() });
      s.frames.forEach(f => f.layers.forEach(l => {
        const nc = document.createElement('canvas');
        nc.width = nw; nc.height = nh;
        nc.getContext('2d').drawImage(l.canvas, -x0, -y0);
        l.canvas = nc;
      }));
      s.w = nw; s.h = nh;
      M.sel = null; M.fitZoom(); M.renderAll();
      closeModal();
      M.toast('اتقصّت اللوحة على ' + M.ltr(nw + '×' + nh) + ' — Ctrl+Z للتراجع');
    };
    $('tl-history').onclick = () => {
      const label = e => e.label ? (e.type === 'project' ? '<svg class="ic" aria-hidden="true"><use href="#i-hammer"></use></svg> ' : '<svg class="ic" aria-hidden="true"><use href="#i-brush"></use></svg> ') + e.label
        : e.type === 'project' ? '<svg class="ic" aria-hidden="true"><use href="#i-hammer"></use></svg> تغيير هيكلي (حجم/طبقات/فريمات)'
        : e.type === 'pixels' ? '<svg class="ic" aria-hidden="true"><use href="#i-brush"></use></svg> رسم/تعديل بكسلات' : '• ' + e.type;
      const rows = M.undoStack.map((e, i) =>
        `<button class="export-item hist-row" data-i="${i}"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-image"></use></svg></span><span class="et"><b>${label(e)}</b></span></button>`).reverse().join('');
      openModal(`
        <h2><svg class="ic" aria-hidden="true"><use href="#i-clock"></use></svg> سجل التراجع</h2>
        <p style="font-size:13px;color:var(--muted);margin-bottom:8px">${M.undoStack.length ? 'الأحدث فوق — اضغط أي خطوة للرجوع لما قبلها' : 'لا توجد خطوات بعد — ارسم حاجة الأول'}</p>
        <div class="export-list" style="max-height:320px;overflow:auto">${rows}</div>
        <div class="mbtns"><button class="mbtn" id="hist-close">إغلاق</button></div>`);
      $('hist-close').onclick = closeModal;
      document.querySelectorAll('.hist-row').forEach(b => {
        b.onclick = () => {
          const target = +b.dataset.i; // ارجع حتى يصير طول المكدس = target
          let n = 0;
          while (M.undoStack.length > target && n < 100) { M.undo(); n++; }
          closeModal();
          M.toast('رجعنا ' + n + ' خطوة');
        };
      });
    };
    $('tl-stats').onclick = () => {
      const s = M.state, total = s.w * s.h;
      const perLayer = M.frame().layers.map(l => {
        const d = l.canvas.getContext('2d').getImageData(0, 0, s.w, s.h).data;
        let n = 0; const colors = new Map();
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 0) {
            n++;
            const key = ((d[i] << 24) | (d[i + 1] << 16) | (d[i + 2] << 8) | d[i + 3]) >>> 0;
            colors.set(key, (colors.get(key) || 0) + 1);
          }
        }
        return { name: l.name, visible: l.visible, pixels: n, colors };
      });
      // دمج ألوان الفريم الحالي عبر كل الطبقات
      const merged = new Map();
      perLayer.forEach(pl => pl.colors.forEach((cnt, key) => merged.set(key, (merged.get(key) || 0) + cnt)));
      const drawn = perLayer.reduce((a, pl) => a + pl.pixels, 0);
      let topKey = null, topCnt = 0;
      merged.forEach((cnt, key) => { if (cnt > topCnt) { topCnt = cnt; topKey = key; } });
      const hex = k => '#' + [(k >>> 24) & 255, (k >>> 16) & 255, (k >>> 8) & 255].map(v => v.toString(16).padStart(2, '0')).join('');
      // مجموع البكسلات المرسومة في المشروع كله (كل الفريمات)
      let projectDrawn = 0;
      s.frames.forEach(f => f.layers.forEach(l => {
        const d = l.canvas.getContext('2d').getImageData(0, 0, s.w, s.h).data;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) projectDrawn++;
      }));
      const pct = drawn ? Math.round(drawn / total * 100) : 0;
      const L = M.ltr;
      const layerRows = perLayer.map((pl, i) =>
        `<div class="stat-row" data-test="stat-layer"><span>${pl.visible ? '<svg class="ic" aria-hidden="true"><use href="#i-eye"></use></svg>' : '<svg class="ic" aria-hidden="true"><use href="#i-eye-off"></use></svg>'} ${pl.name}</span><b>${L(pl.pixels.toLocaleString('en-US'))} <span class="stat-dim">(${L(Math.round(pl.pixels / total * 100) + '%')})</span></b></div>`
      ).join('');
      openModal(`
        <h2><svg class="ic" aria-hidden="true"><use href="#i-chart"></use></svg> إحصائيات المشروع</h2>
        <div class="stat-grid">
          <div class="stat-box"><b id="stat-size">${L(s.w + '×' + s.h)}</b><span>مقاس اللوحة</span></div>
          <div class="stat-box"><b>${L(String(s.frames.length))}</b><span>${s.frames.length > 2 ? 'فريمات' : 'فريم'}</span></div>
          <div class="stat-box"><b>${L(String(M.frame().layers.length))}</b><span>طبقات</span></div>
          <div class="stat-box"><b id="stat-drawn">${L(drawn.toLocaleString('en-US'))}</b><span>بكسل مرسوم بالفريم (${L(pct + '%')})</span></div>
          <div class="stat-box"><b id="stat-colors">${L(String(merged.size))}</b><span>لون مستخدم</span></div>
          <div class="stat-box"><b id="stat-top">${topKey == null ? '—' : `<span class="stat-sw" style="background:${hex(topKey)}"></span> ${L(hex(topKey))}`}</b><span>أكثر لون (${L(topCnt.toLocaleString('en-US'))} بكسل)</span></div>
        </div>
        <p style="font-size:13px;color:var(--muted);margin:10px 0 4px">إجمالي المرسوم في المشروع كله: <b id="stat-project">${L(projectDrawn.toLocaleString('en-US'))}</b> بكسل عبر ${L(String(s.frames.length))} ${s.frames.length > 2 ? 'فريمات' : 'فريم'}</p>
        <div class="stat-layers">${layerRows}</div>
        <div class="mbtns"><button class="mbtn" id="stats-close">إغلاق</button></div>`);
      $('stats-close').onclick = closeModal;
    };
    const effectLayer = (fn, label) => {
      const s = M.state, ctx = M.layer().canvas.getContext('2d');
      const before = ctx.getImageData(0, 0, s.w, s.h);
      const img = ctx.getImageData(0, 0, s.w, s.h), d = img.data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) fn(d, i);
      ctx.putImageData(img, 0, 0);
      M.pushUndo({ label, type: 'pixels', f: s.activeFrame, l: s.activeLayer, before });
      M.renderAll();
      closeModal();
      M.toast(label + ' — Ctrl+Z للتراجع');
    };
    $('tl-invert').onclick = () => effectLayer((d, i) => { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }, 'اتعكست ألوان الطبقة');
    $('tl-gray').onclick = () => effectLayer((d, i) => { const g = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114); d[i] = d[i + 1] = d[i + 2] = g; }, 'الطبقة بقت تدرج رمادي');
    $('tl-clear').onclick = () => {
      const s = M.state, ctx = M.layer().canvas.getContext('2d');
      const before = ctx.getImageData(0, 0, s.w, s.h);
      ctx.clearRect(0, 0, s.w, s.h);
      M.pushUndo({ label: 'مسح الطبقة', type: 'pixels', f: s.activeFrame, l: s.activeLayer, before });
      M.renderAll();
      closeModal();
      M.toast('اتمسحت الطبقة');
    };
    $('tl-flipx').onclick = () => { transformLayer('x'); closeModal(); };
    $('tl-flipy').onclick = () => { transformLayer('y'); closeModal(); };
    $('tl-rot').onclick = () => { transformLayer('rot'); closeModal(); };
    $('tl-replace').onclick = replaceColorDialog;
    $('tl-resize').onclick = resizeDialog;

    function transformLayer(mode) {
      const s = M.state, l = M.layer();
      const before = l.canvas.getContext('2d').getImageData(0, 0, s.w, s.h);
      const tmp = document.createElement('canvas');
      tmp.width = s.w; tmp.height = s.h;
      const tctx = tmp.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.save();
      if (mode === 'x') { tctx.translate(s.w, 0); tctx.scale(-1, 1); }
      else if (mode === 'y') { tctx.translate(0, s.h); tctx.scale(1, -1); }
      else { tctx.translate(s.w / 2, s.h / 2); tctx.rotate(Math.PI / 2); tctx.translate(-s.h / 2, -s.w / 2); }
      tctx.drawImage(l.canvas, 0, 0);
      tctx.restore();
      const ctx = l.canvas.getContext('2d');
      ctx.clearRect(0, 0, s.w, s.h);
      ctx.drawImage(tmp, 0, 0);
      M.pushUndo({ label: 'قلب/تدوير الطبقة', type: 'pixels', f: s.activeFrame, l: s.activeLayer, before });
      M.renderAll();
      M.toast(mode === 'rot' ? 'اتدوّرت الطبقة' : 'اتقلبت الطبقة');
    }
    $('tl-paste').onclick = async () => {
      if (!navigator.clipboard || !navigator.clipboard.read) {
        M.toast('استخدم Ctrl+V للصق — متصفحك لا يدعم قراءة الحافظة'); return;
      }
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const t = item.types.find(t => t.startsWith('image/'));
          if (t) {
            const blob = await item.getType(t);
            const img = new Image();
            img.onload = () => { closeModal(); importImageDialog(img); };
            img.src = URL.createObjectURL(blob);
            return;
          }
        }
        M.toast('لا توجد صورة في الحافظة');
      } catch (e) {
        M.toast('اسمح بقراءة الحافظة أو استخدم Ctrl+V');
      }
    };
    $('tl-import').onclick = () => $('tl-file').click();
    $('tl-file').onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => importImageDialog(img);
      img.src = URL.createObjectURL(f);
    };
  }

  function importImageDialog(img) {
    const s = M.state;
    // مقاسات مقترحة للوحة بنسبة أبعاد الصورة الأصلية
    const ir0 = img.width / img.height;
    const sugg = [];
    for (const L of [48, 64, 96]) {
      let w2, h2;
      if (ir0 >= 1) { w2 = L; h2 = Math.max(4, Math.round(L / ir0)); }
      else { h2 = L; w2 = Math.max(4, Math.round(L * ir0)); }
      if (w2 <= 256 && h2 <= 256 && (w2 !== s.w || h2 !== s.h) && !sugg.some(g => g[0] === w2 && g[1] === h2)) sugg.push([w2, h2]);
    }
    let tw = s.w, th = s.h;
    const ltr = t => '\u2066' + t + '\u2069'; // عزل الأرقام LTR عشان ماتتقلبش في النص العربي
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-image-plus"></use></svg> استيراد صورة</h2>
      <div class="mrow"><label>طريقة الملاءمة على اللوحة (<span id="im-dims">${ltr(s.w + '×' + s.h)}</span>)</label>
        <select id="im-fit" style="background:var(--bg3);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:6px">
          <option value="contain">ملاءمة كاملة (مع فراغات)</option>
          <option value="cover">تغطية (مع قص)</option>
          <option value="stretch">تمديد على اللوحة</option>
        </select></div>
      ${sugg.length ? `<div class="mrow"><label>مقاس اللوحة (الصورة الأصلية ${ltr(img.width + '×' + img.height)})</label>
        <select id="im-size" style="background:var(--bg3);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:6px">
          <option value="${s.w}x${s.h}">الحالي ${ltr(s.w + '×' + s.h)}</option>
          ${sugg.map(([w2, h2]) => `<option value="${w2}x${h2}">مقترح ${ltr(w2 + '×' + h2)} — بنسبة الصورة</option>`).join('')}
        </select></div>` : ''}
      <div class="mrow"><label class="chk"><input type="checkbox" id="im-quant" checked> قلّل الألوان لأقرب لون في اللوحة الحالية</label></div>
      <div class="mrow"><label class="chk"><input type="checkbox" id="im-newlayer" checked> ضعها في طبقة جديدة</label></div>
      <h3>معاينة</h3>
      <div style="text-align:center"><canvas id="im-preview" style="image-rendering:pixelated;max-width:220px;max-height:220px;background:repeating-conic-gradient(#2a2a40 0% 25%,#202033 0% 50%) 0 0/12px 12px;border-radius:10px;border:1px solid var(--line)"></canvas></div>
      <div class="mbtns">
        <button class="mbtn" id="im-cancel">إلغاء</button>
        <button class="mbtn primary" id="im-go">استيراد</button>
      </div>`);
    const prev = document.getElementById('im-preview');
    prev.width = tw; prev.height = th;

    function render() {
      const fit = document.getElementById('im-fit').value;
      const quant = document.getElementById('im-quant').checked;
      const ctx = prev.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, tw, th);
      let dw = tw, dh = th, dx = 0, dy = 0;
      const ir = img.width / img.height, cr = tw / th;
      if (fit === 'contain') {
        if (ir > cr) { dh = Math.max(1, Math.round(tw / ir)); dy = Math.round((th - dh) / 2); }
        else { dw = Math.max(1, Math.round(th * ir)); dx = Math.round((tw - dw) / 2); }
      } else if (fit === 'cover') {
        // نرسم على كانفس مؤقت أكبر ثم نقص
        const cw = ir > cr ? Math.round(th * ir) : tw;
        const ch = ir > cr ? th : Math.round(tw / ir);
        const tmp = document.createElement('canvas');
        tmp.width = cw; tmp.height = ch;
        tmp.getContext('2d').drawImage(img, 0, 0, cw, ch);
        ctx.drawImage(tmp, Math.round((cw - tw) / 2), Math.round((ch - th) / 2), tw, th, 0, 0, tw, th);
        if (quant) quantize(ctx);
        return;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
      if (quant) quantize(ctx);
    }
    function quantize(ctx) {
      const img2 = ctx.getImageData(0, 0, tw, th);
      const d = img2.data;
      const pal = M.palette.map(M.hexToRgb);
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 40) { d[i + 3] = 0; continue; }
        let best = 0, bd = 1e9;
        for (let p = 0; p < pal.length; p++) {
          const dr = d[i] - pal[p][0], dg = d[i + 1] - pal[p][1], db = d[i + 2] - pal[p][2];
          const dist = dr * dr + dg * dg + db * db;
          if (dist < bd) { bd = dist; best = p; }
        }
        d[i] = pal[best][0]; d[i + 1] = pal[best][1]; d[i + 2] = pal[best][2]; d[i + 3] = 255;
      }
      ctx.putImageData(img2, 0, 0);
    }
    document.getElementById('im-fit').onchange = render;
    document.getElementById('im-quant').onchange = render;
    const sizeSel = document.getElementById('im-size');
    if (sizeSel) sizeSel.onchange = () => {
      [tw, th] = sizeSel.value.split('x').map(Number);
      prev.width = tw; prev.height = th;
      document.getElementById('im-dims').textContent = ltr(tw + '×' + th);
      render();
    };
    render();
    $('im-cancel').onclick = closeModal;
    $('im-go').onclick = () => {
      M.pushUndo({ label: 'استيراد صورة', type: 'project', data: M.serialize() });
      const s2 = M.state;
      const resized = tw !== s2.w || th !== s2.h;
      if (resized) { // غيّر مقاس اللوحة للمقترح (تكبير/تصغير الرسم الحالي زي حوار الحجم)
        s2.frames.forEach(f => f.layers.forEach(l => {
          const nc = document.createElement('canvas');
          nc.width = tw; nc.height = th;
          const nctx = nc.getContext('2d');
          nctx.imageSmoothingEnabled = false;
          nctx.drawImage(l.canvas, 0, 0, tw, th);
          l.canvas = nc;
        }));
        s2.w = tw; s2.h = th;
        M.fitZoom();
      }
      let target;
      if (document.getElementById('im-newlayer').checked) {
        target = M.makeLayer('صورة مستوردة', tw, th);
        M.frame().layers.push(target);
        s2.activeLayer = M.frame().layers.length - 1;
      } else {
        target = M.layer();
      }
      target.canvas.getContext('2d').drawImage(prev, 0, 0);
      M.renderAll();
      closeModal();
      M.toast(resized ? `اتحولت الصورة لبكسل آرت على لوحة ${ltr(tw + '×' + th)}` : 'اتحولت الصورة لبكسل آرت');
    };
  }

  function resizeDialog() {
    const s = M.state;
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-resize"></use></svg> حجم اللوحة</h2>
      <p style="font-size:13px;color:var(--muted);margin-bottom:8px">الحجم الحالي: ${M.ltr(s.w + '×' + s.h)}</p>
      <div class="mrow"><label>العرض الجديد</label><input type="number" id="rs-w" value="${s.w}" min="4" max="256">
      <label>الارتفاع الجديد</label><input type="number" id="rs-h" value="${s.h}" min="4" max="256"></div>
      <div class="mrow"><label>الطريقة</label>
        <select id="rs-mode" style="background:var(--bg3);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:6px">
          <option value="crop">قص/توسيع (الرسم يفضل من فوق على اليمين)</option>
          <option value="scale">تكبير/تصغير الرسم للحجم الجديد</option>
        </select></div>
      <div class="mbtns">
        <button class="mbtn" id="rs-cancel">إلغاء</button>
        <button class="mbtn primary" id="rs-go">طبّق على كل الفريمات</button>
      </div>`);
    $('rs-cancel').onclick = closeModal;
    $('rs-go').onclick = () => {
      const w = Math.max(4, Math.min(256, +$('rs-w').value || s.w));
      const h = Math.max(4, Math.min(256, +$('rs-h').value || s.h));
      if (w === s.w && h === s.h) { closeModal(); return; }
      M.pushUndo({ label: 'تغيير حجم اللوحة', type: 'project', data: M.serialize() });
      const mode = $('rs-mode').value;
      s.frames.forEach(f => f.layers.forEach(l => {
        const nc = document.createElement('canvas');
        nc.width = w; nc.height = h;
        const nctx = nc.getContext('2d');
        nctx.imageSmoothingEnabled = false;
        if (mode === 'scale') nctx.drawImage(l.canvas, 0, 0, w, h);
        else nctx.drawImage(l.canvas, 0, 0);
        l.canvas = nc;
      }));
      s.w = w; s.h = h;
      M.fitZoom();
      M.renderAll();
      closeModal();
      M.toast('اتغيّر حجم اللوحة');
    };
  }

  // نافذة الصورة المرجعية: تثبيت صورة تحت اللوحة للرسم عليها
  function refImageDialog() {
    const has = M.hasRefImage();
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-pin"></use></svg> صورة مرجعية</h2>
      <p style="font-size:13px;color:var(--muted);line-height:1.9">ثبّت أي صورة تحت لوحتك وارسم عليها زي ورق الكالك. بتظهر في المحرر بس، ومش بتدخل في التصدير ولا المشاركة ولا الحفظ.</p>
      <div class="mrow"><button class="mbtn primary" id="rf-pick">${has ? 'تغيير الصورة' : 'اختيار صورة من جهازك'}</button></div>
      ${has ? `
      <div class="mrow"><label>الشفافية</label><input type="range" id="rf-op" min="10" max="100" value="${Math.round(M.refOpacity * 100)}" style="flex:1"></div>
      <div class="mrow"><label class="chk"><input type="checkbox" id="rf-vis" ${M.refVisible ? 'checked' : ''}> إظهار الصورة تحت اللوحة</label></div>
      <div class="mrow"><button class="mbtn" id="rf-clear">إزالة الصورة المرجعية</button></div>` : ''}
      <div class="mbtns"><button class="mbtn" id="rf-close">إغلاق</button></div>
      <input type="file" id="rf-file" accept="image/*" class="hidden">`);
    $('rf-close').onclick = closeModal;
    $('rf-pick').onclick = () => $('rf-file').click();
    $('rf-file').onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        M.setRefImage(rd.result);
        M.toast('الصورة المرجعية جاهزة تحت اللوحة');
        refImageDialog();
      };
      rd.readAsDataURL(f);
    };
    if (has) {
      $('rf-op').oninput = ev => M.setRefOpacity(ev.target.value / 100);
      $('rf-vis').onchange = ev => M.setRefVisible(ev.target.checked);
      $('rf-clear').onclick = () => { M.clearRefImage(); M.toast('اتشالت الصورة المرجعية'); closeModal(); };
    }
  }

  function replaceColorDialog() {
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-palette"></use></svg> استبدال لون</h2>
      <p style="font-size:13px;color:var(--muted);margin-bottom:8px">هيتغير كل بكسل باللون المختار للون الحالي (<span id="rc-cur"></span>) في الطبقة الحالية.</p>
      <div class="mrow"><label>اللون اللي عايز تغيّره (اضغط قطّارة واختار من الرسمة، أو اكتبه)</label>
        <input type="text" id="rc-from" value="#000000" style="direction:ltr"></div>
      <div class="mrow"><label class="chk"><input type="checkbox" id="rc-all"> طبّق على كل الفريمات</label></div>
      <div class="mbtns">
        <button class="mbtn" id="rc-cancel">إلغاء</button>
        <button class="mbtn primary" id="rc-go">استبدل</button>
      </div>`);
    document.getElementById('rc-cur').textContent = M.color;
    const fromEl = document.getElementById('rc-from');
    fromEl.value = M.color === '#e43b44' ? '#000000' : M.color;
    $('rc-cancel').onclick = closeModal;
    $('rc-go').onclick = () => {
      const from = fromEl.value.trim().toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(from)) { M.toast('اكتب اللون بصيغة #RRGGBB'); return; }
      const [fr, fg, fb] = M.hexToRgb(from);
      const [tr, tg, tb] = M.hexToRgb(M.color);
      const all = document.getElementById('rc-all').checked;
      M.pushUndo({ label: 'استبدال لون', type: 'project', data: M.serialize() });
      const frames = all ? M.state.frames : [M.frame()];
      let changed = 0;
      frames.forEach(f => f.layers.forEach((l, li) => {
        if (!all && li !== M.state.activeLayer) return;
        const ctx = l.canvas.getContext('2d');
        const img = ctx.getImageData(0, 0, M.state.w, M.state.h);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 0 && d[i] === fr && d[i + 1] === fg && d[i + 2] === fb) {
            d[i] = tr; d[i + 1] = tg; d[i + 2] = tb; changed++;
          }
        }
        ctx.putImageData(img, 0, 0);
      }));
      M.renderAll();
      closeModal();
      M.toast(changed ? 'اتغيّر ' + changed + ' بكسل' : 'اللون ده مش موجود في الطبقة');
    };
  }

  // ---------- التصدير ----------
  // ---------- جولة 158: تحدّي رسم — لينك فيه كلمة واسم، وبس ----------
  const CH_WORDS = ['قطة','بيت','شمس','شجرة','سيارة','سمكة','وردة','روبوت','سفينة','طيارة','تفاحة','قلب','نجمة','جبل','عين','كوب','قمر','مفتاح'];
  function chPick(prev) {
    let w = CH_WORDS[Math.floor(Math.random() * CH_WORDS.length)];
    for (let i = 0; i < 8 && w === prev; i++) w = CH_WORDS[Math.floor(Math.random() * CH_WORDS.length)];
    return w;
  }
  function chURL(word, name) {
    return location.origin + location.pathname + '?ch=' + encodeURIComponent(word) + (name ? '&n=' + encodeURIComponent(name) : '');
  }
  function challengeDialog() {
    let word = chPick('');
    let name = '';
    try { name = localStorage.getItem('marsama:who') || ''; } catch (e) {}
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-send"></use></svg> تحدَّ صاحبك</h2>
      <p style="font-size:13px;line-height:1.85;color:var(--muted);margin:0 0 10px">ابعت لينك. صاحبك يفتح مرسمة ويلاقي كانفس فاضي مكتوب فوقه إنك بتتحداه يرسم الكلمة دي، يرسم ويرد عليك.</p>
      <div class="ch-word" id="ch-word">${word}</div>
      <div class="mbtns" style="gap:8px"><button class="mbtn" id="ch-shuffle"><svg class="ic" aria-hidden="true"><use href="#i-loop"></use></svg> كلمة تانية</button></div>
      <div class="mrow"><label for="ch-name">اسمك</label><input type="text" id="ch-name" maxlength="16" placeholder="اسمك في التحدي"></div>
      <div class="mbtns" style="gap:8px;margin-top:10px"><button class="mbtn primary" id="ch-go" style="flex:1"><svg class="ic" aria-hidden="true"><use href="#i-copy"></use></svg> انسخ لينك التحدي</button></div>
      <p class="ch-note" id="ch-note"></p>`);
    const wEl = $('ch-word'), nEl = $('ch-name'), note = $('ch-note');
    if (nEl) { nEl.value = name; }
    const refresh = () => { if (note) note.textContent = chURL(word, (nEl && nEl.value || '').trim().slice(0, 16)); };
    refresh();
    if ($('ch-shuffle')) $('ch-shuffle').onclick = () => { word = chPick(word); if (wEl) wEl.textContent = word; refresh(); };
    if (nEl) nEl.oninput = () => { try { localStorage.setItem('marsama:who', nEl.value.trim().slice(0, 16)); } catch (e) {} refresh(); };
    if ($('ch-go')) $('ch-go').onclick = async () => {
      const nm = (nEl && nEl.value || '').trim().slice(0, 16);
      try { localStorage.setItem('marsama:who', nm); } catch (e) {}
      const url = chURL(word, nm);
      const txt = (nm || 'صاحبك') + ' بيتحداك ترسم: ' + word;
      if (typeof navigator.share === 'function') {
        try { await navigator.share({ title: 'تحدي رسم من مرسمة', text: txt, url }); M.toast('اتبعت التحدي — مستني رد صاحبك'); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
      try { await navigator.clipboard.writeText(url); M.toast('اتنسخ اللينك — ابعتو لصاحبك'); }
      catch (e) { M.toast('اللينك تحت — انسخه بإيدك'); }
      if (note) { note.textContent = url; }
    };
  }

  function exportDialog() {
    openModal(`
      <div class="ex-head"><h2><svg class="ic" aria-hidden="true"><use href="#i-export"></use></svg> تصدير</h2></div>
      <div class="progress-wrap hidden" id="ex-progress">
        <p style="font-size:13px;color:var(--muted)">جارٍ صنع الـ GIF… <span id="ex-pct">0%</span></p>
        <div class="progress-bar"><div id="ex-bar"></div></div>
      </div>
      <div class="ex-prev-wrap">
        <canvas id="ex-prev" width="112" height="112" aria-label="معاينة الحركة"></canvas>
        <div class="ex-prev-meta">
          <b>معاينة الحركة</b>
          <span id="ex-prev-frames"></span>
          <span id="ex-prev-dur"></span>
        </div>
      </div>
      <!-- جولة 139: تلات صفوف إعدادات (المقياس، خلفية الحركة، حجم الملف) كانوا دايمًا فوق القائمة،
           فالشيت على ٣٢٠ كان معاينة + ٤ إعدادات + ١٠ صفوف + فوتر. الإعدادات بقت مطوية تحت سطر واحد
           والملخّص جنبه بيقول الاختيار الحالي من غير ما يفتحها -->
      <button class="ex-adv" id="ex-adv" aria-expanded="false" aria-controls="ex-adv-body">
        <svg class="ic" aria-hidden="true"><use href="#i-tools"></use></svg>
        <span class="ea-t">إعدادات أكتر</span>
        <span class="ea-sum" id="ex-adv-sum"></span>
        <svg class="ic ea-caret" aria-hidden="true"><use href="#i-chev"></use></svg>
      </button>
      <div class="ex-adv-body" id="ex-adv-body" hidden>
        <label class="chk" title="شريط صغير في آخر الصورة باسم الموقع — تقدر تشيله"><input type="checkbox" id="ex-wm"><span class="tg" aria-hidden="true"></span><span class="ac-lbl">ضيف اسم الموقع على الصورة</span></label>
        <div class="mrow"><label>مقياس التكبير للصور</label>
          <select id="ex-scale" style="background:var(--bg3);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:6px">
            <option value="1">${M.ltr('1×')} (الحجم الأصلي)</option>
            <option value="4">${M.ltr('4×')}</option>
            <option value="8" selected>${M.ltr('8×')} (للمشاركة)</option>
            <option value="16">${M.ltr('16×')} (كبير جدًا)</option>
          </select></div>
      </div>
      <div class="export-list">
        <button class="export-item" id="ex-sheet"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-film"></use></svg></span><span class="et"><b>ورقة سبرايتات PNG</b><span>كل الفريمات في صورة واحدة بجانب بعض</span></span></button>
        <button class="export-item" id="ex-frames"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-cards"></use></svg></span><span class="et"><b>كل الفريمات PNG منفصلة</b><span>كل فريم يتنزّل كصورة لوحده بالترتيب — بالمقياس المختار</span></span></button>
        <button class="export-item" id="ex-video"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-video"></use></svg></span><span class="et"><b>فيديو WebM</b><span>حركتك كفيديو حقيقي — للتويتر والريلز</span></span></button>
        <button class="export-item" id="ex-copy"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-clipboard"></use></svg></span><span class="et"><b>نسخ PNG للحافظة</b><span>الصقها في أي شات أو برنامج على طول</span></span></button>
        <button class="export-item" id="ex-json"><span class="ei"><svg class="ic" aria-hidden="true"><use href="#i-box"></use></svg></span><span class="et"><b>ملف مشروع</b><span>احتفظ بكل الطبقات والفريمات وارجع له لاحقًا</span></span></button>
      </div>
      <div class="ex-close-row"><button class="mbtn" id="ex-close">إغلاق</button></div>
      <div class="ex-foot">
        <div class="ex-more" id="ex-more">احفظ أو شارك من تحت ↓</div>
        <button class="mbtn primary" id="ex-challenge" style="grid-column:1/-1"><svg class="ic" aria-hidden="true"><use href="#i-send"></use></svg><span class="fl">تحدَّ صاحبك — ابعت لينك يرسم فيه</span></button>
        <button class="mbtn primary" id="ex-f-png"><svg class="ic" aria-hidden="true"><use href="#i-image"></use></svg><span class="fl">صورة PNG</span></button>
        <button class="mbtn primary" id="ex-f-gif"><svg class="ic" aria-hidden="true"><use href="#i-sparkle"></use></svg><span class="fl">صورة GIF</span></button>
        <button class="mbtn" id="ex-f-sticker"><svg class="ic" aria-hidden="true"><use href="#i-sticker"></use></svg><span class="fl">ستيكر واتساب</span></button>
        <button class="mbtn" id="ex-f-share"><svg class="ic" aria-hidden="true"><use href="#i-send"></use></svg><span class="fl">مشاركة</span></button>
      </div>`);
    // جولة 113: العنوان والـX في سطر واحد + فوتر ثابت بأزرار التصدير الأساسية
    // جولة 139: أزرار الفوتر بقت هي نفسها اللي بتنفّذ (مش بتضغط صف مخفي فوق) — الصفوف المتكررة اتشالت
    (function exportChrome() {
      const mx = $('modal').querySelector('.modal-x');
      const head = $('modal').querySelector('.ex-head');
      if (mx && head) head.appendChild(mx);
    })();
    // جولة 134: الصفوف التفصيلية كانت بتتزحلق من غير أي مؤشر — سطر «فيه خيارات تانية تحت»
    // بيختفي أول ما المستخدم يزحلق، والفيد فوق الفوتر بقى أوضح.
    // جولة 145: القائمة كانت بتسكرول *تحت* الشريط السفلي، فالصف اللي على الحرف بيتقصّ في نصّ سطره
    // (المستخدم شاف ده ورجع الشيت). المحتوى بقى في صندوق سكرول لوحده والشريط برّه الصندوق،
    // فمفيش أي صف بيعدّي تحت الشريط ولا محتاج حشوة سفلية مزوّقة
    (function exSheetSplit() {
      const mod = document.getElementById('modal');
      const foot = mod && mod.querySelector('.ex-foot');
      if (!mod || !foot) return;
      const wrap = document.createElement('div');
      wrap.className = 'ex-scroll';
      [...mod.childNodes].forEach(n => { if (n !== foot) wrap.appendChild(n); });
      mod.insertBefore(wrap, foot);
      mod.classList.add('ex-sheet');
    })();
    // جولة 149: من غير Web Share، زرار «مشاركة» مابيعملش حاجة — زرار مخفي أحسن من زرار بيكدب.
    // الـPNG والـGIF جنبه وبيعملوا الشغل، والستيكر بياخد عرض الشريط كله مكانه
    (function exShareFit() {
      if (typeof navigator.share === 'function') return;
      const sh = document.getElementById('ex-f-share');
      // بنخفيه مش بنشيله: كود تاني بيربط onclick عليه بعد كده
      if (sh) { sh.style.display = 'none'; sh.disabled = true; sh.setAttribute('aria-hidden', 'true'); }
      const st = document.getElementById('ex-f-sticker');
      if (st) st.style.gridColumn = '1 / -1';
      const more = document.getElementById('ex-more');
      if (more) more.textContent = 'احفظ من تحت ↓';
    })();
    (function exChallenge() {
      const b = $('ex-challenge');
      if (b) b.onclick = () => { closeModal(); challengeDialog(); };
    })();
    // جولة 148: لو الفريم النشط فاضي، التصدير بيطلع ملف فاضي من غير أي تحذير — بنقولها قبل ما يصدّر
    (function exEmptyWarn() {
      const cv = document.getElementById('art-canvas');
      const list = document.querySelector('.export-list');
      if (!cv || !list) return;
      let empty = true;
      try {
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        for (let i = 3; i < d.length; i += 4) { if (d[i] > 0) { empty = false; break; } }
      } catch (e) { return; }
      if (!empty) return;
      const w = document.createElement('div');
      w.className = 'ex-empty';
      w.setAttribute('role', 'status');
      w.textContent = 'الفريم ده فاضي — أي حاجة هتصدّرها منه هتطلع فاضية';
      list.parentElement.insertBefore(w, list);
    })();
    (function exMoreHint() {
      const more = $('ex-more');
      if (!more) return;
      // جولة 145: صندوق السكرول بقى .ex-scroll (الشريط برّه)، فالسطر ده بيقيس عليه
      const box = document.querySelector('#modal .ex-scroll') || $('modal');
      // السطر يظهر بس لو فيه محتوى مخفي فعلًا تحت — سطر بيوعد بحاجة مش موجودة أسوأ من مفيش سطر
      const below = () => box ? (box.scrollHeight - box.scrollTop - box.clientHeight) : 0;
      const sync = () => {
        const b = below();
        if (b > 24) more.classList.add('on'); else more.classList.remove('on');
        // جولة 146: عند آخر الشيت مفيش حاجة تحت، فالفيد بيتشال عشان زر «إغلاق» مايبقاش باهت
        if (box && box.classList) box.classList.toggle('at-end', b <= 24);
      };
      if (box) box.addEventListener('scroll', sync, { passive: true });
      requestAnimationFrame(sync);
      setTimeout(sync, 120);
    })();
    // جولة 134: بفريم واحد مفيش حركة — زرار GIF بيبان معطّل وبيقول السبب بدل ما يفشل بعد الضغط
    (function exSingleFrame() {
      const s = M.state;
      const one = !s || !s.frames || s.frames.length < 2;
      if (!one) return;
      const fb = $('ex-f-gif');
      if (fb) {
        fb.classList.add('need2'); fb.disabled = true;
        fb.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-sparkle"></use></svg>' +
          '<span class="fl">صورة GIF</span><span class="gif-why">محتاج فريمين</span>';
        fb.title = 'محتاج فريمين — ضيف فريم تاني';
      }
      const share = $('ex-f-share');
      if (share) share.title = 'بفريم واحد بتبعت الصورة';
    })();
    // جولة 76: معاينة الحركة جوه حوار التصدير — المستخدم يشوف اللي هيصدّره قبل ما يضغط
    (function exPreview() {
      const cv = $('ex-prev');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const s = M.state;
      if (!s || !s.frames || !s.frames.length) return;
      const sc = Math.max(1, Math.floor(Math.min(cv.width / s.w, cv.height / s.h)));
      const dw = s.w * sc, dh = s.h * sc;
      const ox = Math.round((cv.width - dw) / 2), oy = Math.round((cv.height - dh) / 2);
      const fp = $('ex-prev-frames'), dp = $('ex-prev-dur');
      if (fp) fp.textContent = M.ltr(String(s.frames.length)) + ' فريم';
      const total = s.frames.reduce((a, f) => a + (f.delay || 1), 0);
      if (dp) dp.textContent = 'المدة ' + M.ltr((total / M.fps).toFixed(1)) + ' ث';
      let cache = [];
      const rebuild = () => {
        const bgOn = $('ex-bg') && $('ex-bg').checked;
        const bgCol = (($('ex-bg-color') || {}).value) || '#ffffff';
        cache = s.frames.map((_, idx) => flatCanvas(idx, sc, !bgOn, bgCol, true));
      };
      rebuild();
      window.__exPrevRebuild = rebuild;
      let i = 0, t = performance.now();
      const step = now => {
        if (!document.getElementById('ex-prev')) return;
        const wait = 1000 / M.fps * ((s.frames[i] && s.frames[i].delay) || 1);
        if (now - t >= wait) { i = (i + 1) % s.frames.length; t = now; }
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.imageSmoothingEnabled = false;
        if (cache[i]) ctx.drawImage(cache[i], ox, oy);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    })();
    $('ex-close').onclick = closeModal;
    const scale = () => +$('ex-scale').value;
    const gifDiv = () => { const q = +((($('ex-quality') || {}).value) || 1); return (q === 2 || q === 3) ? q : 1; };
    const gifScale = () => Math.max(1, Math.round(Math.min(scale(), 8) / gifDiv()));
    // خلفية الـ GIF
    const scaleRow = $('ex-scale').closest('.mrow');
    const bgRow = document.createElement('div');
    bgRow.className = 'mrow';
    bgRow.innerHTML = '<label class="chk"><input type="checkbox" id="ex-bg"> خلفية الـ GIF (بدل الشفافية):</label> <input type="color" id="ex-bg-color" value="#ffffff" style="width:44px;height:28px;border:1px solid var(--line);border-radius:6px;background:var(--bg3);padding:2px">';
    scaleRow.after(bgRow);
    // جولة 77: جودة الـ GIF — أوضح / متوازنة / أصغر ملف
    const qRow = document.createElement('div');
    qRow.className = 'mrow';
    qRow.innerHTML = '<label>حجم ملف الحركة</label><select id="ex-quality" style="background:var(--bg3);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:6px">' +
      '<option value="1" selected>كامل — أوضح جودة</option>' +
      '<option value="2">نص الحجم — أخف للإرسال</option>' +
      '<option value="3">ثلث الحجم — أسرع تحميل</option></select>';
    bgRow.after(qRow);
    // جولة 139: «إعدادات أكتر» — مطوية افتراضيًا، والملخّص بيقول الاختيار الحالي من غير ما تفتحها
    (function exAdv() {
      const wmEl = $('ex-wm');
      if (wmEl) {
        try { wmEl.checked = localStorage.getItem('marsama:wm') !== '0'; } catch (e) { wmEl.checked = true; }
        wmEl.onchange = ev => { try { localStorage.setItem('marsama:wm', ev.target.checked ? '1' : '0'); } catch (e) {} M.toast(ev.target.checked ? 'الشريط هيتضاف على الصور' : 'الصور هتطلع من غير شريط'); };
      }
      const btn = $('ex-adv'), body = $('ex-adv-body'), sum = $('ex-adv-sum');
      const syncSum = () => {
        if (!sum) return;
        const sc = $('ex-scale') ? $('ex-scale').value : '8';
        const bgOn = $('ex-bg') && $('ex-bg').checked;
        const q = $('ex-quality') ? $('ex-quality').value : '1';
        const qTxt = q === '2' ? 'نص الحجم' : (q === '3' ? 'ثلث الحجم' : 'أوضح جودة');
        sum.textContent = M.ltr(sc + '×') + ' · ' + (bgOn ? 'خلفية' : 'شفاف') + (q === '1' ? '' : ' · ' + qTxt);
      };
      if (btn && body) btn.onclick = () => {
        const open = body.hidden;
        body.hidden = !open;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        const md = document.getElementById('modal');
        if (md) md.classList.toggle('adv-open', open);
      };
      ['ex-scale', 'ex-bg', 'ex-quality'].forEach(id => {
        const el = $(id);
        if (el) { el.addEventListener('change', syncSum); el.addEventListener('input', syncSum); }
      });
      syncSum();
    })();
    // جولة 78: قياس حجم الحركة فعليًا وعرضه في المعاينة قبل التصدير
    const sizeEl = document.createElement('span');
    sizeEl.id = 'ex-prev-size';
    const metaBox = document.querySelector('.ex-prev-meta');
    if (metaBox) metaBox.appendChild(sizeEl);
    const fmtSize = b => b >= 1048576 ? M.ltr((b / 1048576).toFixed(1)) + ' ميجا' : M.ltr((b / 1024).toFixed(b < 102400 ? 1 : 0)) + ' كيلوبايت';
    window.__fmtSize = fmtSize;
    let sizeToken = 0, sizeTimer = null;
    const sizeCache = {};
    const sizeKey = () => {
      const s = M.state, bgOn = $('ex-bg') && $('ex-bg').checked;
      return [gifScale(), bgOn ? (($('ex-bg-color') || {}).value || '#ffffff') : 'شفاف', s.frames.length, s.w, s.h, M.fps, s.frames.map(f => f.delay || 1).join(',')].join('|');
    };
    const measureGifSize = () => {
      const s = M.state;
      if (!sizeEl || !document.getElementById('ex-quality')) return;
      if (!s || !s.frames || s.frames.length < 2) { sizeEl.textContent = 'فريم واحد — مفيش حركة'; return; }
      const k = sizeKey();
      if (sizeCache[k] != null) { sizeEl.textContent = 'الحجم ' + fmtSize(sizeCache[k]) + (sizeCache[k] > 921600 ? ' · كبير للإرسال' : ''); return; }
      const my = ++sizeToken;
      sizeEl.textContent = '…بحسب الحجم';
      const sc = gifScale();
      const bgOn = $('ex-bg') && $('ex-bg').checked;
      const bgCol = (($('ex-bg-color') || {}).value) || '#ffffff';
      try {
        const gif = new GIF({ workers: 2, quality: 10, width: s.w * sc, height: s.h * sc, workerScript: 'js/gif.worker.js', transparent: bgOn ? null : 0x000000 });
        s.frames.forEach((f, i) => gif.addFrame(flatCanvas(i, sc, !bgOn, bgCol), { delay: Math.round(1000 / M.fps * (f.delay || 1)), copy: true }));
        gif.on('finished', async b => {
          const out = await gifComplete(b);
          sizeCache[k] = out.size;
          if (my !== sizeToken) return;
          sizeEl.textContent = 'الحجم ' + fmtSize(out.size) + (out.size > 921600 ? ' · كبير للإرسال' : '');
        });
        gif.render();
      } catch (e) { sizeEl.textContent = ''; }
    };
    const queueMeasure = () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(measureGifSize, 400); };
    window.__measureGifSize = measureGifSize;
    queueMeasure();
    if ($('ex-quality')) $('ex-quality').onchange = queueMeasure;
    if ($('ex-scale')) $('ex-scale').addEventListener('change', queueMeasure);
    const syncPrev = () => { if (window.__exPrevRebuild) window.__exPrevRebuild(); queueMeasure(); };
    $('ex-bg').onchange = syncPrev;
    $('ex-bg-color').oninput = syncPrev;
    const pngExport = () => {
      flatCanvas(M.state.activeFrame, scale(), true, null, true).toBlob(b => {
        download(b, M.state.name + '.png');
        M.toast('نزّلت الصورة');
      });
    };
    $('ex-f-png').onclick = pngExport;
    const shareImg = () => {
      try { localStorage.setItem('marsama:hintShare', '1'); } catch (e) {}
      const sc = scale();
      flatCanvas(M.state.activeFrame, sc, true, null, true).toBlob(async b => {
        if (!b) { M.toast('مش قادر أجهّز الصورة'); return; }
        const name = (M.state.name || 'marsama') + '.png';
        let file = null;
        try { file = new File([b], name, { type: 'image/png' }); } catch (e) { file = null; }
        try {
          if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'مرسمة', text: 'رسمتي على مرسمة' });
            M.toast('اتفتحت قائمة المشاركة — اختار التطبيق');
            return;
          }
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
        download(b, name);
        M.toast('جهازك مش بيدعم المشاركة المباشرة — نزّلت الصورة');
      }, 'image/png');
    };
    
    $('ex-sheet').onclick = () => {
      const s = M.state, sc = scale();
      const c = document.createElement('canvas');
      c.width = s.w * sc * s.frames.length; c.height = s.h * sc;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      s.frames.forEach((f, i) => {
        const fc = flatCanvas(i, sc, true, null, true);
        ctx.drawImage(fc, i * s.w * sc, 0);
      });
      c.toBlob(b => { download(b, M.state.name + '-spritesheet.png'); M.toast('نزّلت ورقة السبرايتات'); });
    };
    $('ex-frames').onclick = async () => {
      const s = M.state, sc = scale();
      if (s.frames.length < 2) { M.toast('مفيش غير فريم واحد — استخدم صورة PNG العادية'); return; }
      closeModal();
      M.toast('جارٍ تنزيل ' + M.ltr(String(s.frames.length)) + ' صورة متتالية…');
      for (let i = 0; i < s.frames.length; i++) {
        const b = await new Promise(res => flatCanvas(i, sc, true, null, true).toBlob(res));
        download(b, M.state.name + '-frame-' + String(i + 1).padStart(2, '0') + '.png');
        await new Promise(r => setTimeout(r, 350)); // مسافة عشان المتصفح يقبل التنزيلات المتتالية
      }
      M.toast('نزّلت ' + M.ltr(String(s.frames.length)) + ' صورة PNG');
    };
    const gifExport = () => {
      const s = M.state, sc = gifScale();
      document.getElementById('ex-progress').classList.remove('hidden');
      const gif = new GIF({
        workers: 2, quality: 10,
        width: s.w * sc, height: s.h * sc,
        workerScript: 'js/gif.worker.js',
        transparent: document.getElementById('ex-bg') && document.getElementById('ex-bg').checked ? null : 0x000000,
      });
      const bgOn = document.getElementById('ex-bg') && document.getElementById('ex-bg').checked;
      const bgCol = (document.getElementById('ex-bg-color') || {}).value || '#ffffff';
      s.frames.forEach((f, i) => {
        gif.addFrame(flatCanvas(i, sc, !bgOn, bgCol, true), { delay: Math.round(1000 / M.fps * (f.delay || 1)), copy: true });
      });
      gif.on('progress', p => {
        const pct = Math.round(p * 100) + '%';
        $('ex-pct').textContent = pct;
        $('ex-bar').style.width = pct;
      });
      gif.on('finished', async b => {
        const out = await gifComplete(b);
        download(out, M.state.name + '.gif');
        document.getElementById('ex-progress').classList.add('hidden');
        M.toast('نزّلت الحركة (' + window.__fmtSize(out.size) + ')');
      });
      gif.render();
    };
    $('ex-f-gif').onclick = gifExport;
    // جولة 75: مشاركة الحركة نفسها (GIF) من غير تنزيل
    const shareGif = () => {
      try { localStorage.setItem('marsama:hintShare', '1'); } catch (e) {}
      const s = M.state, sc = gifScale();
      const bgOn = document.getElementById('ex-bg') && document.getElementById('ex-bg').checked;
      const bgCol = (document.getElementById('ex-bg-color') || {}).value || '#ffffff';
      document.getElementById('ex-progress').classList.remove('hidden');
      const gif = new GIF({
        workers: 2, quality: 10,
        width: s.w * sc, height: s.h * sc,
        workerScript: 'js/gif.worker.js',
        transparent: bgOn ? null : 0x000000,
      });
      s.frames.forEach((f, i) => {
        gif.addFrame(flatCanvas(i, sc, !bgOn, bgCol, true), { delay: Math.round(1000 / M.fps * (f.delay || 1)), copy: true });
      });
      gif.on('progress', p => {
        const pct = Math.round(p * 100) + '%';
        $('ex-pct').textContent = pct;
        $('ex-bar').style.width = pct;
      });
      gif.on('finished', async b => {
        document.getElementById('ex-progress').classList.add('hidden');
        const name = (s.name || 'مرسمة') + '.gif';
        const outBlob = await gifComplete(b);
        try {
          const file = new File([outBlob], name, { type: 'image/gif' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: s.name || 'مرسومة' });
            M.toast('اتفتحت قائمة المشاركة');
            return;
          }
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
        download(outBlob, name);
        M.toast('جهازك مش بيدعم المشاركة المباشرة — نزّلنا الحركة (' + window.__fmtSize(outBlob.size) + ')');
      });
      gif.render();
    };
    // جولة 139: زرار مشاركة واحد — حركة لو فيه فريمين، صورة لو فريم واحد
    $('ex-f-share').onclick = () => {
      const s = M.state;
      if (s && s.frames && s.frames.length >= 2) shareGif(); else shareImg();
    };
    $('ex-video').onclick = async () => {
      if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
        M.toast('متصفحك لا يدعم تسجيل الفيديو — جرّب كروم أو إيدج'); return;
      }
      const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
        .find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } });
      if (!mime) { M.toast('متصفحك لا يدعم تسجيل الفيديو'); return; }
      const s = M.state, sc = scale();
      const c = document.createElement('canvas');
      c.width = s.w * sc; c.height = s.h * sc;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const stream = c.captureStream(0);
      const track = stream.getVideoTracks()[0];
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 });
      const chunks = [];
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const stopped = new Promise(res => { rec.onstop = res; });
      const btn = $('ex-video');
      btn.disabled = true; btn.style.opacity = '0.5';
      M.toast('جارٍ تسجيل الفيديو…');
      try {
        rec.start();
        const delay = 1000 / M.fps;
        // دورتان كاملتان عشان الفيديو يطلع ناعم ويكفي زمن التسجيل
        for (let cycle = 0; cycle < 2; cycle++) {
          for (let i = 0; i < s.frames.length; i++) {
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.drawImage(flatCanvas(i, sc, true), 0, 0);
            if (track.requestFrame) track.requestFrame();
            await new Promise(r => setTimeout(r, delay * (s.frames[i].delay || 1)));
          }
        }
        rec.stop();
        await stopped;
        download(new Blob(chunks, { type: 'video/webm' }), s.name + '.webm');
        M.toast('نزّل الفيديو');
      } catch (err) {
        M.toast('حصلت مشكلة أثناء تسجيل الفيديو');
      }
      btn.disabled = false; btn.style.opacity = '';
    };
    const stickerExport = () => {
      const s = M.state;
      const flat = flatCanvas(s.activeFrame, 1, true);
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const sc = Math.floor(Math.min(512 / s.w, 512 / s.h)) || 1;
      const dw = s.w * sc, dh = s.h * sc;
      ctx.drawImage(flat, Math.round((512 - dw) / 2), Math.round((512 - dh) / 2), dw, dh);
      c.toBlob(b => { download(b, s.name + '-sticker.png'); M.toast('نزّل الستيكر 512×512'); });
    };
    $('ex-f-sticker').onclick = stickerExport;
    $('ex-copy').onclick = () => {
      if (!navigator.clipboard || !window.ClipboardItem) { M.toast('متصفحك لا يدعم نسخ الصور'); return; }
      flatCanvas(M.state.activeFrame, scale(), true).toBlob(async b => {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]);
          M.toast('اتنسخت الصورة — الصقها في أي مكان');
        } catch (e) { M.toast('النسخ اترفض — جرّب من نافذة مفتوحة عليها'); }
      }, 'image/png');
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
      <h2><svg class="ic" aria-hidden="true"><use href="#i-share"></use></svg> شارك فنك بلينك</h2>
      <p style="font-size:13px;color:var(--muted);margin-bottom:8px">
        أي حد يفتح اللينك هيشوف رسمتك داخل مرسمة ويقدر يعدّل عليها أو يصدّرها — من غير حساب ولا تسجيل.
      </p>
      ${tooBig
        ? '<p style="color:var(--danger);font-size:13px">الرسمة كبيرة جدًا على لينك واحد (كثير من الفريمات/الطبقات). صدّرها كملف مشروع أو GIF بدلًا من ذلك.</p>'
        : '<div class="share-link-box" id="sh-link"></div>'}
      ${tooBig ? '' : '<div class="mbtns" style="margin-top:12px"><button class="mbtn primary wfull" id="sh-copy"><svg class="ic" aria-hidden="true"><use href="#i-clipboard"></use></svg> نسخ اللينك</button></div>'}
      <div class="mbtns" style="margin-top:8px">
        ${tooBig ? '' : '<button class="mbtn" id="sh-native"><svg class="ic" aria-hidden="true"><use href="#i-send"></use></svg> إرسال</button>'}
        <button class="mbtn" id="sh-close">إغلاق</button>
      </div>`);
    if (!tooBig) {
      $('sh-link').textContent = link;
      $('sh-native').onclick = () => {
        if (navigator.share) {
          navigator.share({ title: 'مرسمة — رسمتى بالبكسل آرت', text: 'شوف رسمتى بالبكسل آرت على مرسمة:', url: link }).catch(() => {});
        } else {
          M.toast('المتصفح ده مش بيدعم الإرسال المباشر — انسخ اللينك');
        }
      };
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

  // لصق صورة من الحافظة في أي وقت (Ctrl+V) → حوار الاستيراد
  window.addEventListener('paste', ev => {
    if (M._suppressImagePaste) { M._suppressImagePaste = false; return; } // لصق تحديد داخلي
    const t = ev.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')) return;
    const items = ev.clipboardData && ev.clipboardData.items;
    if (!items) return;
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (!f) continue;
        ev.preventDefault();
        const img = new Image();
        img.onload = () => importImageDialog(img);
        img.src = URL.createObjectURL(f);
        return;
      }
    }
  });

  // ---------- حوار اختصارات لوحة المفاتيح ----------
  // نافذة أداة النص: تفتح عند الضغط على اللوحة بأداة النص
  M.textDialog = function (x, y) {
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-text"></use></svg> نص على اللوحة</h2>
      <div class="mrow"><label>النص</label></div>
      <textarea id="tx-body" rows="3" placeholder="اكتب هنا... (Enter لسطر جديد)" style="width:100%;box-sizing:border-box;background:var(--bg3);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:8px;font-family:inherit;font-size:14px;resize:vertical"></textarea>
      <div class="mrow"><label>الحجم</label>
        <select id="tx-size" style="background:var(--bg3);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-family:inherit">
          <option value="8">صغير</option>
          <option value="12" selected>وسط</option>
          <option value="16">كبير</option>
        </select>
      </div>
      <div style="font-size:12px;color:var(--muted);line-height:1.8">النص بيتحوّل لبكسل بلونك الحالي، وبعدين تقدر تحرّكه أو تقلبه (H/V/T) وتثبّته بـ Enter.</div>
      <div class="mbtns">
        <button class="mbtn" id="tx-cancel">إلغاء</button>
        <button class="mbtn primary" id="tx-ok">حط النص</button>
      </div>`);
    setTimeout(() => $('tx-body').focus(), 50);
    $('tx-ok').onclick = () => {
      const t = $('tx-body').value;
      const sz = parseInt($('tx-size').value, 10);
      closeModal();
      M.textFloat(t, x, y, sz);
    };
    $('tx-cancel').onclick = closeModal;
  };

  function keysDialog() {
    const rows = [
      ['B', 'قلم'], ['E', 'ممحاة'], ['L', 'خط'], ['R', 'مستطيل'], ['O', 'دائرة'],
      ['G', 'تعبئة'], ['I', 'قطارة'], ['S', 'رش'], ['D', 'تظليل'], ['M', 'تحديد/نقل'],
      ['[ أو ]', 'تصغير/تكبير الفرشاة'],
      ['Shift + سحب', 'خط مستقيم بالقلم/الممحاة'],
      ['Shift + تظليل', 'تغميق بدل التفتيح'],
      ['Shift + S', 'ظل تلقائي للطبقة (تحت ويمين بس)'],
      ['زر أيمن على اللوحة', 'التقاط لون سريع'],
      ['Ctrl + Z', 'تراجع'], ['Ctrl + Shift + Z أو Ctrl + Y', 'إعادة'],
      ['Ctrl + S', 'حفظ في المعرض'],
      ['Ctrl + C', 'نسخ التحديد'], ['Ctrl + X', 'قص التحديد'],
      ['Ctrl + V', 'لصق التحديد المنسوخ (أو صورة من الحافظة)'],
      ['مسافة', 'تشغيل/إيقاف الحركة'],
      ['Delete', 'حذف المحدد'], ['Enter', 'تثبيت المحدد'], ['S', 'ختم العائم في مكانه'], ['Alt+دلو', 'استبدال اللون في الطبقة كلها'], ['Ctrl+A', 'تحديد اللوحة كلها'], ['Alt+أسهم', 'تحريك محتوى الطبقة'], ['+/-', 'تقريب/إبعاد الزوم'], [',', 'الفريم السابق'], ['.', 'الفريم التالي'], ['Esc', 'إلغاء التحديد'],
      ['X', 'أداة النص'],
      ['C', 'منحنى: اسحب خطًا ثم اضغط نقطة التحكم لتثنيته'],
      ['N', 'فرشاة التنقيط (نصف البكسلات بنمط شطرنجي)'],
      ['A', 'تدرج لوني منقّط (اسحب لتحديد الاتجاه)'],
      ['W', 'عصا سحرية: تحديد كل بكسلات نفس اللون في الطبقة'],
      ['Shift + ضغطة بالعصا', 'تحديد المنطقة المتصلة فقط من نفس اللون'],
      ['H / V مع تحديد عائم', 'قلبه أفقيًا / رأسيًا'], ['T مع تحديد عائم', 'تدويره 90°'],
      ['H / V من غير تحديد', 'قلب الطبقة كلها أفقيًا / رأسيًا'],
      ['الأسهم مع تحديد عائم', 'نقله بكسل (Shift = 8 بكسل)'], ['+ / − مع تحديد عائم', 'تكبيره <bdi>×2</bdi> / تصغيره <bdi>÷2</bdi>'],
      ['عجلة الفأرة / قرصة', 'تكبير وتصغير'],
    ];
    openModal(`
      <h2><svg class="ic" aria-hidden="true"><use href="#i-keys"></use></svg> اختصارات لوحة المفاتيح</h2>
      <div style="max-height:60vh;overflow:auto">
      <table style="width:100%;font-size:13px;border-collapse:collapse">
        ${rows.map(([k, d]) => `<tr>
          <td style="padding:5px 8px;text-align:left"><kbd style="background:var(--bg3);border:1px solid var(--line);border-radius:6px;padding:2px 8px;font-family:inherit;font-size:12px">${k}</kbd></td>
          <td style="padding:5px 8px;color:var(--muted)">${d}</td>
        </tr>`).join('')}
      </table></div>
      <div class="mbtns"><button class="mbtn" id="k-close">إغلاق</button></div>`);
    $('k-close').onclick = closeModal;
  }

  M.initDialogs = function () {
    document.getElementById('btn-new').onclick = newProjectDialog;
    document.getElementById('btn-tools').onclick = toolsDialog;
    document.getElementById('btn-templates').onclick = templatesDialog;
    M.openTemplates = templatesDialog;
    document.getElementById('btn-gallery').onclick = galleryDialog;
    document.getElementById('btn-save').onclick = () => M.saveToGallery();
    document.getElementById('btn-export').onclick = exportDialog;
    M.openExport = exportDialog;
    M.openChallenge = challengeDialog;
    document.getElementById('btn-share').onclick = shareDialog;
    document.getElementById('btn-keys').onclick = keysDialog;
    document.getElementById('modal-backdrop').addEventListener('click', ev => {
      if (ev.target.id === 'modal-backdrop') closeModal();
    });
  };
})();
