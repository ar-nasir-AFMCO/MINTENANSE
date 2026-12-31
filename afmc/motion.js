/* منصة AFMCO — طبقة الحركات (motion layer)
   ملف واحد مشترك لكل صفحات المنصة. يضيف حركات فوق الواجهة الموجودة ولا يغيّر بياناتها.
   للإيقاف على جهاز واحد:  localStorage.setItem('afmcoMotion','off')  ثم تحديث الصفحة.
   للإيقاف للجميع: احذف سطر <script src="motion.js"> من الصفحة. */
(function () {
  'use strict';
  if (window.__afmcoMotion) return;
  window.__afmcoMotion = '1';
  try {
    if (localStorage.getItem('afmcoMotion') === 'off') return;
  } catch (e) {}
  if (!document.documentElement.animate || !window.MutationObserver) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var doc = document, root = doc.documentElement;
  var SPRING = 'cubic-bezier(.34,1.56,.64,1)', OUT = 'cubic-bezier(.22,1,.36,1)';
  var finePointer = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  function safe(fn) { return function () { try { return fn.apply(this, arguments); } catch (e) {} }; }
  function txt(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }

  /* ---------- styles ---------- */
  var css =
    '@keyframes mo-in{from{opacity:0;transform:translateY(6px);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}' +
    'html.mo-boot .kpi,html.mo-boot .card,html.mo-boot .stat,html.mo-boot .stat-card{animation:mo-in .45s ' + OUT + ' both}' +
    '@keyframes mo-hold{from{background-size:0% 100%}to{background-size:100% 100%}}' +
    '.mo-holding{background-image:linear-gradient(rgba(163,55,43,.30),rgba(163,55,43,.30))!important;background-repeat:no-repeat!important;' +
    'background-position:right center!important;animation:mo-hold var(--mo-hold,800ms) linear forwards!important}' +
    '.mo-del{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation}' +
    '.mo-prog{position:relative!important;overflow:hidden!important}' +
    '@keyframes mo-prog{from{transform:scaleX(0)}to{transform:scaleX(1)}}' +
    '.mo-prog::after{content:"";position:absolute;right:0;left:0;bottom:0;height:3px;background:#b48a4a;transform-origin:right;animation:mo-prog .9s ' + OUT + ' forwards}' +
    '.mo-ghost{position:absolute;pointer-events:none;z-index:-1;margin:0!important}' +
    '.mo-set{isolation:isolate}' +
    '.mo-glide{background:transparent!important;box-shadow:none!important;border-bottom-color:transparent!important}' +
    '.mo-tilt .col,.mo-tilt .mo-col{transform:skewX(calc(var(--mo-t,0) * 1deg));transform-origin:bottom;will-change:transform}' +
    '.mo-mag{transition:transform .45s ' + SPRING + '}.mo-mag.mo-near{transition:transform .1s linear}' +
    '#mo-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2147483000;background:#16211f;color:#fff;' +
    'font:500 13.5px Tahoma,"Segoe UI",sans-serif;padding:9px 16px;border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.25);pointer-events:none;direction:rtl}';
  var st = doc.createElement('style'); st.id = 'mo-style'; st.textContent = css;
  (doc.head || root).appendChild(st);

  /* ---------- 5) Skeleton handoff: المحتوى يدخل بنعومة عند أول تحميل فقط ---------- */
  root.classList.add('mo-boot');
  setTimeout(function () { root.classList.remove('mo-boot'); }, 5000);

  /* ---------- pointer tracking (for origin-aware surfaces) ---------- */
  var px = innerWidth / 2, py = innerHeight / 3, pt = 0;
  doc.addEventListener('pointerdown', function (e) { px = e.clientX; py = e.clientY; pt = Date.now(); }, true);

  /* ---------- 1) Toggle squash: مربعات الاختيار ترتدّ عند التبديل ---------- */
  doc.addEventListener('change', safe(function (e) {
    var el = e.target;
    if (!el || el.tagName !== 'INPUT' || (el.type !== 'checkbox' && el.type !== 'radio')) return;
    var target = el.offsetWidth ? el : (el.nextElementSibling || el.parentElement);
    if (!target || !target.animate) return;
    target.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.3,.75)', offset: .35 },
      { transform: 'scale(.92,1.08)', offset: .7 }, { transform: 'scale(1,1)' }], { duration: 360, easing: OUT });
  }), true);

  /* ---------- 4) Tab pill glide ---------- */
  var TABSETS = '.seg,.seg2,.tabs,.tabs2,.itabs,.nav,.tabbar,.nav-tabs,.navtabs';
  var ACTIVE = '.on,.active,[aria-selected="true"]';
  function tabset(item) {
    if (!item) return null;
    var p = item.parentElement;
    if (!p) return null;
    if (p.matches(TABSETS)) return p;
    if (item.matches('.nav-tab,.tab')) return p;
    /* أي مجموعة أزرار متجاورة فيها زر واحد مفعّل (القائمة الجانبية، تبويبات الصندوق…) */
    var kids = p.children, n = 0;
    for (var i = 0; i < kids.length; i++) if (kids[i].tagName === 'BUTTON' || kids[i].tagName === 'A') n++;
    return (n >= 2 && n >= kids.length - 1) ? p : null;
  }
  function activeIn(set) {
    var kids = set.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].matches(ACTIVE)) return kids[i];
    return null;
  }
  doc.addEventListener('click', safe(function (e) {
    if (!e.target.closest) return;
    var item = e.target.closest('button,a,.nav-tab,.tab');
    var set = tabset(item);
    if (!set) return;
    var prev = activeIn(set);
    if (!prev || prev === item) return;
    var a = prev.getBoundingClientRect(), cs = getComputedStyle(prev);
    if (!a.width) return;
    var look = { background: cs.backgroundColor, boxShadow: cs.boxShadow, borderRadius: cs.borderRadius,
      borderBottom: cs.borderBottomWidth + ' ' + cs.borderBottomStyle + ' ' + cs.borderBottomColor };
    var plain = (look.background === 'rgba(0, 0, 0, 0)' || look.background === 'transparent') &&
      look.boxShadow === 'none' && parseFloat(cs.borderBottomWidth) === 0;
    if (plain) return;
    requestAnimationFrame(safe(function () {
      if (!set.isConnected) return;
      var next = activeIn(set);
      if (!next || !next.getBoundingClientRect) return;
      var b = next.getBoundingClientRect(), s = set.getBoundingClientRect();
      if (!b.width || (Math.abs(b.left - a.left) < 1 && Math.abs(b.top - a.top) < 1)) return;
      if (getComputedStyle(set).position === 'static') set.style.position = 'relative';
      var g = doc.createElement('span');
      g.className = 'mo-ghost';
      g.style.cssText = 'left:0;top:0;width:' + a.width + 'px;height:' + a.height + 'px;background:' + look.background +
        ';box-shadow:' + look.boxShadow + ';border-radius:' + look.borderRadius + ';border-bottom:' + look.borderBottom + ';box-sizing:border-box';
      set.appendChild(g);
      var ox = set.scrollLeft - s.left - set.clientLeft, oy = set.scrollTop - s.top - set.clientTop;
      next.classList.add('mo-glide'); set.classList.add('mo-set');
      var an = g.animate([
        { transform: 'translate(' + (a.left + ox) + 'px,' + (a.top + oy) + 'px)', width: a.width + 'px', height: a.height + 'px' },
        { transform: 'translate(' + (b.left + ox) + 'px,' + (b.top + oy) + 'px)', width: b.width + 'px', height: b.height + 'px' }
      ], { duration: 340, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'forwards' });
      var done = function () { if (g.parentNode) g.parentNode.removeChild(g); next.classList.remove('mo-glide'); set.classList.remove('mo-set'); };
      an.onfinish = done; an.oncancel = done; setTimeout(done, 600);
    }));
  }), true);

  /* ---------- 2) Hold to confirm: أزرار الحذف فقط ---------- */
  var HOLD_MS = 800, heldAt = 0, holdEl = null, holdTimer = null, swallowEl = null, swallowT = 0;
  var DEL_RE = /(^|\s)(حذف|احذف)(\s|$)|🗑/;
  function isDelete(el) {
    if (!el || el.disabled) return false;
    if (el.hasAttribute('data-hold')) return el.getAttribute('data-hold') !== 'off';
    var t = txt(el);
    if (t.length > 40) return false;
    return DEL_RE.test(t) || DEL_RE.test(el.getAttribute('title') || '') || DEL_RE.test(el.getAttribute('aria-label') || '');
  }
  function delBtn(e) { var b = e.target.closest ? e.target.closest('button,a,[role="button"]') : null; return isDelete(b) ? b : null; }
  function stopHold() {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (holdEl) { holdEl.classList.remove('mo-holding'); holdEl = null; }
  }
  function toast(msg) {
    var t = doc.getElementById('mo-toast');
    if (!t) { t = doc.createElement('div'); t.id = 'mo-toast'; doc.body.appendChild(t); }
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.display = 'none'; }, 1800);
  }
  doc.addEventListener('pointerdown', safe(function (e) {
    if (e.button) return;
    var b = delBtn(e);
    if (!b) return;
    stopHold();
    holdEl = b; b.classList.add('mo-del'); b.style.setProperty('--mo-hold', HOLD_MS + 'ms'); b.classList.add('mo-holding');
    holdTimer = setTimeout(safe(function () {
      holdTimer = null;
      var el = holdEl; stopHold();
      if (!el || !el.isConnected || el.disabled) return;
      /* الإجراء يُنفَّذ عند اكتمال الضغطة نفسها (بعض الجوالات لا ترسل نقرة بعد الضغط المطوّل) */
      heldAt = Date.now(); swallowEl = el; swallowT = heldAt;
      try { el.click(); } finally { heldAt = 0; }   /* التجاوز يخص هذه الضغطة وحدها */
    }), HOLD_MS);
  }), true);
  ['pointerup', 'pointercancel', 'dragstart'].forEach(function (ev) {
    doc.addEventListener(ev, function () { setTimeout(stopHold, 0); }, true);
  });
  doc.addEventListener('pointermove', function (e) { if (holdEl && !holdEl.contains(e.target)) stopHold(); }, true);
  doc.addEventListener('contextmenu', function (e) { if (holdEl || (swallowEl && Date.now() - swallowT < 1200)) e.preventDefault(); }, true);
  doc.addEventListener('click', safe(function (e) {
    var b = delBtn(e);
    if (!b) return;
    if (!e.isTrusted || e.detail === 0) return;      /* نقرة برمجية أو لوحة مفاتيح: تمرّ والتأكيد العادي يبقى */
    e.preventDefault(); e.stopImmediatePropagation();
    if (swallowEl === b && Date.now() - swallowT < 2500) { swallowEl = null; return; }   /* نقرة الإفلات بعد ضغطة مكتملة */
    toast('استمر بالضغط على الزر لتأكيد الحذف');
  }), true);
  /* بعد ضغطة مطوّلة مكتملة نتجاوز نافذة «هل تريد الحذف؟» البسيطة فقط.
     أي تحذير طويل أو جماعي (⚠ / كل / نهائياً / متعدد الأسطر) يبقى يظهر كما هو. */
  var nativeConfirm = window.confirm;
  window.confirm = function (msg) {
    var m = String(msg == null ? '' : msg);
    var simple = m.length <= 60 && m.indexOf('\n') < 0 && !/⚠|كل |كافة|جميع|نهائي/.test(m) && /حذف|احذف/.test(m);
    if (simple && heldAt && Date.now() - heldAt < 1500) { heldAt = 0; return true; }
    return nativeConfirm.apply(window, arguments);
  };

  /* ---------- 6) Button to progress: أزرار التصدير ---------- */
  doc.addEventListener('click', safe(function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b || b.classList.contains('mo-prog')) return;
    var t = txt(b);
    if (t.length > 40 || !/تصدير|CSV|Excel|إكسل|اكسل/.test(t)) return;
    var pos = getComputedStyle(b).position;
    if (pos !== 'static' && pos !== 'relative') return;
    b.classList.add('mo-prog');
    setTimeout(function () { b.classList.remove('mo-prog'); }, 1000);
  }), false);

  /* ---------- 7) Origin-aware surfaces: القوائم والنوافذ تكبر من موضع النقر ---------- */
  var SURF = '.menu,.dropdown,.dd,.pop,.popover,.modal,.dialog,.sheet,[role="menu"],[role="dialog"]';
  var seen = typeof WeakMap === 'function' ? new WeakMap() : null;
  function visible(el) {
    if (!el.isConnected) return false;
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.offsetWidth > 0;
  }
  function reveal(el) {
    if (!seen || Date.now() - pt > 900) return;       /* فقط إذا ظهر السطح نتيجة نقرة حديثة */
    var vis = visible(el), was = seen.get(el);
    seen.set(el, vis);
    if (!vis || was === true) return;
    var box = el, r = el.getBoundingClientRect();
    if (r.width > innerWidth * .8 && r.height > innerHeight * .8 && el.firstElementChild) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'linear' });
      box = el.firstElementChild; r = box.getBoundingClientRect();
    }
    if (!r.width) return;
    var ox = Math.max(0, Math.min(100, (px - r.left) / r.width * 100)),
        oy = Math.max(0, Math.min(100, (py - r.top) / r.height * 100));
    box.animate([{ transform: 'scale(.82)', opacity: 0, transformOrigin: ox + '% ' + oy + '%' },
                 { transform: 'scale(1)', opacity: 1, transformOrigin: ox + '% ' + oy + '%' }],
                { duration: 240, easing: 'cubic-bezier(.3,1.3,.5,1)' });
  }
  var mo = new MutationObserver(safe(function (list) {
    for (var i = 0; i < list.length && i < 400; i++) {
      var m = list[i];
      if (m.type === 'attributes') {
        if (m.target.nodeType === 1 && m.target.matches(SURF)) reveal(m.target);
      } else {
        for (var j = 0; j < m.addedNodes.length && j < 40; j++) {
          var n = m.addedNodes[j];
          if (n.nodeType === 1 && n.matches(SURF)) reveal(n);
        }
      }
    }
  }));
  function watch() {
    if (!doc.body) return;
    var all = doc.querySelectorAll(SURF);
    for (var i = 0; i < all.length; i++) if (seen) seen.set(all[i], visible(all[i]));
    mo.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
  }

  /* ---------- 8) Search expand ---------- */
  var grown = null;
  function isSearch(el) {
    return el && el.tagName === 'INPUT' && (el.type === 'search' ||
      ((el.type === 'text' || !el.getAttribute('type')) && /بحث|search/i.test(el.getAttribute('placeholder') || '')));
  }
  doc.addEventListener('focusin', safe(function (e) {
    var el = e.target;
    if (!isSearch(el) || grown) return;
    el.animate([{ boxShadow: '0 0 0 0 rgba(14,94,92,.35)' }, { boxShadow: '0 0 0 7px rgba(14,94,92,0)' }], { duration: 520, easing: OUT });
    var p = el.parentElement;
    if (!p) return;
    var pcs = getComputedStyle(p), cs = getComputedStyle(el);
    if (pcs.display.indexOf('flex') < 0 || pcs.flexDirection.indexOf('row') < 0 || pcs.flexWrap !== 'nowrap') return;
    if (parseFloat(cs.flexGrow) > 0 || el.offsetWidth > 300 || el.offsetWidth < 60) return;
    var used = 0;
    for (var i = 0; i < p.children.length; i++) used += p.children[i].offsetWidth;
    var free = p.clientWidth - used - 24;
    if (free < 50) return;
    var add = Math.min(120, free);
    grown = { el: el, width: el.style.width, transition: el.style.transition };
    el.style.transition = 'width .42s ' + SPRING;
    el.style.width = (el.offsetWidth + add) + 'px';
  }), true);
  doc.addEventListener('focusout', safe(function (e) {
    if (!grown || e.target !== grown.el) return;
    var g = grown; grown = null;
    g.el.style.width = g.width;
    setTimeout(function () { g.el.style.transition = g.transition; }, 450);
  }), true);
  doc.addEventListener('keydown', safe(function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.defaultPrevented || String(e.key).toLowerCase() !== 'k') return;
    var ins = doc.querySelectorAll('input');
    for (var i = 0; i < ins.length; i++) {
      if (isSearch(ins[i]) && ins[i].offsetWidth > 0 && !ins[i].disabled) { e.preventDefault(); ins[i].focus(); ins[i].select(); return; }
    }
  }), false);

  /* ---------- 9) Velocity tilt: أعمدة الرسوم تميل مع سرعة التمرير الأفقي ---------- */
  var tiltState = typeof WeakMap === 'function' ? new WeakMap() : null;
  doc.addEventListener('scroll', safe(function (e) {
    var el = e.target;
    if (!tiltState || !el || el.nodeType !== 1 || el.scrollWidth <= el.clientWidth + 4) return;
    var s = tiltState.get(el);
    if (!s) {
      s = { has: !!el.querySelector('.col,.mo-col'), last: el.scrollLeft, t: performance.now(), target: 0, tilt: 0, run: false };
      tiltState.set(el, s);
    }
    if (!s.has) return;
    var now = performance.now(), dt = Math.max(8, now - s.t), v = (el.scrollLeft - s.last) / dt;
    s.last = el.scrollLeft; s.t = now;
    if (!v) return;
    s.target = Math.max(-10, Math.min(10, v * 7));
    if (s.run) return;
    s.run = true; el.classList.add('mo-tilt');
    (function loop() {
      s.tilt += (s.target - s.tilt) * .22; s.target *= .86;
      el.style.setProperty('--mo-t', s.tilt.toFixed(2));
      if (Math.abs(s.tilt) > .05 || Math.abs(s.target) > .05) requestAnimationFrame(loop);
      else { s.run = false; el.classList.remove('mo-tilt'); el.style.removeProperty('--mo-t'); }
    })();
  }), true);

  /* ---------- 3) Magnetic button: زر الإضافة الرئيسي (بالماوس فقط) ---------- */
  if (finePointer) {
    var magEl = null, ADD_RE = /^(\+|＋|➕|إضافة|اضافة|أضف)/;
    var release = function () { if (magEl) { magEl.classList.remove('mo-near'); magEl.style.transform = ''; magEl = null; } };
    doc.addEventListener('pointermove', safe(function (e) {
      var b = e.target.closest ? e.target.closest('button,[data-magnetic]') : null;
      if (b && b !== magEl) {
        release();
        var t = txt(b);
        if (b.hasAttribute('data-magnetic') || (t.length <= 28 && ADD_RE.test(t) && !isDelete(b))) { magEl = b; b.classList.add('mo-mag'); }
      }
      if (!magEl) return;
      if (b !== magEl) { release(); return; }
      var r = magEl.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      magEl.classList.add('mo-near');
      magEl.style.transform = 'translate(' + (dx * .22).toFixed(1) + 'px,' + (dy * .22).toFixed(1) + 'px)';
    }), true);
    root.addEventListener('mouseleave', release);
    doc.addEventListener('pointerdown', release, true);
  }

  if (doc.body) watch(); else doc.addEventListener('DOMContentLoaded', watch);
})();
