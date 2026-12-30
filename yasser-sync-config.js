/* yasser-sync-config.js — وحدة الربط السحابي المستقلة لموزع ياسر عاشور
 * معزولة تماماً عن متجر (ashour-pos) الرئيسي لمنع أي تداخل بيانات.
 * يدعم لصق firebaseConfig من داخل شاشة الإعدادات أو وضعه أدناه مباشرة.
 */
(function (global) {
  'use strict';

  const CONFIG_KEY = 'yasser_firebase_config_v1';

  // يمكنك اختيارياً وضع إعدادات مشروع Firebase الجديد الخاص بالموزع هنا:
  // مثال: const STATIC_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };
  const STATIC_CONFIG = {
    apiKey: "AIzaSyDl-CQfOzaK_KeAdyjZoXbC1uTu6pktS88",
    authDomain: "yasser-distributor.firebaseapp.com",
    projectId: "yasser-distributor",
    storageBucket: "yasser-distributor.firebasestorage.app",
    messagingSenderId: "430004550497",
    appId: "1:430004550497:web:f11f2a0bdb836d2efb6320",
    measurementId: "G-MRLYXK5FQE"
  };

  function loadConfig() {
    if (STATIC_CONFIG && STATIC_CONFIG.apiKey && STATIC_CONFIG.projectId) {
      return STATIC_CONFIG;
    }
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    } catch (_) {}
    return null;
  }

  function saveConfig(rawOrObj) {
    const obj = typeof rawOrObj === 'string' ? JSON.parse(rawOrObj.trim()) : rawOrObj;
    if (!obj || !obj.apiKey || !obj.projectId) {
      throw new Error('صيغة firebaseConfig غير مكتملة: يجب توفر apiKey و projectId على الأقل');
    }
    localStorage.setItem(CONFIG_KEY, JSON.stringify(obj));
    global.YASSER_SYNC_CONFIG = obj;
    return obj;
  }

  function clearConfig() {
    localStorage.removeItem(CONFIG_KEY);
    global.YASSER_SYNC_CONFIG = null;
  }

  function initFirebaseIfConfigured() {
    const cfg = loadConfig();
    global.YASSER_SYNC_CONFIG = cfg;
    if (!cfg) return false;
    if (typeof global.firebase === 'undefined' || !global.firebase.initializeApp) {
      return false;
    }
    try {
      if (!global.firebase.apps || !global.firebase.apps.length) {
        global.firebase.initializeApp(cfg);
      }
      global.firebaseAuth = global.firebase.auth();
      global.firebaseDB = global.firebase.firestore();
      global.googleProvider = new global.firebase.auth.GoogleAuthProvider();
      if (global.firebaseDB && global.firebaseDB.enablePersistence) {
        global.firebaseDB.enablePersistence({ synchronizeTabs: true }).catch(() => {});
      }
      if (global.firebaseAuth && global.firebaseAuth.setPersistence) {
        global.firebaseAuth.setPersistence(global.firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
      }
      return true;
    } catch (err) {
      console.warn('Yasser sync init skipped:', err && err.message);
      return false;
    }
  }

  function renderSyncPanelHTML() {
    const cfg = loadConfig();
    const statusLabel = cfg
      ? `<span class="text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full text-xs font-bold">مرتبط بالمشروع: ${cfg.projectId}</span>`
      : `<span class="text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full text-xs font-bold">وضع العمل المحلي (آمن بدون سحابة)</span>`;

    return `
      <div id="yasserSyncPanel" class="bg-white rounded-2xl border-2 border-indigo-200 p-4 shadow-sm space-y-3 mt-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-extrabold text-base text-ashour flex items-center gap-2">
              <i class="fa-solid fa-cloud-arrow-up text-indigo-600"></i>
              المزامنة السحابية المستقلة — موزع ياسر
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">معزولة عن متجر ashour-pos لحماية البيانات تماماً. الصق إعدادات مشروع Firebase الجديد هنا.</p>
          </div>
          ${statusLabel}
        </div>
        <textarea id="yasserFbConfigInput" rows="4" dir="ltr" placeholder='{"apiKey":"...","authDomain":"...","projectId":"yasser-distributor","appId":"..."}' class="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-xs bg-slate-50">${cfg ? JSON.stringify(cfg, null, 2) : ''}</textarea>
        <div class="flex flex-wrap gap-2">
          <button type="button" id="yasserSaveSyncBtn" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl">حفظ وتفعيل المزامنة</button>
          <button type="button" id="yasserForceSyncBtn" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl">مزامنة الآن</button>
          ${cfg ? `<button type="button" id="yasserClearSyncBtn" class="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs px-4 py-2.5 rounded-xl">فصل السحابة</button>` : ''}
        </div>
        <p id="yasserSyncMsg" class="text-xs font-bold hidden"></p>
      </div>
    `;
  }

  function injectPanelIntoSettings() {
    const settings = document.getElementById('view-settings');
    if (!settings || document.getElementById('yasserSyncPanel')) return;
    const holder = document.createElement('div');
    holder.innerHTML = renderSyncPanelHTML();
    settings.insertBefore(holder.firstElementChild, settings.firstChild);

    const msgEl = document.getElementById('yasserSyncMsg');
    const showMsg = (txt, ok) => {
      if (!msgEl) return;
      msgEl.textContent = txt;
      msgEl.className = 'text-xs font-bold ' + (ok ? 'text-emerald-700' : 'text-rose-700');
    };

    const saveBtn = document.getElementById('yasserSaveSyncBtn');
    if (saveBtn) {
      saveBtn.onclick = () => {
        try {
          const val = document.getElementById('yasserFbConfigInput').value;
          saveConfig(val);
          showMsg('تم حفظ الإعدادات بنجاح. جاري إعادة التحميل لتفعيل الاتصال...', true);
          setTimeout(() => location.reload(), 900);
        } catch (err) {
          showMsg(err.message || 'تأكد من صيغة JSON الصحيحة', false);
        }
      };
    }

    const syncBtn = document.getElementById('yasserForceSyncBtn');
    if (syncBtn) {
      syncBtn.onclick = async () => {
        if (!global.YASSER_SYNC_CONFIG) return showMsg('فعّل الربط السحابي أولاً بلصق firebaseConfig.', false);
        if (typeof global.syncNow === 'function') {
          showMsg('جاري المزامنة...', true);
          try { await global.syncNow(true); showMsg('تمت المزامنة بنجاح ✓', true); }
          catch (e) { showMsg('تعذر إكمال المزامنة: ' + (e && e.message || e), false); }
        } else {
          showMsg('التطبيق جاهز؛ تأكد من تسجيل الدخول في السحابة ثم أعد المحاولة.', true);
        }
      };
    }

    const clrBtn = document.getElementById('yasserClearSyncBtn');
    if (clrBtn) {
      clrBtn.onclick = () => {
        clearConfig();
        showMsg('تم فصل السحابة (بياناتك المحلية محفوظة 100%). جاري التحديث...', true);
        setTimeout(() => location.reload(), 800);
      };
    }
  }

  // تشغيل التهيئة عند توفر Firebase SDK
  global.YasserSyncConfig = { loadConfig, saveConfig, clearConfig, initFirebaseIfConfigured, injectPanelIntoSettings };
  initFirebaseIfConfigured();

  // حقن لوحة المزامنة داخل الإعدادات عند فتحها
  document.addEventListener('DOMContentLoaded', () => {
    injectPanelIntoSettings();
    const timer = setInterval(() => {
      if (typeof global.switchTab === 'function' && !global.switchTab.__ysWrapped) {
        const orig = global.switchTab;
        const w = function (tab) {
          const r = orig.apply(this, arguments);
          if (tab === 'settings') setTimeout(injectPanelIntoSettings, 60);
          return r;
        };
        w.__ysWrapped = true;
        global.switchTab = w;
        clearInterval(timer);
      }
    }, 250);
  });
})(window);
