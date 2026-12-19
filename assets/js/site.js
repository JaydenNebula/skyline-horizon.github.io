/* ==========================================================================
   Horizon Code — page widgets: download checklist, sheets, doc scroll-spy
   ========================================================================== */
(function () {
  'use strict';
  var H = window.HorizonUI;
  if (!H) return;

  /* ---------------------------------------------------- download checklist */
  function initParts() {
    var parts = H.qsa('.part[data-part]');
    if (!parts.length) return;
    var KEY = 'horizon.parts.v1';
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { saved = []; }
    var status = H.qs('[data-merge-status]');
    var countEl = H.qs('[data-merge-count]');
    var hintEl = H.qs('[data-merge-hint]');
    var copyMerge = H.qs('[data-merge-copy]');

    function sync(save) {
      var done = parts.filter(function (p) { return p.classList.contains('is-checked'); });
      var ids = done.map(function (p) { return p.getAttribute('data-part'); });
      if (save) { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {} }
      var ready = done.length === parts.length;
      if (status) status.classList.toggle('is-ready', ready);
      if (countEl) countEl.textContent = done.length + ' / ' + parts.length;
      if (hintEl) hintEl.textContent = ready
        ? '两个分卷都已就绪：运行合并脚本，或复制下面的命令，把它们还原成完整的 HorizonCode-win32-x64-fixed.zip。'
        : '下载完一个分卷后点一下左侧方框做标记（只保存在这台设备上），全部就绪后会提示合并。';
      parts.forEach(function (p) {
        var c = H.qs('.part-check', p);
        if (c) c.setAttribute('aria-pressed', p.classList.contains('is-checked') ? 'true' : 'false');
      });
      if (copyMerge) copyMerge.disabled = false;
    }
    parts.forEach(function (p) {
      var id = p.getAttribute('data-part');
      if (saved.indexOf(id) !== -1) p.classList.add('is-checked');
      var check = H.qs('.part-check', p);
      var toggle = function () { p.classList.toggle('is-checked'); sync(true); };
      if (check) check.addEventListener('click', toggle);
      var name = H.qs('.part-name', p);
      if (name) name.addEventListener('click', toggle);
    });
    sync(false);

    if (copyMerge) {
      copyMerge.addEventListener('click', function () {
        var cmd = 'copy /b HorizonCode-win32-x64-fixed.zip.001+HorizonCode-win32-x64-fixed.zip.002 HorizonCode-win32-x64-fixed.zip';
        H.copy(cmd).then(function (ok) {
          if (!ok) { H.toast('复制失败，请手动选择命令文本'); return; }
          var prev = copyMerge.getAttribute('data-label') || copyMerge.textContent;
          copyMerge.setAttribute('data-label', prev);
          copyMerge.textContent = '已复制合并命令 ✓';
          H.toast('合并命令已复制，请在分卷所在文件夹的终端里运行');
          setTimeout(function () { copyMerge.textContent = prev; }, 2000);
        });
      });
    }
  }

  /* -------------------------------------------------------------- sheet open */
  function initSheetOpeners() {
    H.qsa('[data-sheet-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sheet = document.getElementById(btn.getAttribute('data-sheet-open'));
        if (sheet) H.sheet.open(sheet, btn);
      });
    });
  }

  /* ---------------------------------------------------------------- dl toast */
  function initDlLinks() {
    H.qsa('a[data-dl-link]').forEach(function (a) {
      a.addEventListener('click', function () {
        var name = a.getAttribute('data-dl-link') || '文件';
        H.toast('已开始下载：' + name + '（如未开始，请检查浏览器下载权限）', 3000);
      });
    });
  }

  /* ------------------------------------------------------------- scroll spy */
  function initSpy() {
    var links = H.qsa('[data-spy] a[href^="#"]');
    if (!links.length) return;
    var map = links.map(function (a) { return { a: a, sec: document.getElementById(a.getAttribute('href').slice(1)) }; }).filter(function (x) { return x.sec; });
    if (!map.length) return;
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY + 140;
      var current = map[0];
      for (var i = 0; i < map.length; i++) { if (map[i].sec.offsetTop <= y) current = map[i]; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = map[map.length - 1];
      links.forEach(function (a) { a.classList.toggle('is-active', a === current.a); });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ------------------------------------------------------- pipeline details */
  document.addEventListener('DOMContentLoaded', function () {
    initParts();
    initSheetOpeners();
    initDlLinks();
    initSpy();
    /* make "demo" links without href harmless */
    H.qsa('a[href="#"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });
  });
})();
