"""동행복권 공식 '당첨 판매점 조회' 1등 배출 판매점 수집·페이지 생성 (2026-12-16)

사용법 (저장소 루트에서):
  python3 scripts/update_winners.py            # 없는 회차·최신 회차 수집 → data/lotto_winners.json → winners/, stores/ 페이지 생성
  python3 scripts/update_winners.py --build-only  # 수집 없이 페이지·데이터만 다시 생성
출처: https://www.dhlottery.co.kr/wnprchsplcsrch/home (공개 조회 화면이 쓰는 JSON, robots.txt 는 /resources/, /winImages/ 만 차단)
요청 사이 2초 지연. 수집에 실패해도 기존 데이터는 지우지 않는다.
"""
import json, os, sys, time, html, urllib.request, collections
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
LOTTO = "data/lotto.json"
OUT = "data/lotto_winners.json"
API = "https://www.dhlottery.co.kr/wnprchsplcsrch/selectLtWnShp.do?srchWnShpRnk=all&srchLtEpsd={n}&srchShpLctn="
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"
KST = timezone(timedelta(hours=9))
DELAY = 2.0
E = html.escape
SRC_URL = "https://www.dhlottery.co.kr/wnprchsplcsrch/home"


def fetch(n):
    last = None
    for i in range(3):
        try:
            req = urllib.request.Request(API.format(n=n), headers={"User-Agent": UA, "Referer": SRC_URL})
            with urllib.request.urlopen(req, timeout=30) as r:
                d = json.loads(r.read().decode("utf-8"))
            return (d.get("data") or {}).get("list") or []
        except Exception as e:
            last = e
            time.sleep(5 * (i + 1))
    raise RuntimeError(f"{n}회 조회 실패: {last}")


def store_row(x):
    name = (x.get("shpNm") or x.get("tradNm") or "").strip()
    addr = " ".join((x.get("rdnm") or x.get("shpAddr") or "").split())
    return {"id": str(x.get("ltShpId") or ""), "name": name, "addr": addr,
            "region": (x.get("region") or "").strip(), "type": (x.get("atmtPsvYnTxt") or "").strip()}


def first_rows(lst, n):
    rows = []
    for x in lst:
        if x.get("wnShpRnk") != 1:
            continue
        if x.get("draw") not in (None, n) and int(x.get("draw")) != int(n):
            raise RuntimeError(f"{n}회 요청에 {x.get('draw')}회 응답")
        rows.append(store_row(x))
    return rows


def merge_same(rows):
    """같은 회차에서 같은 판매점이 여러 줄이면 1등 당첨 건수로 합친다."""
    out = collections.OrderedDict()
    for r in rows:
        k = (r["id"], r["name"], r["type"])
        if k in out:
            out[k]["count"] += 1
        else:
            out[k] = dict(r, count=1)
    return list(out.values())


def collect(lotto):
    latest = int(lotto["latestRound"])
    old = {}
    if os.path.exists(OUT):
        old = {int(r["round"]): r for r in json.load(open(OUT, encoding="utf-8")).get("rounds", [])}
    result = dict(old)
    # 매주 새 회차만 추가한다. 과거 회차 백필은 하지 않는다 (저장된 가장 오래된 회차보다 이전은 건너뜀).
    floor = min(old) if old else latest
    todo = [n for n in range(latest, floor - 1, -1) if n not in old or (n == latest and not old[n].get("complete"))]
    fails = []
    for n in todo:
        try:
            rows = first_rows(fetch(n), n)
        except Exception as e:
            fails.append(str(e)); print("경고:", e); time.sleep(DELAY); continue
        # 발표 전이거나 자료가 없는 회차는 저장하지 않는다 (1회는 1등 당첨자 0명)
        if not rows and n == latest:
            time.sleep(DELAY); continue
        result[n] = {"round": n, "stores": merge_same(rows), "raw": len(rows), "complete": n != latest}
        if n == latest and rows:
            result[n]["complete"] = True
        time.sleep(DELAY)
    return result, fails


def josa(word, a, b):
    ch = word[-1] if word else ""
    if "가" <= ch <= "힣":
        return a if (ord(ch) - 0xAC00) % 28 else b
    return b


def fmt_date(d):
    y, m, dd = d.split("-")
    return f"{int(y)}년 {int(m)}월 {int(dd)}일"


