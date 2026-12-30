/* manual-orders.js — صفحة تسجيل الطلبات اليدوية المتكاملة لموزع ياسر عاشور */
(function (global) {
  'use strict';

  const STORE_KEY = 'yasser_manual_orders_v1';
  let filterStatus = 'all';
  let searchQ = '';

  function loadOrders() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveOrders(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  function genOrderId() {
    return 'ORD-' + String(Date.now()).slice(-5) + Math.floor(10 + Math.random() * 89);
  }

  function statusMeta(st) {
    if (st === 'ready') return { label: 'جاهز للتسليم', cls: 'bg-amber-100 text-amber-800 border-amber-300' };
    if (st === 'done') return { label: 'تم التسليم / مفوتر', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    if (st === 'cancelled') return { label: 'ملغى', cls: 'bg-rose-100 text-rose-700 border-rose-300' };
    return { label: 'قيد التجهيز', cls: 'bg-sky-100 text-sky-800 border-sky-300' };
  }

  function getClientsSafe() {
    try {
      if (global.db && Array.isArray(global.db.clients)) return global.db.clients.filter(c => !c.isDeleted);
    } catch (_) {}
    return [];
  }

  function renderManualOrders() {
    const view = document.getElementById('view-orders');
    if (!view) return;
    const all = loadOrders();
    const q = searchQ.trim().toLowerCase();
    const list = all.filter(o => {
      if (filterStatus !== 'all' && o.status !== filterStatus) return false;
      if (!q) return true;
      return String(o.clientName || '').toLowerCase().includes(q)
        || String(o.phone || '').includes(q)
        || String(o.id || '').toLowerCase().includes(q)
        || String(o.notes || '').toLowerCase().includes(q);
    });

    const pendingCount = all.filter(o => o.status === 'pending' || o.status === 'ready').length;
    const totalVal = list.reduce((a, o) => a + Number(o.total || 0), 0);

    view.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-ashour flex items-center gap-2">
            <i class="fa-solid fa-clipboard-list text-ashour-gold"></i>
            الطلبات اليدوية
            <span class="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">${pendingCount} قيد المتابعة</span>
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">تسجيل طلبات الزبائن يدوياً، متابعة التجهيز، وتحويلها لفاتورة أو مشاركتها عبر واتساب</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" id="moNewBtn" class="bg-ashour hover:bg-ashour-dark text-white font-extrabold text-sm px-4 py-2.5 rounded-xl shadow flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> تسجيل طلب يدوي جديد
          </button>
          <button type="button" onclick="if(typeof switchTab==='function')switchTab('pos')" class="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm px-3.5 py-2.5 rounded-xl">
            <i class="fa-solid fa-cash-register"></i> الكاشير
          </button>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm space-y-2.5">
        <div class="flex flex-wrap gap-2 items-center justify-between">
          <div class="flex flex-wrap gap-1.5">
            ${[
              ['all', `الكل (${all.length})`],
              ['pending', 'قيد التجهيز'],
              ['ready', 'جاهز للتسليم'],
              ['done', 'تم التسليم'],
              ['cancelled', 'ملغى']
            ].map(([k, lbl]) => `
              <button type="button" data-mo-filter="${k}" class="px-3 py-1.5 rounded-full text-xs font-bold border transition ${filterStatus === k ? 'bg-ashour text-white border-ashour' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}">${lbl}</button>
            `).join('')}
          </div>
          <div class="text-xs font-extrabold text-slate-600">إجمالي القائمة: <span class="text-ashour">${fmt(totalVal)}</span></div>
        </div>
        <input id="moSearch" type="search" value="${esc(searchQ)}" placeholder="ابحث باسم الزبون، الرقم، رقم الطلب، أو الملاحظات..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-ashour/30" />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        ${list.length ? list.map(o => {
          const st = statusMeta(o.status);
          const dateStr = new Date(o.createdAt || Date.now()).toLocaleString('ar-SY', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
          return `
            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col gap-2.5">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="font-extrabold text-slate-800 text-base">${esc(o.clientName || 'زبون بدون اسم')}</div>
                  <div class="text-xs text-slate-500 mt-0.5"><span dir="ltr">${esc(o.id)}</span> • ${dateStr}</div>
                  ${o.phone ? `<div class="text-xs text-slate-600 mt-0.5" dir="ltr">${esc(o.phone)}</div>` : ''}
                </div>
                <span class="text-[11px] font-bold px-2.5 py-1 rounded-full border ${st.cls}">${st.label}</span>
              </div>

              <div class="bg-slate-50 rounded-xl p-2.5 text-xs space-y-1 max-h-36 overflow-y-auto border border-slate-100">
                ${(o.items || []).map(it => `
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-slate-700">${esc(it.name)} × ${it.qty}</span>
                    <span class="text-slate-600 font-bold">${fmt(Number(it.qty || 0) * Number(it.price || 0))}</span>
                  </div>
                `).join('')}
              </div>

              ${o.notes ? `<div class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5"><i class="fa-solid fa-note-sticky"></i> ${esc(o.notes)}</div>` : ''}

              <div class="flex items-center justify-between pt-1 border-t border-slate-100">
                <span class="text-xs text-slate-500 font-bold">الإجمالي التقديري</span>
                <span class="font-extrabold text-ashour text-base">${fmt(o.total || 0)}</span>
              </div>

              <div class="grid grid-cols-2 gap-1.5 pt-1">
                ${o.status === 'pending' ? `<button type="button" data-mo-st="${esc(o.id)}" data-val="ready" class="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2 rounded-lg">تحديد كـ جاهز</button>` : ''}
                ${o.status === 'ready' ? `<button type="button" data-mo-st="${esc(o.id)}" data-val="done" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg">تم التسليم ✓</button>` : ''}
                <button type="button" data-mo-wa="${esc(o.id)}" class="bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded-lg"><i class="fa-brands fa-whatsapp"></i> واتساب</button>
                <button type="button" data-mo-edit="${esc(o.id)}" class="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2 rounded-lg">تعديل</button>
                ${o.status !== 'cancelled' && o.status !== 'done' ? `<button type="button" data-mo-st="${esc(o.id)}" data-val="cancelled" class="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold py-2 rounded-lg border border-rose-200">إلغاء الطلب</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : `<div class="col-span-full bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500 text-sm">لا توجد طلبات مطابقة حالياً. اضغط <b>تسجيل طلب يدوي جديد</b> لإضافة أول طلب.</div>`}
      </div>
    `;

    document.getElementById('moNewBtn').onclick = () => openOrderEditor(null);
    document.getElementById('moSearch').oninput = (e) => {
      searchQ = e.target.value;
      const p = e.target.selectionStart;
      renderManualOrders();
      const el = document.getElementById('moSearch');
      if (el) { el.focus(); el.setSelectionRange(p, p); }
    };
    view.querySelectorAll('[data-mo-filter]').forEach(b => {
      b.onclick = () => { filterStatus = b.dataset.moFilter; renderManualOrders(); };
    });
    view.querySelectorAll('[data-mo-st]').forEach(b => {
      b.onclick = () => {
        const list = loadOrders();
        const found = list.find(x => x.id === b.dataset.moSt);
        if (found) { found.status = b.dataset.val; found.updatedAt = Date.now(); saveOrders(list); renderManualOrders(); }
      };
    });
    view.querySelectorAll('[data-mo-edit]').forEach(b => {
      b.onclick = () => {
        const found = loadOrders().find(x => x.id === b.dataset.moEdit);
        if (found) openOrderEditor(found);
      };
    });
    view.querySelectorAll('[data-mo-wa]').forEach(b => {
      b.onclick = () => {
        const o = loadOrders().find(x => x.id === b.dataset.moWa);
        if (!o) return;
        const lines = [
          `📋 *طلب رقم ${o.id}*`,
          `الزبون: ${o.clientName || 'زبون'}`,
          '──────────',
          ...(o.items || []).map(it => `• ${it.name} × ${it.qty} = ${fmt(Number(it.qty || 0) * Number(it.price || 0))}`),
          '──────────',
          `*الإجمالي التقديري: ${fmt(o.total || 0)}*`,
          o.notes ? `ملاحظة: ${o.notes}` : ''
        ].filter(Boolean).join('\n');
        const digits = String(o.phone || '').replace(/\D/g, '');
        const norm = digits.startsWith('0') ? '963' + digits.slice(1) : digits;
        const url = norm ? `https://wa.me/${norm}?text=${encodeURIComponent(lines)}` : `https://wa.me/?text=${encodeURIComponent(lines)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      };
    });
  }

  function openOrderEditor(existing) {
    const clients = getClientsSafe();
    const isEdit = Boolean(existing);
    let draftItems = existing && Array.isArray(existing.items) && existing.items.length
      ? existing.items.map(x => Object.assign({}, x))
      : [{ name: '', qty: 1, price: 0 }];

    const old = document.getElementById('moEditorOverlay');
    if (old) old.remove();

    const overlay = document.createElement('div');
    overlay.id = 'moEditorOverlay';
    overlay.className = 'fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3';
    overlay.innerHTML = `
      <div class="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl p-4 space-y-3" dir="rtl">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 class="font-extrabold text-lg text-ashour">${isEdit ? 'تعديل الطلب ' + esc(existing.id) : 'تسجيل طلب يدوي جديد'}</h3>
          <button type="button" id="moCloseX" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold">✕</button>
        </div>

        ${clients.length ? `
          <div>
            <label class="text-xs font-bold text-slate-600 block mb-1">اختيار سريع من الزبائن المسجلين</label>
            <select id="moPickClient" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              <option value="">— زبون جديد / كتابة يدوية —</option>
              ${clients.map(c => `<option value="${esc(c.id)}">${esc(c.name)} ${c.phone ? '(' + esc(c.phone) + ')' : ''}</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="text-xs font-bold text-slate-600 block mb-1">اسم الزبون / المحل *</label>
            <input id="moClientName" value="${esc(existing ? existing.clientName : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="text-xs font-bold text-slate-600 block mb-1">رقم الهاتف (واتساب)</label>
            <input id="moPhone" dir="ltr" value="${esc(existing ? existing.phone : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="0933123456" />
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <label class="text-xs font-extrabold text-slate-700">أصناف الطلب</label>
            <button type="button" id="moAddRow" class="text-xs font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg border border-indigo-200">+ إضافة صنف</button>
          </div>
          <div id="moRows" class="space-y-2"></div>
        </div>

        <div>
          <label class="text-xs font-bold text-slate-600 block mb-1">ملاحظات التسليم / العنوان</label>
          <textarea id="moNotes" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="مثال: التسليم صباح الغد — مقابل المسجد...">${esc(existing ? existing.notes : '')}</textarea>
        </div>

        <div class="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
          <span class="text-xs font-bold text-slate-600">الإجمالي التقديري</span>
          <strong id="moTotalPreview" class="text-lg text-ashour">0</strong>
        </div>

        <button type="button" id="moSaveBtn" class="w-full bg-ashour hover:bg-ashour-dark text-white font-extrabold py-3 rounded-xl shadow">${isEdit ? 'حفظ تعديلات الطلب' : 'حفظ الطلب اليدوي'}</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const drawRows = () => {
      const box = overlay.querySelector('#moRows');
      box.innerHTML = draftItems.map((it, idx) => `
        <div class="grid grid-cols-12 gap-1.5 items-center">
          <input data-mr-n="${idx}" value="${esc(it.name)}" placeholder="اسم الصنف" class="col-span-6 px-2.5 py-2 rounded-lg border border-slate-300 text-xs" />
          <input data-mr-q="${idx}" type="number" min="0.1" step="any" value="${it.qty}" placeholder="الكمية" class="col-span-2 px-2 py-2 rounded-lg border border-slate-300 text-xs text-center" />
          <input data-mr-p="${idx}" type="number" min="0" step="any" value="${it.price}" placeholder="السعر" class="col-span-3 px-2 py-2 rounded-lg border border-slate-300 text-xs text-center" />
          <button type="button" data-mr-del="${idx}" class="col-span-1 h-8 rounded-lg bg-rose-50 text-rose-600 font-bold text-xs">×</button>
        </div>
      `).join('');

      const updTotal = () => {
        const t = draftItems.reduce((a, x) => a + Number(x.qty || 0) * Number(x.price || 0), 0);
        overlay.querySelector('#moTotalPreview').textContent = fmt(t);
      };
      updTotal();

      box.querySelectorAll('[data-mr-n]').forEach(el => el.oninput = () => { draftItems[el.dataset.mrN].name = el.value; });
      box.querySelectorAll('[data-mr-q]').forEach(el => el.oninput = () => { draftItems[el.dataset.mrQ].qty = Number(el.value || 0); updTotal(); });
      box.querySelectorAll('[data-mr-p]').forEach(el => el.oninput = () => { draftItems[el.dataset.mrP].price = Number(el.value || 0); updTotal(); });
      box.querySelectorAll('[data-mr-del]').forEach(el => el.onclick = () => {
        if (draftItems.length > 1) { draftItems.splice(Number(el.dataset.mrDel), 1); drawRows(); }
      });
    };
    drawRows();

    const picker = overlay.querySelector('#moPickClient');
    if (picker) {
      picker.onchange = () => {
        const c = clients.find(x => x.id === picker.value);
        if (c) {
          overlay.querySelector('#moClientName').value = c.name || '';
          overlay.querySelector('#moPhone').value = c.phone || '';
        }
      };
    }

    overlay.querySelector('#moCloseX').onclick = () => overlay.remove();
    overlay.querySelector('#moAddRow').onclick = () => { draftItems.push({ name: '', qty: 1, price: 0 }); drawRows(); };
    overlay.querySelector('#moSaveBtn').onclick = () => {
      const clientName = overlay.querySelector('#moClientName').value.trim();
      if (!clientName) return alert('اكتب اسم الزبون أولاً');
      const cleanItems = draftItems.filter(x => x.name.trim() && Number(x.qty) > 0);
      if (!cleanItems.length) return alert('أضف صنفاً واحداً على الأقل');
      const total = cleanItems.reduce((a, x) => a + Number(x.qty || 0) * Number(x.price || 0), 0);
      const list = loadOrders();

      if (isEdit) {
        const target = list.find(x => x.id === existing.id);
        if (target) {
          target.clientName = clientName;
          target.phone = overlay.querySelector('#moPhone').value.trim();
          target.notes = overlay.querySelector('#moNotes').value.trim();
          target.items = cleanItems;
          target.total = total;
          target.updatedAt = Date.now();
        }
      } else {
        list.unshift({
          id: genOrderId(),
          clientName,
          phone: overlay.querySelector('#moPhone').value.trim(),
          notes: overlay.querySelector('#moNotes').value.trim(),
          items: cleanItems,
          total,
          status: 'pending',
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
      }
      saveOrders(list);
      overlay.remove();
      renderManualOrders();
    };
  }

  // ربط تلقائي مع switchTab عند فتح تبويب الطلبات
  global.renderManualOrders = renderManualOrders;
  const origCheck = setInterval(() => {
    if (typeof global.switchTab === 'function' && !global.switchTab.__moWrapped) {
      const orig = global.switchTab;
      const wrapped = function (tab) {
        const r = orig.apply(this, arguments);
        if (tab === 'orders') setTimeout(renderManualOrders, 30);
        return r;
      };
      wrapped.__moWrapped = true;
      global.switchTab = wrapped;
      clearInterval(origCheck);
    }
  }, 200);
})(window);
