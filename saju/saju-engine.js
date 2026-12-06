/* 사주 원국 계산 엔진 — 브라우저 안에서만 계산하며 입력값을 어디에도 전송하지 않는다.
   천문 계산: astronomy-engine (MIT, Don Cross) */
(function (root) {
  'use strict';
  var A = root.Astronomy || (typeof require === 'function' ? require('./astronomy.js') : null);
  var STEM = ['갑','을','병','정','무','기','경','신','임','계'];
  var STEM_H = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
  var BR = ['자','축','인','묘','진','사','오','미','신','유','술','해'];
  var BR_H = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  var EL = ['목','화','토','금','수'];
  var STEM_EL = [0,0,1,1,2,2,3,3,4,4];
  var BR_EL = [4,2,0,0,2,1,1,2,3,3,2,4];
  // 지지 음양(체 기준): 자·인·진·오·신·술 양
  var BR_YANG = [1,0,1,0,1,0,1,0,1,0,1,0];
  // 지장간 (여기, 중기, 정기) — 정기를 마지막에 둔다
  var HIDDEN = [[8,9],[9,7,5],[4,2,0],[0,1],[1,9,4],[4,6,2],[2,5,3],[3,1,5],[4,8,6],[6,7],[7,3,4],[4,0,8]];
  var ZODIAC = ['쥐','소','호랑이','토끼','용','뱀','말','양','원숭이','닭','개','돼지'];
  var JIE = ['입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설','소한'];

  function mod(a, n) { return ((a % n) + n) % n; }
  function tenGod(dayStem, other) {
    var de = STEM_EL[dayStem], oe = STEM_EL[other];
    var rel = mod(oe - de, 5); // 0 같음 1 내가 생 2 내가 극 3 나를 극 4 나를 생
    var same = (dayStem % 2) === (other % 2);
    return [['비견','겁재'],['식신','상관'],['편재','정재'],['편관','정관'],['편인','정인']][rel][same ? 0 : 1];
  }
  function brMainStem(b) { var h = HIDDEN[b]; return h[h.length - 1]; }

  // ---- 시간대 ----
  var KR_DST = [ // [시작, 끝) 한국 현지 시계 기준
    ['1948-06-01T00:00','1948-09-13T00:00'],['1949-04-03T00:00','1949-09-11T00:00'],
    ['1950-04-01T00:00','1950-09-10T00:00'],['1951-05-06T00:00','1951-09-09T00:00'],
    ['1955-05-05T00:00','1955-09-09T00:00'],['1956-05-20T00:00','1956-09-30T00:00'],
    ['1957-05-05T00:00','1957-09-22T00:00'],['1958-05-04T00:00','1958-09-21T00:00'],
    ['1959-05-03T00:00','1959-09-20T00:00'],['1960-05-01T00:00','1960-09-18T00:00'],
    ['1987-05-10T02:00','1987-10-11T03:00'],['1988-05-08T02:00','1988-10-09T03:00']];
  function key(y, m, d, h, mi) { return y * 100000000 + m * 1000000 + d * 10000 + h * 100 + mi; }
  function parseKey(s) { var p = s.split(/[-T:]/).map(Number); return key(p[0], p[1], p[2], p[3], p[4]); }
  function krStdOffsetMin(y, m, d) {
    var k = y * 10000 + m * 100 + d;
    if (k < 19080401) return 8 * 60 + 27.9; // 지방평균시(서울 경도) 근사
    if (k < 19120101) return 510;
    if (k < 19540321) return 540;
    if (k < 19610810) return 510;
    return 540;
  }
  function krDstAt(y, m, d, h, mi) {
    var k = key(y, m, d, h, mi);
    for (var i = 0; i < KR_DST.length; i++) if (k >= parseKey(KR_DST[i][0]) && k < parseKey(KR_DST[i][1])) return true;
    return false;
  }
  function krDstNearBoundary(y, m, d) {
    var k = y * 10000 + m * 100 + d;
    for (var i = 0; i < KR_DST.length; i++) for (var j = 0; j < 2; j++) {
      var s = KR_DST[i][j].slice(0, 10).replace(/-/g, '') * 1; if (Math.abs(jdnFromKey(s) - jdnFromKey(k)) <= 1) return true;
    }
    return false;
  }
  function jdnFromKey(k) { return jdn(Math.floor(k / 10000), Math.floor(k / 100) % 100, k % 100); }

  // ---- 달력 ----
  function jdn(y, m, d) { // 그레고리력 율리우스 적일(정오 기준 정수)
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function fromJdn(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
  }
  function validDate(y, m, d) { if (m < 1 || m > 12 || d < 1) return false; var f = fromJdn(jdn(y, m, d)); return f.y === y && f.m === m && f.d === d; }

  // KST(UTC+9) 날짜의 JDN
  function kstJdn(date) { var t = new Date(date.getTime() + (date.getUTCFullYear() < 1912 ? 480 : 540) * 60000); /* 1912년 전 음력표는 UTC+8 기준 */ return jdn(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  function newMoonsFrom(date, count) {
    var out = [], t = A.SearchMoonPhase(0, date, 40);
    for (var i = 0; i < count; i++) { out.push(t.date); t = A.SearchMoonPhase(0, new Date(t.date.getTime() + 86400000 * 20), 40); }
    return out;
  }
  function sunLonTime(lon, startDate, limit) { var r = A.SearchSunLongitude(lon, startDate, limit || 400); return r ? r.date : null; }

  var spanCache = {};
  // 동지가 든 달(11월, Y-1년)부터 다음 동지 달(Y년 11월) 직전까지의 달 목록
  function spanMonths(Y) {
    if (spanCache[Y]) return spanCache[Y];
    var ws0 = sunLonTime(270, new Date(Date.UTC(Y - 1, 11, 10)), 30);
    var ws1 = sunLonTime(270, new Date(Date.UTC(Y, 11, 10)), 30);
    var w0 = kstJdn(ws0), w1 = kstJdn(ws1);
    var nms = newMoonsFrom(new Date(ws0.getTime() - 32 * 86400000), 16).map(kstJdn);
    var i0 = -1, i1 = -1, i;
    for (i = 0; i < nms.length; i++) { if (nms[i] <= w0) i0 = i; if (nms[i] <= w1) i1 = i; }
    var zq = [], t = new Date(ws0.getTime() - 40 * 86400000);
    for (i = 0; i < 16; i++) { var z = sunLonTime(mod(240 + 30 * i, 360), t, 60); zq.push(kstJdn(z)); t = new Date(z.getTime() + 86400000 * 20); }
    function hasZq(a, b) { for (var k = 0; k < zq.length; k++) if (zq[k] >= a && zq[k] < b) return true; return false; }
    var months = [], num = 11, leapUsed = (i1 - i0) === 12;
    for (i = i0; i < i1; i++) {
      var isLeap = false;
      if (!leapUsed && i > i0 && !hasZq(nms[i], nms[i + 1])) { isLeap = true; leapUsed = true; }
      if (!isLeap && i > i0) num = num === 12 ? 1 : num + 1;
      months.push({ month: num, leap: isLeap, startJdn: nms[i], endJdn: nms[i + 1] });
    }
    spanCache[Y] = months; return months;
  }
  // 음력 Y년(1월~12월)의 달 목록
  function lunarYearMonths(Y) {
    var a = spanMonths(Y), b = spanMonths(Y + 1), res = [], seen1 = false;
    a.forEach(function (x) { if (x.month === 1 && !x.leap) seen1 = true; if (seen1) res.push(x); });
    b.forEach(function (x) { if (x.month === 11 || x.month === 12) res.push(x); else if (x.month === 1) return; });
    return res.filter(function (x, i) { return !(x.month >= 11 && i > 0 && res.slice(0, i).some(function (q) { return q.month === 1; }) === false); });
  }
  function lunarToSolar(Y, M, D, leap) {
    var ms = lunarYearMonths(Y);
    var mo = ms.find(function (x) { return x.month === M && x.leap === !!leap; });
    if (!mo) return { error: leap ? Y + '년에는 윤' + M + '월이 없습니다.' : '음력 날짜를 확인하세요.' };
    var len = mo.endJdn - mo.startJdn;
    if (D < 1 || D > len) return { error: '음력 ' + (leap ? '윤' : '') + M + '월은 ' + len + '일까지입니다.' };
    var f = fromJdn(mo.startJdn + D - 1); f.monthLength = len; return f;
  }
  function solarToLunar(y, m, d) {
    var j = jdn(y, m, d);
    for (var Y = y; Y >= y - 1; Y--) {
      var ms = lunarYearMonths(Y);
      for (var i = 0; i < ms.length; i++) if (j >= ms[i].startJdn && j < ms[i].endJdn) return { y: Y, m: ms[i].month, d: j - ms[i].startJdn + 1, leap: ms[i].leap };
    }
    return null;
  }

  // ---- 균시차 (분) ----
  function equationOfTimeMin(date) {
    var jd = date.getTime() / 86400000 + 2440587.5, T = (jd - 2451545.0) / 36525;
    var L0 = mod(280.46646 + T * (36000.76983 + 0.0003032 * T), 360) * Math.PI / 180;
    var M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * Math.PI / 180;
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var eps = (23.439291 - 0.0130042 * T) * Math.PI / 180, yv = Math.pow(Math.tan(eps / 2), 2);
    var E = yv * Math.sin(2 * L0) - 2 * e * Math.sin(M) + 4 * e * yv * Math.sin(M) * Math.cos(2 * L0) - 0.5 * yv * yv * Math.sin(4 * L0) - 1.25 * e * e * Math.sin(2 * M);
    return E * 180 / Math.PI * 4;
  }

  var PLACES = [
    ['서울',126.978,'kr'],['부산',129.076,'kr'],['대구',128.601,'kr'],['인천',126.705,'kr'],['광주',126.852,'kr'],
    ['대전',127.385,'kr'],['울산',129.311,'kr'],['세종',127.289,'kr'],['수원',127.029,'kr'],['춘천',127.730,'kr'],
    ['강릉',128.876,'kr'],['청주',127.489,'kr'],['전주',127.148,'kr'],['목포',126.392,'kr'],['제주',126.531,'kr'],
    ['창원',128.681,'kr'],['도쿄',139.692,540],['베이징·상하이',116.407,480],['타이베이',121.565,480],
    ['로스앤젤레스',-118.244,-480],['뉴욕',-74.006,-300]];

  function pillar(s, b) { return { stem: s, branch: b, ko: STEM[s] + BR[b], hanja: STEM_H[s] + BR_H[b] }; }
  function sexa(i) { i = mod(i, 60); return pillar(i % 10, i % 12); }

  /* opts: {calendar:'solar'|'lunar', y,m,d, leap, timeKnown:true|false, hour, minute,
            gender:'M'|'F'|'', placeIndex, customLon, customOffsetMin, zasi:'same'|'next', trueSolar, krDst} */
  function compute(o) {
    var warnings = [], notes = [];
    var y = +o.y, m = +o.m, d = +o.d;
    if (!(y >= 1900 && y <= 2100)) return { error: '1900년부터 2100년까지만 계산합니다.' };
    var lunarInput = null;
    if (o.calendar === 'lunar') {
      var s = lunarToSolar(y, m, d, o.leap);
      if (s.error) return { error: s.error };
      lunarInput = { y: y, m: m, d: d, leap: !!o.leap };
      y = s.y; m = s.m; d = s.d;
      if (y >= 1954 && y <= 1961) warnings.push('1954–1961년은 당시 표준시(UTC+8:30)와 오늘날 음력표의 자정 경계가 어긋날 수 있어 음력 변환이 하루 다를 수 있습니다.');
    } else if (!validDate(y, m, d)) return { error: '존재하지 않는 날짜입니다.' };

    var timeKnown = !!o.timeKnown, hh = timeKnown ? +o.hour : 12, mi = timeKnown ? +(o.minute || 0) : 0;
    if (timeKnown && !(hh >= 0 && hh <= 23 && mi >= 0 && mi <= 59)) return { error: '시각은 0시 0분부터 23시 59분 사이로 넣으세요.' };

    var place, lon, offset, isKr;
    if (o.placeIndex === 'custom') {
      lon = +o.customLon; offset = +o.customOffsetMin; isKr = false; place = '직접 입력(경도 ' + lon + '°)';
      if (!(lon >= -180 && lon <= 180) || isNaN(offset)) return { error: '경도와 표준시를 확인하세요.' };
    } else {
      var p = PLACES[+o.placeIndex || 0]; place = p[0]; lon = p[1]; isKr = p[2] === 'kr';
      offset = isKr ? krStdOffsetMin(y, m, d) : p[2];
    }
    var dst = false;
    if (isKr && o.krDst !== false && timeKnown && krDstAt(y, m, d, hh, mi)) { dst = true; notes.push('한국 서머타임 기간이라 시계에서 1시간을 뺐습니다.'); }
    if (isKr && timeKnown && krDstNearBoundary(y, m, d)) warnings.push('서머타임 시작·종료일 근처입니다. 출생 기록이 서머타임 시각인지 확인하세요.');
    if (!isKr) notes.push('해외 출생은 서머타임을 자동 반영하지 않습니다. 서머타임 기간이었다면 1시간을 빼고 넣으세요.');
    if (isKr && offset !== 540 && timeKnown) notes.push('당시 한국 표준시는 UTC+' + (offset === 510 ? '8:30' : '8:28(지방평균시)') + '였습니다.');

    var localMin = hh * 60 + mi - (dst ? 60 : 0);
    var utc = new Date(Date.UTC(y, m - 1, d, 0, 0) + (localMin - offset) * 60000);

    // 년·월주: 실제 출생 순간의 태양 황경
    var sunLon = A.SunPosition(utc).elon;
    var ipchun = sunLonTime(315, new Date(Date.UTC(y, 0, 20)), 40);
    var sajuYear = utc < ipchun ? y - 1 : y;
    var yearP = sexa(sajuYear - 4);
    var mIdx = Math.floor(mod(sunLon - 315, 360) / 30); // 0 = 인월
    var mBranch = mod(mIdx + 2, 12), mStem = mod((yearP.stem % 5) * 2 + 2 + mIdx, 10);
    var monthP = pillar(mStem, mBranch);
    // 앞뒤 절입 시각
    var prevJieLon = mod(315 + mIdx * 30, 360), nextJieLon = mod(prevJieLon + 30, 360);
    var prevJie = sunLonTime(prevJieLon, new Date(utc.getTime() - 40 * 86400000), 45);
    var nextJie = sunLonTime(nextJieLon, utc, 45);
    var nearJie = Math.min(Math.abs(utc - prevJie), Math.abs(nextJie - utc)) / 60000;
    if (nearJie < 30 * (timeKnown ? 1 : 48)) warnings.push(timeKnown ? '절입 시각과 30분 안쪽입니다. 월주(입춘이면 년주까지)가 바뀔 수 있습니다.' : '출생일이 절입일과 겹칩니다. 시각을 모르면 월주(입춘이면 년주)를 단정할 수 없습니다.');

    // 일·시주: 현지 시각(옵션: 진태양시)
    var eot = 0, solarAdj = 0;
    if (o.trueSolar && timeKnown) { eot = equationOfTimeMin(utc); solarAdj = (lon * 4 - offset) + eot; notes.push('진태양시 보정 ' + (solarAdj >= 0 ? '+' : '') + solarAdj.toFixed(0) + '분(경도 ' + (lon * 4 - offset).toFixed(0) + '분, 균시차 ' + eot.toFixed(0) + '분)을 일·시주에 적용했습니다.'); }
    var dayLocalMin = localMin + solarAdj;
    var dayShift = Math.floor(dayLocalMin / 1440), tod = mod(dayLocalMin, 1440);
    var J = jdn(y, m, d) + dayShift;
    var lateZi = timeKnown && tod >= 23 * 60;
    var dayJ = (lateZi && o.zasi === 'next') ? J + 1 : J;
    var dayP = sexa(dayJ - jdn(2000, 1, 1) + 54);
    var hourP = null;
    if (timeKnown) {
      var hb = mod(Math.floor((tod + 60) / 120), 12);
      var stemBase = lateZi ? sexa(J + 1 - jdn(2000, 1, 1) + 54).stem : dayP.stem; // 23시 이후 자시는 다음날 천간으로 시두를 잡는다
      hourP = pillar(mod((stemBase % 5) * 2 + hb, 10), hb);
      var edge = mod(tod + 60, 120); if (edge < 5 || edge > 115) warnings.push('시진 경계(±5분)입니다. 시주가 바뀔 수 있습니다.');
      if (lateZi) notes.push(o.zasi === 'next' ? '23시 이후라 다음날 일주로 계산했습니다.' : '야자시 규칙: 23시대는 당일 일주를 쓰고, 시주 천간은 다음날 기준으로 잡았습니다.');
    } else notes.push('시각을 모르므로 시주와 대운을 비워 둡니다.');

    var pillars = { year: yearP, month: monthP, day: dayP, hour: hourP };
    var ds = dayP.stem;
    var list = [['년', yearP], ['월', monthP], ['일', dayP], ['시', hourP]];
    var count = [0, 0, 0, 0, 0], detail = [];
    list.forEach(function (x) {
      var pp = x[1]; if (!pp) return;
      count[STEM_EL[pp.stem]]++; count[BR_EL[pp.branch]]++;
      detail.push({ pos: x[0], stemGod: x[0] === '일' ? '일간' : tenGod(ds, pp.stem), branchGod: tenGod(ds, brMainStem(pp.branch)),
        hidden: HIDDEN[pp.branch].map(function (h) { return STEM[h]; }).join('·') });
    });
    // 일간 힘(실전 가점): 월지 3, 그 외 지지 1.5, 천간 1, 지장간 정기 기준
    var support = 0, total = 0;
    list.forEach(function (x) {
      var pp = x[1]; if (!pp) return;
      function add(stemIdx, w) { var r = mod(STEM_EL[stemIdx] - STEM_EL[ds], 5); total += w; if (r === 0 || r === 4) support += w; }
      if (x[0] !== '일') add(pp.stem, 1);
      add(brMainStem(pp.branch), x[0] === '월' ? 3 : 1.5);
    });
    var ratio = support / total, strength = ratio >= 0.55 ? '신강' : ratio <= 0.4 ? '신약' : '중화';
    var gods = {}; detail.forEach(function (g) { [g.stemGod, g.branchGod].forEach(function (n) { if (n !== '일간') gods[n] = (gods[n] || 0) + 1; }); });

    // 대운
    var daewoon = null;
    if (timeKnown && (o.gender === 'M' || o.gender === 'F')) {
      var yang = yearP.stem % 2 === 0, forward = (yang && o.gender === 'M') || (!yang && o.gender === 'F');
      var days = (forward ? (nextJie - utc) : (utc - prevJie)) / 86400000;
      var startAge = Math.max(1, Math.round(days / 3));
      var mi60 = mod(monthP.stem * 6 - monthP.branch * 5, 60); // 육십갑자 순번
      var items = []; for (var k = 1; k <= 8; k++) { var p2 = sexa(mi60 + (forward ? k : -k)); items.push({ age: startAge + (k - 1) * 10, ko: p2.ko, hanja: p2.hanja, stemGod: tenGod(ds, p2.stem), branchGod: tenGod(ds, brMainStem(p2.branch)) }); }
      daewoon = { forward: forward, startAge: startAge, items: items };
    } else if (timeKnown) notes.push('성별을 고르지 않아 대운(순행·역행)을 만들지 않았습니다.');

    var lun = solarToLunar(y, m, d);
    return { gender: o.gender || "", solar: { y: y, m: m, d: d }, lunar: lun, lunarInput: lunarInput, timeKnown: timeKnown, hour: hh, minute: mi, place: place,
      pillars: pillars, detail: detail, count: count, strength: strength, supportRatio: ratio, gods: gods, daewoon: daewoon,
      zodiac: ZODIAC[yearP.branch], dayStemName: STEM[ds] + '(' + STEM_H[ds] + ')', dayElement: EL[STEM_EL[ds]], dayYang: ds % 2 === 0,
      jie: { prev: JIE[mIdx] , prevTime: prevJie, next: JIE[(mIdx + 1) % 12], nextTime: nextJie }, warnings: warnings, notes: notes };
  }

  // 두 사람 일간 관계(재미용)
  function dayRelation(a, b) {
    var ea = STEM_EL[a], eb = STEM_EL[b], r = mod(eb - ea, 5);
    var combo = { 0: 5, 5: 0, 1: 6, 6: 1, 2: 7, 7: 2, 3: 8, 8: 3, 4: 9, 9: 4 }[a] === b;
    return { rel: ['같은 오행','내가 생해 주는 관계','내가 이끄는 관계','상대가 이끄는 관계','상대가 생해 주는 관계'][r], code: r, combo: combo };
  }


  // 도화살: 년지·일지의 삼합 그룹 기준 목욕지(자·오·묘·유)가 원국 다른 기둥 지지에 있는지
  var DOHWA = { 2: 3, 6: 3, 10: 3, 8: 9, 0: 9, 4: 9, 5: 6, 9: 6, 1: 6, 11: 0, 3: 0, 7: 0 };
  function dohwa(r) {
    var P = r.pillars, names = { year: '년', month: '월', day: '일', hour: '시' }, out = [];
    [['year', '년지'], ['day', '일지']].forEach(function (b) {
      var base = P[b[0]]; if (!base) return;
      var target = DOHWA[base.branch], at = [];
      Object.keys(names).forEach(function (k) { if (k !== b[0] && P[k] && P[k].branch === target) at.push(names[k] + '지'); });
      out.push({ base: b[1], baseKo: BR[base.branch], target: BR[target], targetHanja: BR_H[target], at: at });
    });
    return out;
  }
  var SIX_HARMONY = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  function branchRelation(a, b) {
    if (SIX_HARMONY[a] === b) return 'harmony';
    if (mod(a - b, 12) === 6) return 'clash';
    return 'none';
  }

  root.SajuEngine = { dohwa: dohwa, branchRelation: branchRelation, brMainStem: brMainStem, HIDDEN: HIDDEN, compute: compute, lunarToSolar: lunarToSolar, solarToLunar: solarToLunar, dayRelation: dayRelation, tenGod: tenGod,
    PLACES: PLACES, STEM: STEM, STEM_H: STEM_H, BR: BR, BR_H: BR_H, EL: EL, STEM_EL: STEM_EL, BR_EL: BR_EL, jdn: jdn, sexa: sexa };
  if (typeof module !== 'undefined') module.exports = root.SajuEngine;
})(typeof window !== 'undefined' ? window : globalThis);
