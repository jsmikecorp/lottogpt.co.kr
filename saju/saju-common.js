/* 공용 화면 도우미 — 입력값은 이 브라우저 안에서만 쓰고 저장·전송하지 않는다. */
(function () {
  'use strict';
  var E = window.SajuEngine, C = {};
  C.EL_CLASS = ['el-wood', 'el-fire', 'el-earth', 'el-metal', 'el-water'];
  C.EL_HANJA = ['木', '火', '土', '金', '水'];
  C.$ = function (id) { return document.getElementById(id); };
  C.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  C.kst = function (d) { var t = new Date(d.getTime() + 9 * 3600000); return t.getUTCFullYear() + '.' + (t.getUTCMonth() + 1) + '.' + t.getUTCDate() + ' ' + String(t.getUTCHours()).padStart(2, '0') + ':' + String(t.getUTCMinutes()).padStart(2, '0'); };

  C.fillPlaces = function (form) {
    var place = form.querySelector('[name=place]');
    if (place && !place.options.length) {
      E.PLACES.forEach(function (p, i) { var o = document.createElement('option'); o.value = i; o.textContent = p[0]; place.appendChild(o); });
      var c = document.createElement('option'); c.value = 'custom'; c.textContent = '직접 입력'; place.appendChild(c);
    }
  };
  C.syncForm = function (form) {
    Array.prototype.forEach.call(form.querySelectorAll('select[data-cal]'), function (sel) {
      var w = form.querySelector('[data-leap="' + sel.name + '"]'); if (w) w.hidden = sel.value !== 'lunar';
    });
    Array.prototype.forEach.call(form.querySelectorAll('select[data-hour]'), function (sel) {
      var w = form.querySelector('[data-min="' + sel.name + '"]'); if (w) w.hidden = sel.value === '';
    });
    var pl = form.querySelector('[name=place]'), cw = form.querySelector('.custom-wrap');
    if (pl && cw) cw.hidden = pl.value !== 'custom';
  };
  C.initForm = function (form) {
    C.fillPlaces(form); C.syncForm(form);
    form.addEventListener('change', function () { C.syncForm(form); });
  };
  C.val = function (form, n) { var el = form.querySelector('[name=' + n + ']'); return el ? el.value : ''; };
  C.chk = function (form, n, dflt) { var el = form.querySelector('[name=' + n + ']'); return el ? el.checked : dflt; };

  // 출생 정보 읽기: 연도는 4자리 직접 입력, 월·일은 드롭다운
  C.readPerson = function (form, p) {
    var y = C.val(form, p + 'y').trim(), m = C.val(form, p + 'm'), d = C.val(form, p + 'd');
    if (!/^\d{4}$/.test(y) || !m || !d) return { error: '출생 연도는 4자리 숫자로 쓰고, 월과 일은 목록에서 골라 주세요.' };
    var hour = C.val(form, p + 'hour'), known = hour !== '';
    var mi = C.val(form, p + 'minute').trim();
    if (known && mi !== '' && !/^\d{1,2}$/.test(mi)) return { error: '분은 0부터 59 사이 숫자로 쓰세요.' };
    var place = C.val(form, 'place');
    return { calendar: C.val(form, p + 'cal') || 'solar', y: +y, m: +m, d: +d, leap: C.chk(form, p + 'leap', false), timeKnown: known,
      hour: known ? +hour : 12, minute: known && mi !== '' ? +mi : 0, gender: C.val(form, 'gender'), placeIndex: place === '' ? 0 : place,
      customLon: C.val(form, 'lon'), customOffsetMin: Math.round(parseFloat(C.val(form, 'tz')) * 60), zasi: C.val(form, 'zasi') || 'same',
      trueSolar: C.chk(form, 'trueSolar', false), krDst: C.chk(form, 'krDst', true) };
  };
  C.setSample = function (form, p, y, m, d, hour, minute) {
    form[p + 'cal'].value = 'solar'; form[p + 'y'].value = y; form[p + 'm'].value = m; form[p + 'd'].value = d;
    form[p + 'hour'].value = hour; form[p + 'minute'].value = minute; C.syncForm(form);
  };

  C.pillarCell = function (label, p, det) {
    if (!p) return '<div class="pillar empty"><div class="p-label">' + label + '</div><div class="p-none">시각 모름</div></div>';
    var se = E.STEM_EL[p.stem], be = E.BR_EL[p.branch];
    return '<div class="pillar"><div class="p-label">' + label + '</div>' +
      '<div class="p-god">' + C.esc(det.stemGod) + '</div>' +
      '<div class="p-char ' + C.EL_CLASS[se] + '"><span class="hz">' + E.STEM_H[p.stem] + '</span><span class="ko">' + E.STEM[p.stem] + ' · ' + E.EL[se] + '</span></div>' +
      '<div class="p-char ' + C.EL_CLASS[be] + '"><span class="hz">' + E.BR_H[p.branch] + '</span><span class="ko">' + E.BR[p.branch] + ' · ' + E.EL[be] + '</span></div>' +
      '<div class="p-god">' + C.esc(det.branchGod) + '</div><div class="p-hidden">지장간 ' + C.esc(det.hidden) + '</div></div>';
  };
  C.pillarGrid = function (r) {
    var P = r.pillars, det = {}; r.detail.forEach(function (x) { det[x.pos] = x; });
    return '<div class="pillars">' + C.pillarCell('시주', P.hour, det['시']) + C.pillarCell('일주', P.day, det['일']) + C.pillarCell('월주', P.month, det['월']) + C.pillarCell('년주', P.year, det['년']) + '</div>';
  };
  C.warningsHtml = function (r) {
    var h = '';
    if (r.warnings.length) h += '<div class="alert"><strong>먼저 확인하세요</strong><ul>' + r.warnings.map(function (w) { return '<li>' + C.esc(w) + '</li>'; }).join('') + '</ul></div>';
    return h;
  };
  C.metaLine = function (r) {
    var lun = r.lunar ? ' · 음력 ' + r.lunar.y + '.' + (r.lunar.leap ? '윤' : '') + r.lunar.m + '.' + r.lunar.d : '';
    return '<p class="meta">양력 ' + r.solar.y + '.' + r.solar.m + '.' + r.solar.d + lun + (r.timeKnown ? ' · ' + r.hour + '시 ' + r.minute + '분' : ' · 시각 모름') + ' · ' + C.esc(r.place) + ' · ' + r.zodiac + '띠</p>';
  };
  C.notesHtml = function (r) { return r.notes.length ? '<ul class="notes">' + r.notes.map(function (n) { return '<li>' + C.esc(n) + '</li>'; }).join('') + '</ul>' : ''; };
  C.show = function (box, html) { box.innerHTML = html; box.hidden = false; box.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  C.error = function (box, msg) { box.hidden = false; box.innerHTML = '<div class="alert">' + C.esc(msg) + '</div>'; };
  C.safeCompute = function (o) { try { return E.compute(o); } catch (e) { if (window.console) console.warn(e); return { error: '계산 중 문제가 생겼습니다. 날짜를 다시 확인해 주세요.' }; } };
  window.SajuCommon = C;
})();
