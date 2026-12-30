/* integrity-checker.js — آلة الفحص المحاسبي التلقائي لموزع ياسر عاشور */
(function (global) {
  'use strict';

  function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }

  function runAccountingAudit() {
    const db = global.db || {};
    const invoices = Array.isArray(db.invoices) ? db.invoices.filter(x => !x.isDeleted) : [];
    const payments = Array.isArray(db.payments) ? db.payments.filter(x => !x.isDeleted) : [];
    const returns = Array.isArray(db.returns) ? db.returns.filter(x => !x.isDeleted) : [];
    const purchases = Array.isArray(db.purchases) ? db.purchases.filter(x => !x.isDeleted) : [];
    const clients = Array.isArray(db.clients) ? db.clients.filter(x => !x.isDeleted) : [];
    const companies = Array.isArray(db.companies) ? db.companies.filter(x => !x.isDeleted) : [];

    const issues = [];
    const checkDup = (arr, label) => {
      const seen = new Set();
      arr.forEach(item => {
        const id = String(item && item.id || '');
        if (!id) return issues.push({ sev: 'warn', msg: `سجل بدون معرف في ${label}` });
        if (seen.has(id)) issues.push({ sev: 'error', msg: `معرف مكرر (${id}) في ${label}` });
        seen.add(id);
      });
    };

    checkDup(invoices, 'الفواتير');
    checkDup(payments, 'الدفعات');
    checkDup(returns, 'المرتجعات');
    checkDup(purchases, 'المشتريات');
    checkDup(clients, 'الزبائن');
    checkDup(companies, 'المراكز/الشركات');

    // فحص معادلات كل فاتورة
    invoices.forEach(inv => {
      const total = num(inv.total);
      const paid = num(inv.paid);
      const rem = num(inv.remaining);
      if (total < 0 || paid < 0 || rem < 0) {
        issues.push({ sev: 'error', msg: `قيمة سالبة في فاتورة ${inv.id} (الإجمالي: ${total}, المدفوع: ${paid}, المتبقي: ${rem})` });
      }
      if (Math.abs((paid + rem) - total) > 1) {
        issues.push({ sev: 'warn', msg: `فرق حسابي في فاتورة ${inv.id}: المدفوع (${paid}) + المتبقي (${rem}) ≠ الإجمالي (${total})` });
      }
    });

    // فحص ربط المشتريات بالمراكز/الشركات
    purchases.forEach(pur => {
      if (!pur.companyId && !pur.companyName && !pur.centerId) {
        issues.push({ sev: 'warn', msg: `فاتورة مشتريات ${pur.id} غير مرتبطة بمركز/شركة` });
      }
    });

    const stats = {
      invoices: invoices.length,
      payments: payments.length,
      returns: returns.length,
      purchases: purchases.length,
      clients: clients.length,
      companies: companies.length,
      issuesCount: issues.length,
      errorsCount: issues.filter(i => i.sev === 'error').length
    };
    return { ok: stats.errorsCount === 0 && stats.issuesCount === 0, stats, issues, checkedAt: new Date().toLocaleString('ar-SY') };
  }

  function openIntegrityCheckerModal() {
    const res = runAccountingAudit();
    const old = document.getElementById('icModalOverlay');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'icModalOverlay';
    ov.className = 'fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3';
    ov.innerHTML = `
      <div class="bg-white w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl shadow-2xl p-4 space-y-3" dir="rtl">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 class="font-extrabold text-lg text-ashour flex items-center gap-2">
            <i class="fa-solid fa-shield-halved text-emerald-600"></i>
            آلة الفحص المحاسبي التلقائي
          </h3>
          <button type="button" id="icClose" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold">✕</button>
        </div>

        <div class="rounded-xl p-3.5 border ${res.ok ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-amber-50 border-amber-300 text-amber-900'}">
          <div class="font-extrabold text-base">${res.ok ? 'جميع الحسابات سليمة 100% — صفر أخطاء ✓' : `تم رصد ${res.stats.issuesCount} ملاحظة محاسبية تحتاج مراجعة`}</div>
          <div class="text-xs opacity-80 mt-0.5">آخر فحص: ${res.checkedAt}</div>
        </div>

        <div class="grid grid-cols-3 gap-2 text-center text-xs">
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-2"><div class="text-slate-500">الفواتير</div><strong class="text-base text-slate-800">${res.stats.invoices}</strong></div>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-2"><div class="text-slate-500">الدفعات</div><strong class="text-base text-slate-800">${res.stats.payments}</strong></div>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-2"><div class="text-slate-500">المرتجعات</div><strong class="text-base text-slate-800">${res.stats.returns}</strong></div>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-2"><div class="text-slate-500">المشتريات</div><strong class="text-base text-slate-800">${res.stats.purchases}</strong></div>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-2"><div class="text-slate-500">الزبائن</div><strong class="text-base text-slate-800">${res.stats.clients}</strong></div>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-2"><div class="text-slate-500">المراكز</div><strong class="text-base text-slate-800">${res.stats.companies}</strong></div>
        </div>

        ${res.issues.length ? `
          <div class="space-y-1.5 max-h-56 overflow-y-auto">
            ${res.issues.map(it => `
              <div class="text-xs px-3 py-2 rounded-lg border ${it.sev === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-amber-50 border-amber-200 text-amber-800'}">
                <i class="fa-solid ${it.sev === 'error' ? 'fa-circle-xmark' : 'fa-triangle-exclamation'}"></i> ${it.msg}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="flex gap-2">
          <button type="button" id="icRerun" class="flex-1 bg-ashour hover:bg-ashour-dark text-white font-bold py-2.5 rounded-xl text-sm">إعادة الفحص الآن</button>
          <button type="button" onclick="if(typeof exportBackup==='function')exportBackup()" class="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm">حفظ نسخة احتياطية</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector('#icClose').onclick = () => ov.remove();
    ov.querySelector('#icRerun').onclick = () => { ov.remove(); openIntegrityCheckerModal(); };
  }

  global.runAccountingAudit = runAccountingAudit;
  global.openIntegrityCheckerModal = openIntegrityCheckerModal;
})(window);