def commentary(n, rows, draw):
    total = sum(r["count"] for r in rows)
    if not rows:
        w = draw.get("winners") if draw else None
        return "동행복권 당첨 판매점 조회에 이 회차의 1등 배출 판매점 정보가 없습니다." + (f" 공식 기록상 이 회차 1등 당첨자는 {w}명입니다." if w is not None else "")
    regs = collections.Counter()
    for r in rows:
        regs[r["region"] or "기타"] += r["count"]
    top = regs.most_common()
    reg_txt = ", ".join(f"{k} {v}건" for k, v in top[:4]) + (" 등" if len(top) > 4 else "")
    types = collections.Counter()
    for r in rows:
        types[r["type"] or "미표기"] += r["count"]
    t_txt = ", ".join(f"{k} {v}건" for k, v in types.most_common())
    multi = [r for r in rows if r["count"] > 1]
    s1 = f"제{n}회 1등 당첨은 모두 {total}건이며, 판매점 기준으로 {len({(r['id'], r['name']) for r in rows})}곳에서 나왔습니다."
    s2 = f"지역별로는 {reg_txt}이고, 구매 방식은 {t_txt}입니다."
    if multi:
        m = multi[0]
        s3 = f"{m['name']}({m['region']})에서는 한 회차에 {m['count']}건이 함께 나왔습니다."
    else:
        w = draw.get("winners") if draw else None
        s3 = f"1등 1건당 당첨금은 {draw.get('prize')}입니다." if draw and draw.get("prize") and draw.get("prize") != "정보 없음" else "각 판매점은 한 건씩 1등을 배출했습니다."
        if w is not None and w != total:
            s3 += f" 동행복권 당첨 결과의 1등 당첨자 수는 {w}명입니다."
    return " ".join([s1, s2, s3])


