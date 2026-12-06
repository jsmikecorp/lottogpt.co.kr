/* 사주 원국 화면 — 입력값은 이 브라우저 안에서만 계산하고 저장·전송하지 않는다. */
(function () {
  'use strict';
  var E = window.SajuEngine;
  var EL_CLASS = ['el-wood', 'el-fire', 'el-earth', 'el-metal', 'el-water'];
  var EL_HANJA = ['木', '火', '土', '金', '水'];

  var DAY_TEXT = {
    '갑': ['곧게 뻗는 큰 나무', '방향이 정해지면 오래 밀고 가는 편입니다. 원칙과 체면을 중요하게 여기고, 남에게 기대기보다 앞장서는 쪽을 택합니다.', '굽히는 데 서툴러 갈등이 생기면 끝까지 버티다 손해를 보기도 합니다. 물러설 선을 미리 정해 두면 편합니다.'],
    '을': ['덩굴과 화초', '환경에 맞춰 자리를 찾는 적응력이 좋습니다. 사람 사이의 분위기를 빨리 읽고, 부드럽게 원하는 것을 얻어 냅니다.', '남의 눈치를 많이 보다가 정작 자기 몫을 늦게 챙기는 일이 있습니다. 원하는 것을 먼저 말하는 연습이 도움이 됩니다.'],
    '병': ['한낮의 태양', '밝고 드러나는 기운입니다. 분위기를 띄우고 사람을 모으는 데 강하며, 숨기기보다 보여 주는 방식으로 일합니다.', '열이 빨리 오르고 빨리 식어 마무리가 약해질 수 있습니다. 시작한 일의 끝 날짜를 정해 두면 좋습니다.'],
    '정': ['등불과 촛불', '조용하지만 오래 타는 집중력이 있습니다. 섬세하게 사람을 챙기고, 한 분야를 깊게 파고드는 데 유리합니다.', '속으로 쌓아 두는 편이라 서운함이 늦게 터집니다. 작은 불편은 그때그때 말하는 편이 관계에 낫습니다.'],
    '무': ['넓은 산과 둑', '묵직하고 믿음직한 인상입니다. 여러 사람의 의견을 받아 주고, 쉽게 흔들리지 않아 중재 역할을 자주 맡습니다.', '변화가 느려 기회를 흘려보내기도 합니다. 결정 기한을 스스로 정하면 장점이 살아납니다.'],
    '기': ['논밭의 흙', '실속을 챙기고 사람을 길러 내는 기운입니다. 꼼꼼하게 관리하고, 맡은 일을 차근차근 키워 갑니다.', '걱정이 많아 일을 스스로 크게 만들 수 있습니다. 확인할 수 있는 사실부터 정리하면 불안이 줄어듭니다.'],
    '경': ['단단한 쇠와 바위', '결단이 빠르고 의리를 중시합니다. 해야 할 일이면 미루지 않고 처리하며, 위기에서 오히려 침착해집니다.', '말이 직설적이라 의도보다 세게 전달되기 쉽습니다. 결론 전에 이유를 한 문장 붙이면 오해가 줄어듭니다.'],
    '신': ['다듬은 보석과 칼', '기준이 높고 감각이 예민합니다. 완성도를 챙기고, 자신만의 취향과 원칙이 분명합니다.', '스스로에게도 남에게도 엄격해 피로가 쌓입니다. 80점에서 멈추는 일을 일부러 만들어 보세요.'],
    '임': ['큰 강과 바다', '생각의 폭이 넓고 흐름을 읽는 눈이 있습니다. 여러 사람과 정보를 연결하고, 막히면 다른 길로 돌아갑니다.', '관심이 넓어 한곳에 오래 머물지 못할 수 있습니다. 우선순위 세 가지만 남기는 습관이 도움이 됩니다.'],
    '계': ['비와 이슬', '조용히 스며드는 지혜가 있습니다. 관찰력이 좋고 남이 놓친 것을 발견하며, 상황에 맞게 유연하게 움직입니다.', '생각이 많아 실행이 늦어질 수 있습니다. 작게라도 먼저 해 보고 고치는 방식이 잘 맞습니다.']
  };
  var EL_MANY = [
    '목이 많아 계획과 성장 욕구가 강합니다. 벌여 놓은 일이 많아지기 쉬우니 마무리 순서를 정해 두세요.',
    '화가 많아 표현력과 추진력이 큽니다. 감정이 빨리 달아오르니 중요한 결정은 하루 묵혀 보세요.',
    '토가 많아 안정과 책임감을 중시합니다. 변화가 필요한 순간에도 버티려는 경향이 있으니 작은 변화부터 시도해 보세요.',
    '금이 많아 기준과 결단이 분명합니다. 날카로운 말이 관계를 다치게 하지 않도록 표현을 한 번 다듬어 보세요.',
    '수가 많아 생각이 깊고 정보에 밝습니다. 걱정이 생각을 덮지 않도록 몸을 움직이는 시간을 일정에 넣어 보세요.'];
  var EL_NONE = [
    '목이 없어 새 일을 시작하는 힘을 밖에서 빌리는 편이 좋습니다. 함께 시작해 줄 사람이나 정해진 일정이 도움이 됩니다.',
    '화가 없어 자신을 드러내는 데 소극적일 수 있습니다. 결과를 기록해 보여 주는 습관이 표현을 대신해 줍니다.',
    '토가 없어 중심을 잡는 데 에너지가 듭니다. 고정된 생활 리듬이 흔들림을 줄여 줍니다.',
    '금이 없어 끊고 정리하는 일이 어렵게 느껴질 수 있습니다. 거절 문장을 미리 준비해 두면 편합니다.',
    '수가 없어 쉬어 가며 생각을 정리하는 시간이 부족해지기 쉽습니다. 일부러 멈추는 시간을 정해 두세요.'];
  var GOD_GROUP = {
    '비겁': ['비견', '겁재', '자기 주관과 경쟁심이 강하게 드러납니다. 혼자 결정하는 일에 강하지만, 돈과 공을 나눠야 하는 자리에서는 규칙을 먼저 정해 두는 편이 좋습니다.'],
    '식상': ['식신', '상관', '표현하고 만들어 내는 힘이 두드러집니다. 말과 글, 손재주로 성과를 내기 쉽고, 틀에 갇히면 답답해합니다.'],
    '재성': ['편재', '정재', '현실 감각과 결과를 챙기는 힘이 큽니다. 숫자와 실리를 빨리 계산하지만, 사람보다 성과가 앞서 보이지 않게 신경 쓰면 좋습니다.'],
    '관성': ['편관', '정관', '책임감과 규칙을 중시하는 구조입니다. 조직과 역할 안에서 인정받기 쉽고, 스스로에게 거는 압박이 크지 않은지 살펴볼 필요가 있습니다.'],
    '인성': ['편인', '정인', '배우고 받아들이는 힘이 큽니다. 공부와 자격, 조언을 통해 길을 찾는 편이며, 생각이 행동보다 앞서지 않게 조절하면 좋습니다.']
  };
  var STRENGTH_TEXT = {
    '신강': '일간을 돕는 기운(같은 오행·나를 생하는 오행)이 많은 편입니다. 에너지가 안에 쌓이기 쉬워 표현·활동·성과로 내보낼 통로가 있을 때 잘 풀린다고 봅니다.',
    '신약': '일간을 돕는 기운이 적은 편입니다. 혼자 다 떠안기보다 배움·사람·제도의 도움을 받을 때 힘이 실린다고 봅니다.',
    '중화': '돕는 기운과 빼는 기운이 비슷합니다. 특정 방향으로 크게 치우치지 않아 상황에 따라 조절하는 힘이 있다고 봅니다.'
  };
  var STRAIGHT = {
    '신강': '힘은 충분합니다. 문제는 내보낼 곳입니다. 쌓아 두기만 하면 고집으로 보입니다.',
    '신약': '혼자 버티는 게 미덕은 아닙니다. 도움을 청하는 순서를 먼저 정하세요.',
    '중화': '무난함이 장점이지만, 기준 없이 맞추다 보면 내 것이 남지 않습니다.'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kst(d) { var t = new Date(d.getTime() + 9 * 3600000); return t.getUTCFullYear() + '.' + (t.getUTCMonth() + 1) + '.' + t.getUTCDate() + ' ' + String(t.getUTCHours()).padStart(2, '0') + ':' + String(t.getUTCMinutes()).padStart(2, '0'); }

  function fillSelects(form) {
    var place = form.querySelector('[name=place]');
    if (place && !place.options.length) {
      E.PLACES.forEach(function (p, i) { var o = document.createElement('option'); o.value = i; o.textContent = p[0]; place.appendChild(o); });
      var c = document.createElement('option'); c.value = 'custom'; c.textContent = '직접 입력'; place.appendChild(c);
    }
  }
  function readForm(form) {
    var f = function (n) { var el = form.querySelector('[name=' + n + ']'); return el ? el.value : ''; };
    var chk = function (n) { var el = form.querySelector('[name=' + n + ']'); return el ? el.checked : false; };
    var tm = form.querySelector('[name=timeMode]:checked');
    return { calendar: f('calendar'), y: f('y'), m: f('m'), d: f('d'), leap: chk('leap'), timeKnown: !tm || tm.value === 'known',
      hour: f('hour'), minute: f('minute') || 0, gender: f('gender'), placeIndex: f('place') || 0, customLon: f('lon'), customOffsetMin: Math.round(parseFloat(f('tz')) * 60),
      zasi: f('zasi') || 'same', trueSolar: chk('trueSolar'), krDst: form.querySelector('[name=krDst]') ? chk('krDst') : true };
  }
  function pillarCell(label, p, det) {
    if (!p) return '<div class="pillar empty"><div class="p-label">' + label + '</div><div class="p-none">시각 모름</div></div>';
    var se = E.STEM_EL[p.stem], be = E.BR_EL[p.branch];
    return '<div class="pillar"><div class="p-label">' + label + '</div>' +
      '<div class="p-god">' + esc(det.stemGod) + '</div>' +
      '<div class="p-char ' + EL_CLASS[se] + '"><span class="hz">' + E.STEM_H[p.stem] + '</span><span class="ko">' + E.STEM[p.stem] + ' · ' + E.EL[se] + '</span></div>' +
      '<div class="p-char ' + EL_CLASS[be] + '"><span class="hz">' + E.BR_H[p.branch] + '</span><span class="ko">' + E.BR[p.branch] + ' · ' + E.EL[be] + '</span></div>' +
      '<div class="p-god">' + esc(det.branchGod) + '</div><div class="p-hidden">지장간 ' + esc(det.hidden) + '</div></div>';
  }
  function render(r, box) {
    if (r.error) { box.innerHTML = '<div class="alert">' + esc(r.error) + '</div>'; return; }
    var P = r.pillars, det = {}; r.detail.forEach(function (x) { det[x.pos] = x; });
    var h = '';
    if (r.warnings.length) h += '<div class="alert"><strong>먼저 확인하세요</strong><ul>' + r.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>';
    var lun = r.lunar ? '음력 ' + r.lunar.y + '.' + (r.lunar.leap ? '윤' : '') + r.lunar.m + '.' + r.lunar.d : '';
    h += '<p class="meta">양력 ' + r.solar.y + '.' + r.solar.m + '.' + r.solar.d + ' · ' + lun + (r.timeKnown ? ' · ' + r.hour + '시 ' + r.minute + '분' : ' · 시각 모름') + ' · ' + esc(r.place) + ' · ' + r.zodiac + '띠</p>';
    h += '<div class="pillars">' + pillarCell('시주', P.hour, det['시']) + pillarCell('일주', P.day, det['일']) + pillarCell('월주', P.month, det['월']) + pillarCell('년주', P.year, det['년']) + '</div>';
    h += '<p class="small">위 칸은 천간(위)과 지지(아래), 그리고 일간을 기준으로 본 십성입니다. 절기 기준: ' + r.jie.prev + ' ' + kst(r.jie.prevTime) + ' ~ ' + r.jie.next + ' ' + kst(r.jie.nextTime) + ' (한국시간)</p>';
    if (r.notes.length) h += '<ul class="notes">' + r.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';

    // 오행
    var max = Math.max.apply(null, r.count) || 1, total = r.count.reduce(function (a, b) { return a + b; }, 0);
    h += '<h3>오행 분포 <span class="small">(천간·지지 ' + total + '글자 기준)</span></h3><div class="bars">';
    r.count.forEach(function (c, i) { h += '<div class="bar-row"><span class="bar-label ' + EL_CLASS[i] + '">' + E.EL[i] + ' ' + EL_HANJA[i] + '</span><span class="bar"><span class="bar-fill ' + EL_CLASS[i] + '" style="width:' + (c / max * 100) + '%"></span></span><span class="bar-num">' + c + '</span></div>'; });
    h += '</div>';
    var many = [], none = [];
    r.count.forEach(function (c, i) { if (c >= 3) many.push(i); if (c === 0) none.push(i); });
    if (many.length || none.length) h += '<ul class="plain">' + many.map(function (i) { return '<li>' + EL_MANY[i] + '</li>'; }).join('') + none.map(function (i) { return '<li>' + EL_NONE[i] + '</li>'; }).join('') + '</ul>';
    else h += '<p>오행이 비교적 고르게 퍼져 있어, 한쪽으로 크게 쏠린 성향보다 상황에 맞춰 바꾸는 힘이 있다고 봅니다.</p>';

    // 일간
    var dt = DAY_TEXT[E.STEM[P.day.stem]];
    h += '<h3>일간: ' + esc(r.dayStemName) + ' — ' + dt[0] + '</h3><p>' + dt[1] + '</p><p><strong>쉬운 말로:</strong> ' + dt[2] + '</p>';

    // 강약
    h += '<h3>일간의 힘: ' + r.strength + ' <span class="small">(돕는 기운 ' + Math.round(r.supportRatio * 100) + '%)</span></h3><p>' + STRENGTH_TEXT[r.strength] + '</p>';
    h += '<p class="small">강약 판정은 월지 3점, 다른 지지 1.5점, 천간 1점을 주는 실전 가점 방식입니다. 고전 원문 규칙이 아니라 참고용 기준입니다.</p>';

    // 십성
    var groups = Object.keys(GOD_GROUP).map(function (k) { var g = GOD_GROUP[k]; return [k, (r.gods[g[0]] || 0) + (r.gods[g[1]] || 0), g[2]]; }).sort(function (a, b) { return b[1] - a[1]; });
    h += '<h3>십성 분포</h3><p class="chips">' + groups.map(function (g) { return '<span class="chip">' + g[0] + ' ' + g[1] + '</span>'; }).join('') + '</p>';
    h += '<p><strong>가장 많은 ' + groups[0][0] + ':</strong> ' + groups[0][2] + '</p>';
    var zero = groups.filter(function (g) { return g[1] === 0; }).map(function (g) { return g[0]; });
    if (zero.length) h += '<p>' + zero.join('·') + '은(는) 원국에 드러나지 않습니다. 없다고 그 영역이 막힌다는 뜻은 아니며, 대운·세운에서 들어올 때 해당 주제가 두드러진다고 봅니다.</p>';

    // 대운
    if (r.daewoon) {
      h += '<h3>대운 <span class="small">(' + (r.daewoon.forward ? '순행' : '역행') + ', ' + r.daewoon.startAge + '세 시작)</span></h3><div class="dw">';
      r.daewoon.items.forEach(function (x) { h += '<div class="dw-item"><div class="small">' + x.age + '세~</div><div class="hz">' + x.hanja + '</div><div>' + x.ko + '</div><div class="small">' + x.stemGod + '·' + x.branchGod + '</div></div>'; });
      h += '</div><p class="small">대운은 출생 순간부터 다음(역행이면 이전) 절입까지의 시간을 3일=1년으로 환산해 시작 나이를 잡습니다. 나이는 만 나이 기준의 근사값입니다.</p>';
    }

    h += '<details class="straight"><summary>직설 한 줄 보기</summary><p>' + STRAIGHT[r.strength] + ' ' + dt[2] + '</p></details>';
    h += '<p class="disclaimer">사주 풀이는 전통 명리의 해석 체계를 소개하는 재미·참고용 정보입니다. 과학적으로 검증된 성격 진단이나 미래 예언이 아니며, 건강·법률·투자·진로 같은 중요한 결정은 전문가와 상의하세요.</p>';
    box.innerHTML = h;
    box.hidden = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function syncForm(form) {
    var cal = form.querySelector('[name=calendar]'), leapWrap = form.querySelector('.leap-wrap');
    if (cal && leapWrap) leapWrap.hidden = cal.value !== 'lunar';
    var tm = form.querySelector('[name=timeMode]:checked'), tw = form.querySelector('.time-wrap');
    if (tw) tw.hidden = tm && tm.value !== 'known';
    var pl = form.querySelector('[name=place]'), cw = form.querySelector('.custom-wrap');
    if (pl && cw) cw.hidden = pl.value !== 'custom';
  }

  function initCalc() {
    var form = $('sajuForm'); if (!form) return;
    fillSelects(form); syncForm(form);
    form.addEventListener('change', function () { syncForm(form); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      setTimeout(function () {
        try { render(E.compute(readForm(form)), $('sajuResult')); }
        catch (err) { $('sajuResult').hidden = false; $('sajuResult').innerHTML = '<div class="alert">계산 중 문제가 생겼습니다. 날짜를 다시 확인해 주세요.</div>'; if (window.console) console.warn(err); }
        btn.disabled = false;
      }, 10);
    });
    var sample = $('sajuSample');
    if (sample) sample.addEventListener('click', function () {
      form.calendar.value = 'solar'; form.y.value = 1990; form.m.value = 5; form.d.value = 15;
      form.querySelector('[name=timeMode][value=known]').checked = true; form.gender.value = 'M'; form.hour.value = 14; form.minute.value = 30; form.place.value = 0; syncForm(form);
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
    });
  }

  // 궁합(두 사람 일간·오행)
  var REL_TEXT = [
    '두 사람의 일간이 같은 오행입니다. 생각하는 방식이 비슷해 말이 잘 통하는 반면, 둘 다 같은 것을 원할 때는 양보 순서를 정해 두면 좋습니다.',
    'A가 B를 생해 주는 관계입니다. A가 챙기고 B가 받는 흐름이 자연스럽게 생기기 쉬워, 받는 쪽이 고마움을 자주 표현하면 균형이 맞습니다.',
    'A가 B를 극하는 관계입니다. A가 주도하고 B가 맞추는 장면이 많아질 수 있으니, 중요한 결정은 번갈아 정하는 규칙이 도움이 됩니다.',
    'B가 A를 극하는 관계입니다. B가 주도하고 A가 맞추는 장면이 많아질 수 있으니, A가 원하는 것을 먼저 말하는 시간이 필요합니다.',
    'B가 A를 생해 주는 관계입니다. B가 챙기고 A가 받는 흐름이 생기기 쉬워, A가 먼저 표현하고 보답하면 관계가 오래갑니다.'];
  function initGunghap() {
    var form = $('ghForm'); if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var box = $('ghResult'), people = [];
      ['a', 'b'].forEach(function (k) {
        var tm = form[k + 'time'].value;
        var hasTime = tm !== '';
        people.push(E.compute({ calendar: form[k + 'cal'].value, y: form[k + 'y'].value, m: form[k + 'm'].value, d: form[k + 'd'].value, leap: form[k + 'leap'].checked,
          timeKnown: hasTime, hour: hasTime ? tm.split(':')[0] : 12, minute: hasTime ? tm.split(':')[1] : 0, placeIndex: 0, zasi: 'same', trueSolar: false, krDst: true }));
      });
      var err = people.filter(function (p) { return p.error; })[0];
      if (err) { box.hidden = false; box.innerHTML = '<div class="alert">' + esc(err.error) + '</div>'; return; }
      var A1 = people[0], B1 = people[1], rel = E.dayRelation(A1.pillars.day.stem, B1.pillars.day.stem);
      var comp = []; for (var i = 0; i < 5; i++) { if (A1.count[i] === 0 && B1.count[i] >= 2) comp.push('B가 A에게 없는 ' + E.EL[i] + '을(를) 채워 줍니다'); if (B1.count[i] === 0 && A1.count[i] >= 2) comp.push('A가 B에게 없는 ' + E.EL[i] + '을(를) 채워 줍니다'); }
      var h = '<div class="pair">' + [['A', A1], ['B', B1]].map(function (x) { var p = x[1].pillars.day; return '<div class="pair-card"><div class="small">' + x[0] + '의 일주</div><div class="hz ' + EL_CLASS[E.STEM_EL[p.stem]] + '">' + p.hanja + '</div><div>' + p.ko + '일주 · ' + x[1].dayElement + ' 일간</div><div class="small">오행 ' + x[1].count.map(function (c, i) { return E.EL[i] + c; }).join(' ') + '</div></div>'; }).join('') + '</div>';
      h += '<h3>' + rel.rel + '</h3><p>' + REL_TEXT[rel.code] + '</p>';
      if (rel.combo) h += '<p><strong>천간합:</strong> 두 일간이 서로 합(合)하는 짝입니다. 명리에서는 서로 끌리는 인연으로 풀이하는 경우가 많습니다.</p>';
      h += comp.length ? '<p><strong>오행 보완:</strong> ' + comp.join(', ') + '.</p>' : '<p><strong>오행 보완:</strong> 한쪽에 없는 오행을 다른 쪽이 크게 채워 주는 구조는 뚜렷하지 않습니다.</p>';
      h += '<p class="disclaimer">일간 관계는 궁합을 보는 여러 방법 중 하나일 뿐이며, 두 사람의 관계를 결정하지 않습니다. 재미로 대화 소재 삼아 보세요.</p>';
      box.innerHTML = h; box.hidden = false; box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  document.addEventListener('DOMContentLoaded', function () { initCalc(); initGunghap(); });
})();
