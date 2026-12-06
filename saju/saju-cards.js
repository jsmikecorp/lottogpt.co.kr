/* 사주 풀이 카드 — 쉬운 말, 규칙 기반(같은 입력·같은 날짜면 같은 결과). 엔진 계산은 바꾸지 않는다. */
(function () {
  'use strict';
  var E = window.SajuEngine, C = window.SajuCommon;
  var GROUPS = [['비겁', '비견', '겁재'], ['식상', '식신', '상관'], ['재성', '편재', '정재'], ['관성', '편관', '정관'], ['인성', '편인', '정인']];
  var DOW = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  var DOW_SHORT = ['일', '월', '화', '수', '목', '금', '토'];
  var DIR = [
    { main: '동쪽', sub: '동남쪽', color: '초록·연두', el: '목' },
    { main: '남쪽', sub: '동남쪽', color: '빨강·주황', el: '화' },
    { main: '서남쪽', sub: '동북쪽', color: '노랑·갈색', el: '토' },
    { main: '서쪽', sub: '서북쪽', color: '흰색·은색', el: '금' },
    { main: '북쪽', sub: '서북쪽', color: '남색·검정', el: '수' }
  ];
  function groupOf(god) { for (var i = 0; i < 5; i++) if (GROUPS[i].indexOf(god) > 0) return GROUPS[i][0]; return ''; }
  function gen(e) { return (e + 1) % 5; }
  function genBy(e) { return (e + 4) % 5; }
  function esc(s) { return C.esc(s); }
  function kstToday(off) {
    var t = new Date(Date.now() + 9 * 3600000 + (off || 0) * 86400000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() };
  }
  function addDays(y, m, d, n) {
    var t = new Date(Date.UTC(y, m - 1, d) + n * 86400000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() };
  }
  function fmtDay(p) { return p.m + '월 ' + p.d + '일 ' + DOW[p.dow]; }
  function fmtRange(a, b) { return a.m + '/' + a.d + '–' + b.m + '/' + b.d; }
  function yongHee(r) {
    var s = [0, 0, 0, 0, 0], dayEl = E.STEM_EL[r.pillars.day.stem];
    [['year', 1, 1], ['month', 1, 2.5], ['day', 1, 1], ['hour', 1, 1]].forEach(function (x) {
      var p = r.pillars[x[0]]; if (!p) return;
      s[E.STEM_EL[p.stem]] += x[1]; s[E.BR_EL[p.branch]] += x[2];
    });
    var min = Math.min.apply(null, s), cand = [];
    s.forEach(function (v, i) { if (v === min) cand.push(i); });
    var order = [genBy(dayEl), dayEl, gen(dayEl), gen(gen(dayEl)), genBy(genBy(dayEl))];
    var yong = cand[0];
    for (var i = 0; i < order.length; i++) if (cand.indexOf(order[i]) >= 0) { yong = order[i]; break; }
    return { scores: s, yong: yong, hee: genBy(yong), yongGod: groupOf(E.tenGod(r.pillars.day.stem, yong * 2)) };
  }
  function favGroups(strength, yongGod) {
    if (strength === '신강') return ['식상', '재성', '관성'];
    if (strength === '신약') return ['인성', '비겁'];
    return [yongGod, yongGod === '인성' ? '식상' : '인성'];
  }
  function dayInfo(r, yh, y, m, d) {
    var dt = addDays(y, m, d, 0);
    var day = E.compute({ calendar: 'solar', y: y, m: m, d: d, timeKnown: false, placeIndex: 0 }).pillars.day;
    var god = E.tenGod(r.pillars.day.stem, day.stem);
    var group = groupOf(god);
    var stemEl = E.STEM_EL[day.stem], brEl = E.BR_EL[day.branch];
    var rel = E.branchRelation(r.pillars.day.branch, day.branch);
    var score = 0;
    if (stemEl === yh.yong || brEl === yh.yong) score += 2;
    if (stemEl === yh.hee || brEl === yh.hee) score += 1;
    var fav = favGroups(r.strength, yh.yongGod);
    if (fav.indexOf(group) >= 0) score += 2;
    else if (r.strength === '중화') score += 1;
    if (rel === 'harmony') score += 1;
    if (rel === 'clash') score -= 1;
    var grade = score >= 3 ? '대길' : score >= 1 ? '길' : '평길';
    return { y: y, m: m, d: d, dow: dt.dow, day: day, god: god, group: group, stemEl: stemEl, brEl: brEl, rel: rel, score: score, grade: grade };
  }
  function weekSpan(offsetWeeks) {
    var t = kstToday(0), start = addDays(t.y, t.m, t.d, -t.dow + offsetWeeks * 7), days = [];
    for (var i = 0; i < 7; i++) days.push(addDays(start.y, start.m, start.d, i));
    return { start: days[0], end: days[6], days: days };
  }

  /* ---------- 사이트별 문장 (복붙 없이 다른 말투) ---------- */
  var DAY_L = {
    today: {
      '식상': { s: '오늘은 떠오른 생각을 가볍게 실행해 보기 좋아요.', b: '머릿속 계획을 한 줄만 적어 두면 저녁에 쓸모가 생깁니다. 큰 결정보다 작은 정리가 잘 맞아요.' },
      '재성': { s: '오늘은 들어온 것과 나간 것을 맞춰 보기 좋은 날이에요.', b: '장바구니나 고정 지출을 한 번 들여다보면 마음이 놓입니다. 즉흥적인 큰 결제는 하루만 미뤄 보세요.' },
      '관성': { s: '오늘은 약속과 순서를 지키면 일이 풀려요.', b: '규칙이 답답하게 느껴져도, 오늘은 그 틀이 길을 만들어 줍니다. 마감이 있으면 오전에 손대 보세요.' },
      '인성': { s: '오늘은 배우고 정리하는 쪽이 이득이에요.', b: '새로운 정보 하나를 천천히 소화해 보세요. 서두른 결정은 내일로 넘겨도 괜찮습니다.' },
      '비겁': { s: '오늘은 혼자 버티기보다 한 사람과 맞춰 가는 게 낫습니다.', b: '몫을 나누는 이야기가 나올 수 있어요. 내 선만 분명히 하면 관계는 오히려 편해집니다.' }
    },
    tomorrow: {
      '식상': { s: '내일은 손을 움직이면 답답함이 풀리는 날이에요.', b: '구상만 늘리기보다 짧게 실행해 보는 쪽이 잘 맞습니다. 지출은 이미 적어 둔 항목만 건드리는 편이 편해요.' },
      '재성': { s: '내일은 실속을 보되, 서두른 거래는 피하세요.', b: '가격을 비교하거나 자료를 모아 두면 나중에 도움이 됩니다. 한 번에 크게 움직이기보다 나눠서 보세요.' },
      '관성': { s: '내일은 시간 약속을 지키는 일이 힘이 됩니다.', b: '윗사람이나 규칙과 마주치는 장면이 있을 수 있어요. 미리 준비해 두면 긴장보다 든든함이 남습니다.' },
      '인성': { s: '내일은 한 박자 쉬어 가도 흐름이 깨지지 않아요.', b: '책을 보거나 정리를 하면 에너지가 돌아옵니다. 사람을 많이 만나기보다 집중할 시간을 남겨 두세요.' },
      '비겁': { s: '내일은 내 몫과 남의 몫을 분명히 해 두세요.', b: '비슷한 처지의 사람과 이야기하면 힌트를 얻기 쉽습니다. 다만 경쟁처럼 느껴지면 한 걸음만 물러나 보세요.' }
    }
  };
  var DAY_S = {
    today: {
      '식상': { s: '오늘은 하고 싶은 말을 가볍게 꺼내 보기 좋아요.', b: '무거운 고백보다 짧은 안부가 잘 통합니다. 표정이 먼저 웃으면 대화도 따라와요.' },
      '재성': { s: '오늘은 현실 이야기를 꺼내도 분위기가 괜찮을 때예요.', b: '밥 메뉴나 일정처럼 구체적으로 정하는 대화가 잘 풀립니다. 마음에 드는 건 돌려 말하지 않아도 돼요.' },
      '관성': { s: '오늘은 서로의 선을 존중하면 대화가 편해져요.', b: '약속 시간을 지키는 작은 성의가 호감으로 읽히기 쉽습니다. 서운한 말은 한 번 고른 뒤에 전해 보세요.' },
      '인성': { s: '오늘은 들어 주는 쪽이 더 매력적으로 보여요.', b: '조언을 구하거나 오래된 이야기를 꺼내도 따뜻합니다. 서두르지 않는 템포가 잘 맞아요.' },
      '비겁': { s: '오늘은 비슷한 결의 사람과 수다 떨기 좋은 날이에요.', b: '같이 웃는 시간이 오해가 쌓이는 시간보다 이득입니다. 서로를 비교하는 말은 잠시 내려놓아 보세요.' }
    },
    tomorrow: {
      '식상': { s: '내일은 가벼운 약속이 긴 이야기보다 잘 맞아요.', b: '카페나 짧은 산책처럼 부담 없는 만남이 무난합니다. 하고 싶은 말은 한 문장만 준비해 두세요.' },
      '재성': { s: '내일은 취향을 솔직하게 밝혀도 어색하지 않아요.', b: '선물을 고르거나 장소를 정하는 재미가 있습니다. 비용을 맞춰 보는 대화도 생각보다 부드러울 수 있어요.' },
      '관성': { s: '내일은 약속을 지키는 모습이 신뢰를 쌓아 줍니다.', b: '서로 바쁜 날이면 미리 시간을 알려 주는 것만으로도 충분합니다. 감정보다 태도가 먼저 보이는 하루예요.' },
      '인성': { s: '내일은 느린 대화가 오히려 가까워지는 길이에요.', b: '오래된 친구나 조언을 주는 사람과 연락이 잘 맞습니다. 새로운 만남은 무리하지 않아도 돼요.' },
      '비겁': { s: '내일은 내 페이스를 지키면서 어울려 보세요.', b: '같이 있고 싶다는 마음을 솔직히 말해도 좋습니다. 다만 상대의 속도를 한 번만 확인해 보세요.' }
    }
  };
  function relLine(info, site, which) {
    var el = E.EL[info.brEl], tomo = which === 'tomorrow';
    if (info.rel === 'harmony') {
      if (site === 'lotto') return tomo ? '내일 일진은 내 일주와 잘 맞아, 사람과 일이 한쪽으로 모이기 쉬워요.' : '내 일주와 잘 맞는 지지라 사람과 일이 한쪽으로 잘 모입니다.';
      return tomo ? '내일은 내 일주와 잘 맞는 지지라 만남이 부드럽게 이어지기 쉬워요.' : '내 일주와 잘 맞는 지지라 사람과 흐름이 부드럽게 붙습니다.';
    }
    if (info.rel === 'clash') {
      if (site === 'lotto') return tomo ? '내일은 내 일주와 살짝 부딪히니, 큰 숫자는 하루 미뤄 두는 편이 낫습니다.' : '내 일주와 살짝 부딪히는 날이라, 말은 짧게 하고 숫자는 한 번 더 보세요.';
      return tomo ? '내일은 내 일주와 살짝 엇갈리니, 말투만 고르면 충분합니다.' : '내 일주와 살짝 엇갈리는 날이라, 말투만 부드럽게 고르면 충분합니다.';
    }
    if (site === 'lotto') return tomo ? '내일 일진의 지지도 ' + el + ' 기운이에요. 흐름만 보면 무리할 필요는 없어요.' : '일진의 지지는 ' + el + ' 기운이에요. 리듬만 맞추면 평범한 하루도 쓸 만합니다.';
    return tomo ? '내일 일진의 지지도 ' + el + ' 기운이에요. 평소 템포를 지키면 충분합니다.' : '일진의 지지는 ' + el + ' 기운이에요. 무리한 연출보다 평소 템포가 잘 맞습니다.';
  }
  function yongLine(info, yh, site) {
    var hit = [];
    if (info.stemEl === yh.yong || info.brEl === yh.yong) hit.push('부족한 ' + E.EL[yh.yong] + ' 기운');
    if (info.stemEl === yh.hee || info.brEl === yh.hee) hit.push('도와주는 ' + E.EL[yh.hee] + ' 기운');
    if (!hit.length) return site === 'lotto' ? '내 부족한 기운이 크게 드러나는 날은 아니니, 기본 리듬을 지키면 됩니다.' : '특별한 기운이 세게 들어오는 날은 아니니, 평소처럼 편안하게 가도 돼요.';
    return site === 'lotto' ? '오늘은 ' + hit.join('과 ') + '이 들어와 흐름이 한결 수월합니다.'.replace('오늘은', '') : '이 날은 ' + hit.join('과 ') + '이 보여서 마음이 한결 놓입니다.';
  }
  // fix awkward replace - write properly in dayBody

  function dayBody(site, info, yh, pack, which) {
    var yongBit = '', hit = [], tomo = which === 'tomorrow';
    if (info.stemEl === yh.yong || info.brEl === yh.yong) hit.push('부족한 ' + E.EL[yh.yong] + ' 기운');
    if (info.stemEl === yh.hee || info.brEl === yh.hee) hit.push('도와주는 ' + E.EL[yh.hee] + ' 기운');
    if (hit.length) {
      if (site === 'lotto') yongBit = tomo ? ('내일은 ' + hit.join(', ') + '이 들어와 숨통이 트일 수 있어요. ') : ('이 날에는 ' + hit.join(', ') + '이 들어와 일이 한결 수월합니다. ');
      else yongBit = tomo ? ('내일은 ' + hit.join(', ') + '이 비쳐서 마음이 한결 놓일 수 있어요. ') : ('이 날에는 ' + hit.join(', ') + '이 보여서 마음이 한결 놓입니다. ');
    }
    return pack.b + ' ' + yongBit + relLine(info, site, which);
  }

  function weekText(site, kind, best, nGood, range, fav) {
    var days = best.map(function (x) { return DOW_SHORT[x.dow] + '요일'; }).join(', ');
    if (site === 'lotto') {
      if (kind === 'this') return {
        s: nGood >= 4 ? '이번 주는 실속을 챙기기 좋은 날이 많아요.' : (nGood >= 2 ? '이번 주는 고른 날에만 힘을 쓰면 충분해요.' : '이번 주는 지키는 쪽이 마음이 편해요.'),
        b: (days ? days + ' 즈음이 비교적 수월합니다. ' : '') + '큰 결정보다 장부와 일정을 정리하는 데 쓰면 잘 맞아요. 모든 날이 같지는 않으니, 편한 날에만 집중해 보세요.'
      };
      return {
        s: nGood >= 4 ? '다음 주는 움직이기 좋은 날이 넓게 열려 있어요.' : (nGood >= 2 ? '다음 주는 날을 골라 움직이면 낭비가 줄어요.' : '다음 주는 새 일을 벌기보다 손질하는 주에 가까워요.'),
        b: (days ? '눈여겨볼 날은 ' + days + '입니다. ' : '') + '자료를 모아 두었다가 좋은 날에 처리하는 식이 잘 맞습니다. 한 주에 모든 것을 해치우려 하진 마세요.'
      };
    }
    if (kind === 'this') return {
      s: nGood >= 4 ? '이번 주는 사람 만나는 흐름이 한결 부드러워요.' : (nGood >= 2 ? '이번 주는 날을 골라 마음을 전하면 좋아요.' : '이번 주는 밀도를 낮춰도 관계가 멀어지지 않아요.'),
      b: (days ? days + '에 짧은 만남이나 안부가 잘 통합니다. ' : '') + '거창한 이벤트보다 작은 연락이 오래 남아요. 바쁜 날은 미루는 용기도 필요해요.'
    };
    return {
      s: nGood >= 4 ? '다음 주는 함께하는 시간이 자연스럽게 늘어날 수 있어요.' : (nGood >= 2 ? '다음 주는 좋은 날을 표시해 두고 약속을 잡아 보세요.' : '다음 주는 관계를 점검하는 조용한 주에 가까워요.'),
      b: (days ? '비교적 편한 날은 ' + days + '입니다. ' : '') + '새로운 만남보다 이미 아는 사람과 깊이를 더하는 쪽이 무난해요. 상대의 일정부터 물어보면 실패가 줄어요.'
    };
  }

  function staticCards(site, r, yh) {
    var d = DIR[yh.yong], d2 = DIR[yh.hee], yongG = yh.yongGod;
    var person = {
      '비겁': site === 'lotto' ? '같이 계산하고 역할을 나눠 줄 동료' : '비슷한 속도의 친구, 같이 웃어 주는 사람',
      '식상': site === 'lotto' ? '아이디어를 실행으로 옮겨 주는 실무형 후배' : '말을 예쁘게 꺼내 주는 가벼운 사람',
      '재성': site === 'lotto' ? '숫자와 결과로 이야기하는 실무 파트너' : '취향이 분명하고 현실을 챙겨 주는 사람',
      '관성': site === 'lotto' ? '기준이 분명하고 약속을 지키는 선배' : '선이 분명하면서도 예의를 지키는 사람',
      '인성': site === 'lotto' ? '가르치고 정리해 주는 조언자' : '오래 들어 주고 방향을 함께 찾아 주는 사람'
    }[yongG];
    var place = {
      0: site === 'lotto' ? '나무 많은 산책로, 창가 도서관, 초록이 보이는 창가 자리' : '공원 벤치, 식물 많은 카페, 아침 산책길',
      1: site === 'lotto' ? '햇살 좋은 식당, 밝은 남쪽 좌석, 사람이 모이는 로비' : '햇살 좋은 식당, 밝은 남쪽 자리, 사람이 모이는 광장',
      2: site === 'lotto' ? '정돈된 사무실, 익숙한 단골 테이블, 집 안 밝은 구석' : '정갈한 카페, 집 근처 익숙한 가게, 창가의 안정된 자리',
      3: site === 'lotto' ? '깔끔한 회의실, 금속·유리가 있는 공간, 정돈된 책상' : '갤러리, 정돈된 카페, 흰 빛이 도는 담백한 공간',
      4: site === 'lotto' ? '강변이나 호숫가, 조용한 차 한 잔 하는 자리, 서가' : '물 가까운 산책로, 조용한 심야 카페, 빗소리 들리는 창가'
    }[yh.yong];
    var g = {}; GROUPS.forEach(function (x) { g[x[0]] = (r.gods[x[1]] || 0) + (r.gods[x[2]] || 0); });
    var inv, biz, exam, love, child;
    if (site === 'lotto') {
      inv = {
        s: g['재성'] >= 2 && r.strength !== '신약' ? '지키는 가운데 기회를 고르는 흐름이에요.' : (g['재성'] === 0 ? '돈은 재능이나 관계를 거쳐 들어오는 모양이에요.' : '오늘은 지키는 쪽이 마음이 더 편해요.'),
        b: '큰 수익을 노리기보다 새는 구멍부터 메우는 편이 잘 맞습니다. 이 풀이는 참고용이며, 투자 성과를 단정하지 않아요.',
        ev: '재성 ' + g['재성'] + ' · 일간 ' + r.strength
      };
      biz = {
        s: g['식상'] && g['재성'] ? '만들어 낸 것을 결과로 연결하는 힘이 있어요.' : (g['비겁'] >= 3 ? '혼자 다 쥐기보다 역할을 나누는 쪽이 편해요.' : '기본을 쌓는 사업 리듬이 잘 맞아요.'),
        b: '새 일을 벌기 전에 맡은 일의 마감을 먼저 보세요. 사람과 규칙을 소홀히 하지 않으면 길이 넓어집니다.',
        ev: '식상 ' + g['식상'] + ' · 재성 ' + g['재성']
      };
      exam = {
        s: g['인성'] >= 2 || r.strength === '신약' ? '차근히 외우고 확인하는 방식이 점수로 이어져요.' : '핵심만 골라 반복하는 공부가 잘 맞아요.',
        b: '시험운은 합격 여부를 알려 주지 않아요. 다만 오늘은 산만함을 줄이고, 이미 본 부분을 한 번 더 점검하는 쪽이 유리합니다.',
        ev: '인성 ' + g['인성'] + ' · 관성 ' + g['관성']
      };
      love = {
        s: g['재성'] + g['관성'] >= 2 ? '마음을 전할 때 실속 있는 표현이 잘 통해요.' : '서두르지 않는 호감이 더 오래 가요.',
        b: '만남이나 이별을 단정하지는 않아요. 함께하는 시간보다 태도를 먼저 보면 오해가 줄어요.',
        ev: '재성 ' + g['재성'] + ' · 관성 ' + g['관성']
      };
    } else {
      inv = {
        s: '돈 이야기에서는 서두르지 않는 편이 마음이 편해요.',
        b: '가까운 사람과 비용을 나눌 때는 미리 규칙을 정해 두세요. 이 풀이는 참고용이며, 수익을 단정하지 않아요.',
        ev: '재성 ' + g['재성'] + ' · ' + r.strength
      };
      biz = {
        s: g['식상'] >= 2 ? '하고 싶은 일을 작은 결과로 보여 주면 설득이 쉬워져요.' : '신뢰를 먼저 쌓는 일 방식이 잘 어울려요.',
        b: '관계를 바탕으로 일이 열리는 편입니다. 한 번에 판을 키우기보다, 약속한 것부터 끝내 보세요.',
        ev: '식상 ' + g['식상'] + ' · 비겁 ' + g['비겁']
      };
      exam = {
        s: '질문하고 되짚는 공부가 자신감으로 남아요.',
        b: '합격을 미리 말하진 않아요. 모르는 것을 숨기지 않고 물어보는 태도가, 이 명식에서는 큰 힘이 됩니다.',
        ev: '인성 ' + g['인성']
      };
      var doh = E.dohwa(r), hasD = doh.some(function (x) { return x.at.length; });
      love = {
        s: hasD ? '사람 사이에서의 매력이 은근히 잘 드러나는 편이에요.' : '천천히 깊어지는 호감이 더 잘 어울리는 편이에요.',
        b: (hasD ? '도화살은 사교의 매력을 보태는 보조 지표일 뿐, 연애 횟수나 바람기를 뜻하지 않아요. ' : '도화살이 없다고 매력이 없는 건 아니에요. ') + '결혼이나 이별을 단정하지 않으며, 서로의 속도를 맞추는 대화가 가장 길합니다.',
        ev: hasD ? '도화살 · 배우자궁 ' + r.pillars.day.ko : '배우자궁 ' + r.pillars.day.ko
      };
    }
    var gender = r.gender, star = gender === 'M' ? '관성' : gender === 'F' ? '식상' : '';
    if (site === 'lotto') {
      child = {
        s: star === '관성' ? '책임감 있는 태도가 아이와의 관계에서도 힘이 돼요.' : (star === '식상' ? '표현하고 가르치는 즐거움이 아이와의 시간에 잘 드러나요.' : '아이와의 시간은 가르침과 책임이 함께 가는 편이에요.'),
        b: '전통에서는 남성 사주의 자녀 별을 관성, 여성 사주는 식상으로 봅니다. 자녀 수나 성별을 정해 주진 않으며, 양육 태도를 돌아보는 참고로만 보세요.' + (star ? '' : ' 성별을 고르면 전통 기준으로 더 짚어 드려요.'),
        ev: star ? (gender === 'M' ? '남명 · 관성 ' + g['관성'] : '여명 · 식상 ' + g['식상']) : '관성 ' + g['관성'] + ' · 식상 ' + g['식상']
      };
    } else {
      child = {
        s: star === '관성' ? '아이와는 규칙과 신뢰를 먼저 나누는 편이 편해요.' : (star === '식상' ? '아이와 함께 만들고 이야기하는 시간이 잘 맞아요.' : '아이와의 관계는 따뜻함과 선이 함께일 때 편해요.'),
        b: '정석에서는 남명의 자녀 별을 관성, 여명은 식상으로 봐요. 자녀의 수나 미래를 확정하는 점은 아닙니다. 같이 있는 순간의 태도를 돌아보는 정도로만 받아들여 주세요.' + (star ? '' : ' 성별을 고르면 전통 별을 더 분명히 보여 드려요.'),
        ev: star ? (gender === 'M' ? '남명 · 관성' : '여명 · 식상') : '성별 미선택'
      };
    }
    return {
      dir: {
        s: '길한 방위는 ' + d.main + '입니다.',
        b: '자리, 출입, 여행의 첫 방향을 ' + d.main + '으로 두면 부족한 ' + d.el + ' 기운을 받기 쉽습니다. 보조 방위는 ' + d2.main + '이에요. 색은 ' + d.color + ' 계열이 잘 어울립니다.',
        ev: d.el + ' 기운 · 용신'
      },
      place: { s: place.split(', ')[0] + '이 잘 맞아요.', b: place + '처럼, ' + d.el + ' 기운이 느껴지는 곳이 편합니다. 집을 옮기라는 뜻이 아니라, 잠시 머무를 자리를 고를 때의 힌트예요.', ev: d.el + ' 기운' },
      person: { s: person + (site === 'lotto' ? '과 닿으면 일이 수월해져요.' : '과 있으면 마음이 한결 편해져요.'), b: site === 'lotto' ? '부족한 기운을 사람 쪽에서 빌리는 이치예요. 그 사람이 정답을 주지는 않지만, 함께하면 내 빈칸이 덜 허전합니다.' : '끌리는 사람의 결이 나를 편안하게 해 주는 쪽이에요. 한 사람이 전부는 아니지만, 곁에 두면 숨이 고르게 쉬어집니다.', ev: yongG },
      invest: inv, business: biz, exam: exam, love: love, child: child
    };
  }
  var ORDER_L = ['today', 'tomorrow', 'week', 'nextweek', 'invest', 'business', 'dir', 'place', 'person', 'exam', 'love', 'child'];
  var ORDER_S = ['today', 'tomorrow', 'week', 'nextweek', 'love', 'person', 'place', 'dir', 'child', 'exam', 'invest', 'business'];
  var TITLE = { today: '오늘의 운세', tomorrow: '내일의 운세', week: '이번주의 운세', nextweek: '다음주의 운세', dir: '길한 방위', place: '길한 장소', person: '길한 사람', invest: '투자 운세', business: '사업 운세', exam: '시험 운세', love: '애정 운세', child: '자녀 운세' };

  function build(r, site) {
    var yh = yongHee(r);
    var t0 = kstToday(0), t1 = kstToday(1);
    var today = dayInfo(r, yh, t0.y, t0.m, t0.d);
    var tomo = dayInfo(r, yh, t1.y, t1.m, t1.d);
    var pack = site === 'lotto' ? DAY_L : DAY_S;
    var st = staticCards(site, r, yh);
    function weekPack(kind, w) {
      var infos = w.days.map(function (p) { return dayInfo(r, yh, p.y, p.m, p.d); });
      var good = infos.filter(function (x) { return x.grade !== '평길'; }).sort(function (a, b) { return b.score - a.score; });
      var best = good.slice(0, 2);
      var nGood = good.length;
      var grade = nGood >= 5 ? '대길' : nGood >= 3 ? '길' : '평길';
      var ev = fmtRange(w.start, w.end) + ' · 좋은 날 ' + nGood + '일';
      var tx = weekText(site, kind, best, nGood, ev, favGroups(r.strength, yh.yongGod));
      return { grade: grade, ev: ev, s: tx.s, b: tx.b };
    }
    var w0 = weekPack('this', weekSpan(0)), w1 = weekPack('next', weekSpan(1));
    var cards = {
      today: { grade: today.grade, ev: fmtDay(today) + ' · ' + today.day.hanja + ' · ' + today.god, s: pack.today[today.group].s, b: dayBody(site, today, yh, pack.today[today.group], 'today') },
      tomorrow: { grade: tomo.grade, ev: fmtDay(tomo) + ' · ' + tomo.day.hanja + ' · ' + tomo.god, s: pack.tomorrow[tomo.group].s, b: dayBody(site, tomo, yh, pack.tomorrow[tomo.group], 'tomorrow') },
      week: w0, nextweek: w1,
      dir: { grade: '길', ev: st.dir.ev, s: st.dir.s, b: st.dir.b },
      place: { grade: '길', ev: st.place.ev, s: st.place.s, b: st.place.b },
      person: { grade: '길', ev: st.person.ev, s: st.person.s, b: st.person.b },
      invest: { grade: r.strength === '신약' && ((r.gods['편재'] || 0) + (r.gods['정재'] || 0)) >= 3 ? '평길' : '길', ev: st.invest.ev, s: st.invest.s, b: st.invest.b },
      business: { grade: '길', ev: st.business.ev, s: st.business.s, b: st.business.b },
      exam: { grade: '평길', ev: st.exam.ev, s: st.exam.s, b: st.exam.b },
      love: { grade: '길', ev: st.love.ev, s: st.love.s, b: st.love.b },
      child: { grade: '평길', ev: st.child.ev, s: st.child.s, b: st.child.b }
    };
    return { yh: yh, today: today, tomorrow: tomo, cards: cards, order: site === 'lotto' ? ORDER_L : ORDER_S };
  }
  function html(r, site) {
    var data = build(r, site), h = '<section class="luck-grid" id="luckGrid" aria-label="사주 풀이 카드">';
    data.order.forEach(function (k) {
      var c = data.cards[k], gclass = c.grade === '대길' ? 'grade-dae' : (c.grade === '평길' ? 'grade-pyeong' : 'grade-gil');
      h += '<article class="luck-card" data-cat="' + k + '" data-sum="' + esc(c.s) + '">';
      h += '<header class="luck-head"><h3 class="luck-title">' + TITLE[k] + '</h3><span class="luck-grade ' + gclass + '">' + c.grade + '</span></header>';
      h += '<p class="luck-evid">' + esc(c.ev) + '</p>';
      h += '<p class="luck-sum">' + esc(c.s) + '</p>';
      h += '<p class="luck-body">' + esc(c.b) + '</p></article>';
    });
    return { html: h + '</section>', data: data };
  }
  window.SajuCards = { build: build, html: html, yongHee: yongHee };
})();