ADS = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6148439325789983" crossorigin="anonymous"></script>'
NAV = '<nav class="site-nav" aria-label="사이트 메뉴"><a href="/">로또 추첨기</a><a href="/guide/">로또 가이드</a><a href="/winners/"{w}>1등 당첨 소식</a><a href="/stores/"{s}>1등 판매점 순위</a><a href="/saju/">사주 오행 번호</a></nav>'
FOOT = '''<footer class="site-foot"><div class="wrap">
<nav aria-label="정책 및 문의"><a href="/about/">사이트 소개</a><a href="/privacy/">개인정보처리방침</a><a href="/terms/">이용약관</a><a href="/contact/">문의하기</a><a href="/guide/">로또 가이드</a><a href="/winners/">1등 당첨 소식</a><a href="/stores/">1등 판매점 순위</a><a href="/">완전무료 로또번호 추첨기 홈</a></nav>
<p>운영 LottoGPT 운영팀 · 문의 <a href="mailto:jsmikecorp@gmail.com">jsmikecorp@gmail.com</a><br>본 사이트는 재미·참고용 무료 통계 도구이며, AI 예측 서비스가 아니고 당첨을 보장하지 않습니다.</p>
<p class="ai-disclosure" style="margin:12px 0 0;font-size:12px;line-height:1.7;text-align:center;word-break:keep-all;overflow-wrap:anywhere;"><a href="/about/#ai-disclosure" style="color:inherit;text-decoration:underline;font-weight:700;">AI 활용 안내</a>: 번호는 사이트의 자체 규칙·통계와 무작위 추첨으로 만드는 재미·참고용이며, 당첨을 보장하지 않습니다. 가이드·기사 본문은 AI 도구를 활용해 초안을 작성할 수 있으며, 운영자가 발행 전에 검토합니다.</p>
<div id="footer-operator-channels" class="operator-channels" style="margin:16px 0 0;padding:14px 0 0;box-sizing:border-box;max-width:100%;border-top:1px solid rgba(127,127,127,.3);font-size:12px;text-align:center;color:inherit;"><p style="margin:0 0 6px;font-size:13px;font-weight:700;line-height:1.6;color:inherit;">운영자 채널</p><p style="margin:0 0 6px;font-size:12px;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere;color:inherit;"><a href="https://blog.naver.com/hardworkworks" target="_blank" rel="me noopener" style="color:inherit;text-decoration:underline;text-underline-offset:2px;">운영자 네이버 블로그</a> · <a href="https://x.com/6to23worker" target="_blank" rel="me noopener" style="color:inherit;text-decoration:underline;text-underline-offset:2px;">운영자 X (@6to23worker)</a></p><div style="margin-top:10px;"><p style="margin:0 0 6px;font-size:13px;font-weight:700;line-height:1.6;color:inherit;">같은 운영자가 만든 사이트</p><p style="margin:0 0 6px;font-size:12px;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere;color:inherit;"><a href="https://ssumnam.com/" style="color:inherit;text-decoration:underline;text-underline-offset:2px;font-weight:700;">썸남닷컴</a> — 이름과 사주로 재밌게 보는 썸·궁합 테스트와 연애 가이드</p><p style="margin:0 0 6px;font-size:12px;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere;color:inherit;"><a href="https://aiplancheck.net/ko/" style="color:inherit;text-decoration:underline;text-underline-offset:2px;font-weight:700;">AI가격비교</a> — AI 구독 요금과 할인 정보를 공식 출처 기준으로 비교</p></div><p style="margin:0 0 6px;font-size:12px;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere;color:inherit;"><a href="https://aiplancheck.net/ko/guides/non-developer-ai-web-app-series/" style="color:inherit;text-decoration:underline;text-underline-offset:2px;">AI 웹앱 제작기 시리즈 모아보기</a></p></div>
</div></footer>'''
STYLE = '''<style>
.wt{border-collapse:collapse;width:100%;font-size:14px;margin:6px 0 4px}
.wt th,.wt td{border:1px solid var(--line);padding:6px 7px;text-align:left;vertical-align:top;word-break:keep-all}
.wt td.n,.wt th.n{text-align:right;white-space:nowrap}
.round-card{margin-bottom:16px}
.round-card h2{margin-top:0}
.round-meta{color:var(--muted);font-size:14px;margin:2px 0 8px}
.note{font-size:14px;line-height:1.7}
.store-list{list-style:none;padding:0;margin:6px 0 8px}
.store-list li{padding:8px 0;border-bottom:1px solid var(--line)}
.store-list li:last-child{border-bottom:0}
.st-name{font-weight:700}
.st-meta{font-size:13px;color:var(--muted);margin-top:2px;word-break:keep-all}
.tag{display:inline-block;font-size:12px;padding:1px 7px;border-radius:999px;background:#eef2f7;margin-left:6px;font-weight:600}
.rank-list{list-style:none;padding:0;margin:6px 0}
.rank-list li{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)}
.rank-no{flex:0 0 34px;font-weight:800;text-align:right}
.rank-body{flex:1;min-width:0}
.rank-cnt{flex:0 0 auto;font-weight:700;white-space:nowrap}
</style>'''


