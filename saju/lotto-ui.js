/* lottogpt.co.kr 사주 재물운 + 오행 수리 번호 — 재미용. 입력값은 브라우저 안에서만 쓰고 저장·전송하지 않는다. */
(function () {
  'use strict';
  var E = window.SajuEngine, C = window.SajuCommon;
  var EL = E.EL, MONTH_WEIGHT = 2.5;
  // 하도(河圖) 생수·성수: 수 1·6, 화 2·7, 목 3·8, 금 4·9, 토 5·10 → 번호의 끝수로 오행을 나눈다. 인덱스: 목 화 토 금 수
  var DIGITS = [[3, 8], [2, 7], [5, 0], [4, 9], [1, 6]];
  var EL_DIGIT_TEXT = ['3·8', '2·7', '5·0', '4·9', '1·6'];
  var state = null, more = false;

  function pool(e) { var o = []; for (var n = 1; n <= 45; n++) if (DIGITS[e].indexOf(n % 10) >= 0) o.push(n); return o; }
  function elOf(n) { for (var e = 0; e < 5; e++) if (DIGITS[e].indexOf(n % 10) >= 0) return e; }
  function gen(e) { return (e + 1) % 5; }          // 내가 생하는 오행
  function genBy(e) { return (e + 4) % 5; }        // 나를 생하는 오행

  function scores(r) {
    var s = [0, 0, 0, 0, 0];
    [['year', 1, 1], ['month', 1, MONTH_WEIGHT], ['day', 1, 1], ['hour', 1, 1]].forEach(function (x) {
      var p = r.pillars[x[0]]; if (!p) return;
      s[E.STEM_EL[p.stem]] += x[1]; s[E.BR_EL[p.branch]] += x[2];
    });
    return s;
  }
  function pickYong(sc, dayEl) {
    var min = Math.min.apply(null, sc), cand = [];
    sc.forEach(function (v, i) { if (v === min) cand.push(i); });
    if (cand.length === 1) return cand[0];
    // 동점이면 일간을 돕는 쪽(인성·비겁)을 먼저, 그다음 식상·재성·관성 순
    var order = [genBy(dayEl), dayEl, gen(dayEl), gen(gen(dayEl)), genBy(genBy(dayEl))];
    for (var i = 0; i < order.length; i++) if (cand.indexOf(order[i]) >= 0) return order[i];
    return cand[0];
  }

  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function build(parts, rand) { // parts: [[오행, 개수], ...] → 중복 없는 6개 오름차순
    var chosen = [];
    parts.forEach(function (pt) {
      var p = pool(pt[0]).filter(function (n) { return chosen.indexOf(n) < 0; });
      for (var k = 0; k < pt[1] && p.length; k++) { var i = Math.floor(rand() * p.length); chosen.push(p.splice(i, 1)[0]); }
    });
    var fill = []; for (var n = 1; n <= 45; n++) if (chosen.indexOf(n) < 0) fill.push(n);
    while (chosen.length < 6) chosen.push(fill.splice(Math.floor(rand() * fill.length), 1)[0]); // 안전장치(정상 경로에서는 쓰이지 않음)
    return chosen.sort(function (a, b) { return a - b; });
  }

  function nextDraw() {
    var k = new Date(Date.now() + 9 * 3600000), y = k.getUTCFullYear(), m = k.getUTCMonth() + 1, d = k.getUTCDate();
    var dow = k.getUTCDay(), add = (6 - dow + 7) % 7;
    if (add === 0 && k.getUTCHours() >= 21) add = 7;
    var j = E.jdn(y, m, d) + add, round = Math.floor((j - E.jdn(2002, 12, 7)) / 7) + 1;
    var date = (function (J) { var a = J + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4), dd = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * dd / 4), mm = Math.floor((5 * e + 2) / 153); return { y: 100 * b + dd - 4800 + Math.floor(mm / 10), m: mm + 3 - 12 * Math.floor(mm / 10), d: e - Math.floor((153 * mm + 2) / 5) + 1 }; })(j);
    return { round: round, date: date };
  }

  var GOD_GROUPS = [['비겁', '비견', '겁재'], ['식상', '식신', '상관'], ['재성', '편재', '정재'], ['관성', '편관', '정관'], ['인성', '편인', '정인']];
  function groupOf(god) { for (var i = 0; i < 5; i++) if (GOD_GROUPS[i].indexOf(god) > 0) return GOD_GROUPS[i][0]; return ''; }
  var YONG_TEXT = [
    '목(木)이 상대적으로 적은 명식입니다. 새로 시작하고 계획을 세우는 힘을 밖에서 빌리는 편이라고 읽습니다.',
    '화(火)가 상대적으로 적은 명식입니다. 속도를 내고 드러내는 힘이 약한 편이라고 읽습니다.',
    '토(土)가 상대적으로 적은 명식입니다. 중심을 잡고 쌓아 가는 힘을 생활 리듬으로 보완하는 편이라고 읽습니다.',
    '금(金)이 상대적으로 적은 명식입니다. 끊고 정리하는 힘이 약한 편이라고 읽습니다.',
    '수(水)가 상대적으로 적은 명식입니다. 멈춰서 생각을 정리하는 시간이 부족해지기 쉬운 편이라고 읽습니다.'];
  var DRAW_GOD = {
    '비겁': '추첨일 일진이 내 일간과 같은 결(비겁)입니다. 사주에서는 나눔과 경쟁의 기운이 도드라지는 날로 설명합니다.',
    '식상': '추첨일 일진이 표현과 생산의 결(식상)입니다. 사주에서는 아이디어와 활동이 활발해지는 날로 설명합니다.',
    '재성': '추첨일 일진이 재성에 해당합니다. 사주에서는 현실과 결과에 관심이 쏠리는 날로 설명합니다. 번호 결과와는 관계없는 재미 요소입니다.',
    '관성': '추첨일 일진이 관성에 해당합니다. 사주에서는 규칙과 책임을 의식하게 되는 날로 설명합니다.',
    '인성': '추첨일 일진이 인성에 해당합니다. 사주에서는 배움과 정리의 기운이 있는 날로 설명합니다.'};

  function wealthText(r) {
    var g = {}; GOD_GROUPS.forEach(function (x) { g[x[0]] = (r.gods[x[1]] || 0) + (r.gods[x[2]] || 0); });
    var out = [];
    if (g['재성'] === 0) out.push('원국 글자에 재성(편재·정재)이 드러나지 않습니다. 재물과 인연이 없다는 뜻이 아니라, 돈을 다루는 방식이 재성 대신 다른 기운(능력·인맥·직책)을 거쳐 나타난다고 읽는 경우입니다.');
    else if (g['재성'] >= 3) out.push('재성이 ' + g['재성'] + '개로 많습니다. 현실 감각과 결과에 대한 관심이 큰 구조로 읽습니다. ' + (r.strength === '신약' ? '일간이 약한 편이라 관심이 많아도 부담으로 느끼기 쉽다고 봅니다. 소비와 저축 습관을 한 번 돌아보는 계기로 삼아 보세요.' : '일간이 버틸 힘이 있는 편이라 기회를 다루는 힘도 갖췄다고 봅니다.'));
    else out.push('재성이 ' + g['재성'] + '개 있습니다. 현실 감각이 무난하게 자리한 구조로 읽습니다.');
    if (g['식상'] > 0 && g['재성'] > 0) out.push('식상(표현·재능)과 재성이 함께 있어, 명리에서 말하는 ‘식상생재’의 모양입니다. 재능을 결과로 연결하려는 성향으로 풀이합니다.');
    if (g['비겁'] >= 3 && g['재성'] > 0) out.push('비겁(나와 같은 기운)이 많아 같은 몫을 두고 나누거나 겨루는 장면이 잦다고 읽습니다. 함께 쓰는 돈은 규칙을 먼저 정해 두는 편이 편안합니다.');
    if (g['관성'] >= 3) out.push('관성이 많아 책임과 규칙을 의식하는 힘이 큽니다. 지출에서도 신중한 쪽에 가깝다고 풀이합니다.');
    if (g['인성'] >= 3) out.push('인성이 많아 정보를 모으고 확인하는 습관이 강한 구조로 읽습니다. 확인이 길어져 결정이 늦어지지 않는지 살펴보세요.');
    return out;
  }

  function gamesHtml(s) {
    var rand = rng(hash(s.key + '|' + s.draw.round + '|' + s.seq));
    var y = s.yong, h = s.hee, D = s.dEl, G = gen(D);
    var games = [
      { t: '1게임 · 용신(' + EL[y] + ') 번호 6개', parts: [[y, 6]], more: false },
      { t: '2게임 · 용신(' + EL[y] + ') 5개 + 희신(' + EL[h] + ') 1개', parts: [[y, 5], [h, 1]], more: false },
      { t: '3게임 · 용신(' + EL[y] + ') 4개 + 희신(' + EL[h] + ') 2개', parts: [[y, 4], [h, 2]], more: false },
      { t: '4게임 · 희신(' + EL[h] + ') 4개 + 일진 오행(' + EL[D] + ') 2개', parts: [[h, 4], [D, 2]], more: true },
      { t: '5게임 · 희신(' + EL[h] + ') 2개 + 용신(' + EL[y] + ') 2개 + 일진이 생하는 오행(' + EL[G] + ') 2개', parts: [[h, 2], [y, 2], [G, 2]], more: true }];
    var out = { main: '', extra: '', all: [] };
    games.forEach(function (g) {
      var nums = build(g.parts, rand); out.all.push(nums);
      var html = '<div class="game"><div class="gl">' + C.esc(g.t) + '</div><div class="balls" data-game>' + nums.map(function (n) { return '<span class="ball ' + C.EL_CLASS[elOf(n)] + '">' + n + '</span>'; }).join('') + '</div></div>';
      if (g.more) out.extra += html; else out.main += html;
    });
    return out;
  }
  function renderGames() {
    var g = gamesHtml(state);
    C.$('lottoGames').innerHTML = g.main +
      '<button type="button" class="btn ghost" id="moreBtn" aria-expanded="' + more + '" aria-controls="moreGames">보조 오행(희신)+추첨일 일진 상생 조합 ' + (more ? '접기' : '더 보기') + '</button>' +
      '<div id="moreGames"' + (more ? '' : ' hidden') + '>' + g.extra + '</div>';
    C.$('moreBtn').addEventListener('click', function () { more = !more; renderGames(); });
  }

  function render(r, box, form) {
    if (r.error) { C.error(box, r.error); return; }
    var sc = scores(r), dayEl = E.STEM_EL[r.pillars.day.stem], yong = pickYong(sc, dayEl), hee = genBy(yong), dr = nextDraw();
    var dj = E.compute({ calendar: 'solar', y: dr.date.y, m: dr.date.m, d: dr.date.d, timeKnown: false, placeIndex: 0 });
    var ds = r.pillars.day.stem, dEl = E.STEM_EL[dj.pillars.day.stem];
    var dGod = E.tenGod(ds, dj.pillars.day.stem), dGodB = E.tenGod(ds, E.brMainStem(dj.pillars.day.branch));
    var key = [form.querySelector('[name=acal]').value, r.solar.y, r.solar.m, r.solar.d, r.timeKnown ? r.hour + ':' + r.minute : 'x'].join('-');
    more = false;
    state = { r: r, yong: yong, hee: hee, dEl: dEl, draw: dr, seq: 0, key: key };
    var cards = window.SajuCards.html(r, 'lotto');
    var h = C.warningsHtml(r) + C.metaLine(r);
    h += '<p class="lead" style="margin-top:8px">쉬운 말로 먼저 풀어 보았어요. 명식표와 전문 용어는 아래 ‘자세히 보기’에 모아 두었습니다.</p>';
    h += cards.html;
    h += '<h2>오행 수리 번호 5게임</h2><div class="fun-note"><strong>다가오는 추첨: 제' + dr.round + '회 · ' + dr.date.y + '.' + dr.date.m + '.' + dr.date.d + '(토)</strong><br>추첨일 일진: ' + dj.pillars.day.ko + '(' + dj.pillars.day.hanja + ') · 내 일간 기준 ' + dGod + '·' + dGodB + '(' + groupOf(dGod) + ')<br><span class="small">' + DRAW_GOD[groupOf(dGod)] + '</span></div>';
    h += '<div class="legend">' + EL.map(function (n, i) { return '<span class="' + C.EL_CLASS[i] + '">' + n + ' ' + EL_DIGIT_TEXT[i] + '</span>'; }).join('') + '</div>';
    h += '<div id="lottoGames"></div><div class="actions"><button type="button" class="btn ghost" id="reroll">같은 규칙으로 다른 조합 뽑기</button></div>';
    h += '<p class="disclaimer"><strong>오행으로 재미 삼아 고른 번호이며, 당첨확률은 모든 조합이 동일합니다.</strong> 오행·일진은 번호의 당첨과 아무 관련이 없습니다. 실제 구매와 당첨 확인은 동행복권 공식 홈페이지(dhlottery.co.kr)에서 하세요. 사주 풀이는 재미·참고용이며 예언이나 금융·법률 조언이 아닙니다.</p>';
    h += '<details class="easy-more"><summary>자세히 보기 · 명식표와 용신</summary>';
    h += '<h3>내 명식표</h3>' + C.pillarGrid(r);
    h += '<p class="small">천간(위)·지지(아래)의 한자·한글과 오행 색, 일간 기준 십성입니다. 절기 기준: ' + r.jie.prev + ' ' + C.kst(r.jie.prevTime) + ' ~ ' + r.jie.next + ' ' + C.kst(r.jie.nextTime) + ' (한국시간)</p>' + C.notesHtml(r);
    h += '<h3>오행 점수와 용신</h3><table class="score"><thead><tr><th>오행</th><th>점수</th><th>번호 끝수</th></tr></thead><tbody>' +
      sc.map(function (v, i) { return '<tr><td><span class="chip ' + C.EL_CLASS[i] + '">' + EL[i] + ' ' + C.EL_HANJA[i] + '</span>' + (i === yong ? ' 용신' : i === hee ? ' 희신' : '') + '</td><td>' + v + '</td><td>' + EL_DIGIT_TEXT[i] + '</td></tr>'; }).join('') + '</tbody></table>';
    h += '<p class="small">글자마다 1점, 태어난 달의 지지(월지)는 ' + MONTH_WEIGHT + '점으로 셉니다. 점수가 가장 낮은 오행을 이 사이트에서는 ‘용신’(부족한 오행), 그 오행을 생해 주는 오행을 ‘희신’이라 부릅니다. 고전의 용신 판정(억부·조후·통관)을 대신하는 것이 아니라 번호를 나누기 위한 단순 규칙입니다.</p>';
    h += '<p>' + YONG_TEXT[yong] + ' 희신은 ' + EL[hee] + '(' + C.EL_HANJA[hee] + ')입니다.</p>';
    h += '<h3>재물을 대하는 성향 읽기</h3><ul class="plain">' + wealthText(r).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
    h += '<p class="small">일간의 힘은 ' + r.strength + '(돕는 기운 ' + Math.round(r.supportRatio * 100) + '%, 실전 가점 방식)로 계산했습니다. 소비·저축 습관을 돌아보는 참고용이며 금융 조언이 아닙니다.</p>';
    h += '</details>';
    C.show(box, h);
    renderGames();
    C.$('reroll').addEventListener('click', function () { state.seq++; renderGames(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = C.$('sajuForm'); if (!form) return;
    C.initForm(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var box = C.$('sajuResult'), o = C.readPerson(form, 'a');
      if (o.error) { C.error(box, o.error); return; }
      render(C.safeCompute(o), box, form);
    });
    C.$('sajuSample').addEventListener('click', function () { C.setSample(form, 'a', 1990, 5, 15, 14, 30); if (form.gender) form.gender.value = 'M'; form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); });
  });
  window.SajuLotto = { pool: pool, elOf: elOf };
})();