def page(path, title, desc, crumb, h1, body, cur, ld=""):
    nav = NAV.format(w=' aria-current="page"' if cur == "w" else "", s=' aria-current="page"' if cur == "s" else "")
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
{ADS}
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="https://lottogpt.co.kr/{path}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#dc2626">
<meta property="og:type" content="website">
<meta property="og:site_name" content="완전무료 로또번호 추첨기">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="https://lottogpt.co.kr/{path}">
<meta property="og:image" content="https://lottogpt.co.kr/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="완전무료 로또번호 추첨기 — 역대 당첨 통계 기반 로또 6/45">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{E(title)}">
<meta name="twitter:description" content="{E(desc)}">
<meta name="twitter:image" content="https://lottogpt.co.kr/og-image.png">
<link rel="stylesheet" href="/saju/saju.css?v=20261206d">
{ld}{STYLE}
</head>
<body>
<header class="site-head"><div class="wrap"><a class="brand" href="/">완전무료 로또번호 추첨기<small>· 당첨 소식</small></a>{nav}</div></header>
<main class="wrap">
<p class="crumb">{crumb}</p>
<h1>{E(h1)}</h1>
{body}
</main>
{FOOT}
</body>
</html>
'''


def seo_ld(path, name, crumbs):
    """BreadcrumbList + WebPage JSON-LD (2026-12-21 SEO 보강)."""
    obj = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebPage", "name": name, "url": "https://lottogpt.co.kr/" + path, "inLanguage": "ko",
         "isPartOf": {"@type": "WebSite", "name": "완전무료 로또번호 추첨기", "url": "https://lottogpt.co.kr/"},
         "publisher": {"@type": "Organization", "name": "LottoGPT 운영팀", "sameAs": ["https://blog.naver.com/hardworkworks", "https://x.com/6to23worker"]}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": "https://lottogpt.co.kr" + u} for i, (n, u) in enumerate(crumbs)]}]}
    faq = PAGE_FAQ.get(path)
    if faq:
        obj["@graph"].append({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]})
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>'


def seo_faq_html(path):
    items = "".join(f'<dt><strong>{E(q)}</strong></dt><dd>{E(a)}</dd>' for q, a in PAGE_FAQ[path])
    return f'<section class="card prose seo-extra"><h2>자주 묻는 질문</h2><dl class="faq">{items}</dl></section>'


PAGE_FAQ = {
    "winners/": [
        ("로또 1등 당첨 판매점은 어디에서 확인하나요?", "동행복권 공식 홈페이지의 당첨 판매점 조회에서 회차별 1등 배출 판매점을 확인할 수 있습니다. 이 페이지는 그 공개 정보를 회차별로 모아 정리한 것입니다."),
        ("1등이 많이 나온 판매점에서 사면 당첨 확률이 높아지나요?", "아닙니다. 판매량이 많은 곳일수록 당첨 복권이 나올 기회도 많아지는 판매량 효과가 있을 뿐이며, 어느 판매점에서 사든 한 게임의 1등 확률은 8,145,060분의 1로 같습니다."),
        ("같은 판매점에서 한 회차에 1등이 여러 건 나올 수도 있나요?", "네. 한 판매점에서 같은 회차에 1등이 여러 건 나온 경우가 있으며, 이 페이지에서는 판매점별로 1등 건수를 합쳐서 표시합니다."),
    ],
    "stores/": [
        ("로또 1등이 가장 많이 나온 판매점은 어디인가요?", "집계 기간 동안 1등 배출 건수가 가장 많은 곳은 이 페이지의 순위 1위에 표시됩니다. 순위는 매주 새 회차가 반영되면 다시 계산됩니다."),
        ("1등 판매점 순위가 높은 곳에서 사면 유리한가요?", "아닙니다. 순위는 판매량의 영향을 크게 받으며, 어느 판매점에서 사든 한 게임의 1등 확률은 같습니다."),
        ("자동과 수동 중 어느 쪽이 1등이 더 잘 되나요?", "구매 방식은 당첨 확률을 바꾸지 않습니다. 방식별 1등 건수 차이는 각 방식으로 판매된 복권 수의 차이를 반영하는 것으로 보는 것이 자연스럽습니다."),
    ],
}


def src_note(updated, lo, hi):
    return (f'<p class="small">출처: <a href="{SRC_URL}" target="_blank" rel="noopener noreferrer">동행복권 당첨 판매점 조회</a> 및 '
            f'<a href="https://www.dhlottery.co.kr/lt645/result" target="_blank" rel="noopener noreferrer">동행복권 로또 6/45 당첨결과</a>. '
            f'집계 범위: 제{lo}회~제{hi}회. 마지막 갱신 {E(updated)}. 판매점 상호·주소는 동행복권 표기를 따랐으며, 정확한 내용은 동행복권에서 확인하세요.</p>')


def build(data, lotto):
    draws = {x["round"]: x for x in lotto["history"]}
    rounds = sorted(data["rounds"], key=lambda r: -r["round"])
    hi, lo = rounds[0]["round"], rounds[-1]["round"]
    updated = data["updatedAt"]
    # winners page
    cards = []
    for r in rounds:
        n = r["round"]; d = draws.get(n, {})
        rows = r["stores"]
        nums = " ".join(f"{x}" for x in d.get("numbers", []))
        meta = f'{fmt_date(d["date"])} 추첨 · 당첨번호 {nums} + 보너스 {d.get("bonus","")}' if d else ""
        if rows:
            trs = "".join(f'<tr><td>{E(s["name"])}</td><td>{E(s["region"])}</td><td>{E(s["addr"] if not s["addr"].startswith(s["region"]) else s["addr"][len(s["region"]):].strip())}</td><td>{E(s["type"])}</td><td class="n">{s["count"]}</td></tr>' for s in rows)
            def _addr(x):
                a, rg = x["addr"], x["region"]
                if rg and a.startswith(rg): return a
                if rg and rg not in a: return rg + " · " + a
                return a
            lis = "".join(f'<li><span class="st-name">{E(x["name"])}</span><span class="tag">{E(x["type"])}</span>' + (f'<span class="tag">1등 {x["count"]}건</span>' if x["count"] > 1 else '') + f'<div class="st-meta">{E(_addr(x))}</div></li>' for x in rows)
            table = f'<ul class="store-list">{lis}</ul>'
        else:
            table = ""
        cards.append(f'<section class="card prose round-card" id="r{n}"><h2>제{n}회 1등 배출 판매점</h2><p class="round-meta">{E(meta)}</p>{table}<p class="note">{E(commentary(n, rows, d))}</p></section>')
    w_total = sum(x["count"] for r in rounds for x in r["stores"])
    jump = " ".join(f'<a href="#r{r["round"]}">{r["round"]}</a>' for r in rounds[:12])
    intro = f'''<p class="lead">매주 로또 6/45 1등이 어느 판매점에서 나왔는지 동행복권 공식 당첨 판매점 정보로 정리한 소식입니다. 최신 회차부터 제{lo}회까지 회차별로 판매점 목록과 지역·구매 방식 요약을 함께 보여 드립니다.</p>
<section class="card prose"><h2>이 페이지 보는 법</h2>
<p>표의 '방식'은 동행복권이 표시한 구매 방식(자동·수동·반자동)입니다. 같은 판매점에서 한 회차에 1등이 여러 건 나온 경우 '1등 건수'에 합쳐서 표시합니다. 해설은 해당 회차 데이터를 그대로 계산한 요약입니다.</p>
<p>1등이 특정 판매점이나 지역에서 나왔다는 사실은 그 판매점의 번호가 더 잘 맞는다는 뜻이 아닙니다. 판매량이 많은 곳일수록 당첨 복권이 나올 기회도 많아지는 '판매량 효과'가 있기 때문입니다. 자세한 설명은 <a href="/stores/">1등 판매점 순위</a>와 <a href="/guide/independence/">추첨의 독립성</a> 글을 참고하세요.</p>
<p class="small">최근 회차 바로가기: {jump}</p>
<p><a href="/stores/">1등 배출 판매점 순위·지역별 집계 보기 →</a></p></section>
<section class="card prose seo-extra"><h2>회차별 1등 당첨 소식을 볼 때 알아 둘 점</h2>
<p>집계 범위인 제{lo}회~제{hi}회 동안 1등 배출은 모두 {w_total:,}건이었고, 한 회차 평균 약 {w_total / max(1, len(rounds)):.1f}건이었습니다. 회차마다 1등 당첨자 수는 크게 달라지는데, 판매된 복권 수와 1등 조합을 고른 사람이 얼마나 많았는지에 따라 달라지기 때문입니다.</p>
<p>1등 당첨금은 해당 회차의 1등 배분금을 1등 당첨자 수로 나누어 지급합니다. 그래서 1등 당첨자가 많은 회차일수록 1인당 당첨금은 줄어드는 경향이 있습니다. 회차별 정확한 당첨금과 당첨자 수는 동행복권 공식 당첨결과에서 확인하세요.</p>
<p>당첨 확률이 궁금하다면 <a href="/guide/probability/">로또 6/45 당첨 확률 계산 방법</a>을, 지난 결과가 다음 회차에 영향을 주지 않는 이유는 <a href="/guide/independence/">추첨의 독립성</a>을, 판매점과 관련된 이야기는 <a href="/guide/myths/">로또 속설 정리</a>를 참고하세요.</p></section>'''
    body = intro + "\n".join(cards) + seo_faq_html("winners/") + f'<section class="card prose">{src_note(updated, lo, hi)}</section>'
    os.makedirs("winners", exist_ok=True)
    open("winners/index.html", "w", encoding="utf-8").write(page("winners/", f"로또 1등 당첨 판매점 — 제{hi}회 1등 배출점 회차별 정리", f"로또 6/45 1등이 나온 판매점을 제{hi}회부터 회차별로 정리했습니다. 동행복권 공식 자료 기준 지역 분포와 자동·수동 비율도 함께 봅니다.", '<a href="/">완전무료 로또번호 추첨기</a> › 1등 당첨 소식', "로또 1등 당첨 소식 — 회차별 1등 배출 판매점", body, "w", seo_ld("winners/", "로또 1등 당첨 소식 — 회차별 1등 배출 판매점", [("완전무료 로또번호 추첨기", "/"), ("1등 당첨 소식", "/winners/")])))

    # stores page
    agg = collections.OrderedDict()
    reg = collections.Counter(); typ = collections.Counter()
    total = 0; rounds_with = 0
    for r in rounds:
        if r["stores"]:
            rounds_with += 1
        for s in r["stores"]:
            k = s["id"] or (s["name"] + s["addr"])
            a = agg.setdefault(k, {"name": s["name"], "region": s["region"], "addr": s["addr"], "count": 0, "rounds": set(), "last": 0})
            a["name"], a["region"], a["addr"] = s["name"], s["region"], s["addr"]  # 최신 표기 유지 (최신 회차부터 순회하므로 처음 값 유지)
            a["count"] += s["count"]; a["rounds"].add(r["round"]); a["last"] = max(a["last"], r["round"])
            reg[s["region"] or "기타"] += s["count"]; typ[s["type"] or "미표기"] += s["count"]; total += s["count"]
    ranked = sorted(agg.values(), key=lambda a: (-a["count"], -a["last"], a["name"]))
    lis = []; rank = 0; prev = None
    for i, a in enumerate(ranked[:50], 1):
        if a["count"] != prev:
            rank = i; prev = a["count"]
        addr = a["addr"] if (not a["region"] or a["region"] in a["addr"]) else a["region"] + " · " + a["addr"]
        lis.append(f'<li><span class="rank-no">{rank}</span><div class="rank-body"><span class="st-name">{E(a["name"])}</span><div class="st-meta">{E(addr)} · 최근 배출 {a["last"]}회</div></div><span class="rank-cnt">{a["count"]}건</span></li>')
    rank_html = f'<ol class="rank-list">{"".join(lis)}</ol>'
    rtrs = "".join(f'<tr><td>{E(k)}</td><td class="n">{v}</td><td class="n">{v/total*100:.1f}%</td></tr>' for k, v in reg.most_common()) if total else ""
    ttrs = "".join(f'<tr><td>{E(k)}</td><td class="n">{v}</td><td class="n">{v/total*100:.1f}%</td></tr>' for k, v in typ.most_common()) if total else ""
    top_reg = reg.most_common(3)
    sbody = f'''<p class="lead">로또 6/45 1등을 많이 배출한 판매점을 동행복권 공식 당첨 판매점 정보로 집계했습니다. 집계 기간은 제{lo}회~제{hi}회({hi - lo + 1}개 회차)이며, 이 기간 1등 배출은 모두 {total}건, 판매점은 {len(agg)}곳입니다.</p>
<section class="card prose"><h2>순위는 '판매량'의 영향을 크게 받습니다</h2>
<p>1등 배출 횟수가 많은 판매점은 대개 손님이 많고 판매량이 많은 곳입니다. 많이 팔수록 당첨 복권이 그 판매점에서 나올 기회도 많아지므로, 순위가 높다고 해서 그 판매점의 복권이 더 잘 맞는다는 뜻은 아닙니다. 이를 '판매량 효과'라고 부릅니다.</p>
<p>로또 추첨은 매 회차 독립적인 무작위이고, 어느 판매점에서 사든 한 게임의 1등 확률은 8,145,060분의 1로 같습니다. 판매점을 고를 때는 거리나 편의로 고르셔도 확률에는 차이가 없습니다.</p>
<p>관련 글: <a href="/guide/independence/">추첨의 독립성</a> · <a href="/guide/probability/">당첨 확률 계산</a> · <a href="/guide/myths/">로또 속설 정리</a> · <a href="/winners/">회차별 1등 당첨 소식</a></p></section>
<section class="card prose"><h2>1등 배출 판매점 순위 (상위 50곳)</h2>
<p class="small">집계 기간: 제{lo}회~제{hi}회 · 같은 건수는 같은 순위로 표시 · '최근 배출'은 해당 판매점이 마지막으로 1등을 배출한 회차</p>
{rank_html}</section>
<section class="card prose"><h2>지역별 1등 배출 집계</h2>
<p>지역별 건수는 그 지역 인구와 판매점 수, 판매량의 영향을 받습니다. 지역별 비중이 높다고 해서 그 지역 판매점이 당첨에 유리한 것은 아닙니다. {("가장 많은 지역은 " + ", ".join(f"{k}({v}건)" for k, v in top_reg) + " 순입니다.") if top_reg else ""}</p>
<table class="wt"><thead><tr><th>지역</th><th class="n">1등 건수</th><th class="n">비율</th></tr></thead><tbody>{rtrs}</tbody></table></section>
<section class="card prose"><h2>구매 방식별 집계</h2>
<p>동행복권이 표시한 자동·수동·반자동 구분입니다. 구매 방식도 당첨 확률을 바꾸지 않습니다.</p>
<table class="wt"><thead><tr><th>방식</th><th class="n">1등 건수</th><th class="n">비율</th></tr></thead><tbody>{ttrs}</tbody></table></section>
<section class="card prose seo-extra"><h2>순위를 읽을 때 알아 둘 점</h2>
<p>집계 기간 동안 1등을 한 번 이상 배출한 판매점은 {len(agg):,}곳이고, 1등 배출은 모두 {total:,}건입니다. 판매점 한 곳당 평균 약 {total / max(1, len(agg)):.1f}건입니다. 대부분의 판매점은 집계 기간 동안 1등을 몇 차례 이하로 배출했고, 상위권 판매점은 그중에서도 배출 건수가 많은 곳입니다.</p>
<p>순위 1위에는 여러 지역 구매가 모이는 온라인 판매 채널이 오를 수 있습니다. 이런 곳은 한 점포가 아니라 많은 구매가 합쳐진 결과이므로, 동네 판매점과 같은 기준으로 비교하기는 어렵습니다.</p>
<p>판매점 순위는 '지난 기록'이며 다음 회차의 결과를 알려 주지 않습니다. 복권은 가까운 곳에서 편하게 사도 확률에는 차이가 없고, 정해 둔 금액 안에서 가볍게 즐기는 것이 좋습니다.</p>
<p>관련 가이드: <a href="/guide/">로또 가이드 전체 글</a> · <a href="/guide/responsible/">건전한 복권 이용 가이드</a> · <a href="/guide/faq/">자주 묻는 질문</a></p></section>
{seo_faq_html("stores/")}
<section class="card prose">{src_note(updated, lo, hi)}</section>'''
    os.makedirs("stores", exist_ok=True)
    open("stores/index.html", "w", encoding="utf-8").write(page("stores/", f"로또 1등 판매점 순위 TOP 50 — 지역별·자동·수동 집계", f"로또 6/45 1등을 많이 배출한 판매점 TOP 50과 지역별·자동·수동·반자동 집계입니다. 순위가 당첨 확률과 무관한 이유도 설명합니다.", '<a href="/">완전무료 로또번호 추첨기</a> › 1등 판매점 순위', "로또 1등 배출 판매점 순위", sbody, "s", seo_ld("stores/", "로또 1등 배출 판매점 순위", [("완전무료 로또번호 추첨기", "/"), ("1등 판매점 순위", "/stores/")])))
    return lo, hi, total, len(agg)


def main():
    lotto = json.load(open(LOTTO, encoding="utf-8"))
    if "--build-only" in sys.argv:
        data = json.load(open(OUT, encoding="utf-8"))
        data["rounds"] = [r for r in data["rounds"] if r["round"] <= int(lotto["latestRound"])]
    else:
        res, fails = collect(lotto)
        if not res:
            print("수집된 데이터 없음"); return 1
        data = {"source": "동행복권 당첨 판매점 조회 (dhlottery.co.kr/wnprchsplcsrch/home)", "sourceUrl": SRC_URL,
                "updatedAt": datetime.now(KST).strftime("%Y-%m-%d %H:%M KST"),
                "rounds": [res[n] for n in sorted(res, reverse=True)]}
    tmp = OUT + ".tmp"
    json.dump(data, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    lo, hi, total, shops = build(data, lotto)
    print(f"완료: 제{lo}회~제{hi}회, {len(data['rounds'])}개 회차, 1등 {total}건, 판매점 {shops}곳")
    return 0


if __name__ == "__main__":
    sys.exit(main())
