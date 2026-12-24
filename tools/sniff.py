#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""全球科技树 · 每日嗅探 (daily sniff)

每日全网扫描「重大方向革新 / 重要公司进入 / 新重要方向」，输出待人工确认的候选事件到 data/sniff/latest.json。
原则：嗅探只产出候选（candidates），不自动改写节点/公司/边；人工确认后把事件并入 data/events.json。

用法:
  python tools/sniff.py                 # 联网抓取 RSS / HN / arXiv，匹配关键词
  python tools/sniff.py --offline       # 不联网，仅读 data/sniff/inbox.json 手工录入
  python tools/sniff.py --days 3        # 只保留近 N 天的条目（默认 7）
  python tools/sniff.py --no-merge      # 不合并上一份 latest.json 里未处理的候选
  python tools/sniff.py --translate-only # 不抓取，仅给 latest.json 里缺中文的候选补翻译
  python tools/sniff.py --no-translate  # 关闭候选标题/摘要的中文翻译
"""
import json, os, sys, re, time, html, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TREES_DIR = os.path.join(ROOT, "data", "trees")
SNIFF_DIR = os.path.join(ROOT, "data", "sniff")
OUT = os.path.join(SNIFF_DIR, "latest.json")
INBOX = os.path.join(SNIFF_DIR, "inbox.json")

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) GlobalTechTree-Sniff/1.0"
SNIFF_NOTE = ("每日嗅探候选：待人工确认后并入 data/events.json。"
              "确认方式：python tools/confirm_sniff.py <编号>（页面列表 #编号；可多个编号或 --all），"
              "再 python tools/build.py 并提交推送；静态站不会写回数据。"
              "只有「重大方向革新 / 重要公司进入 / 新重要方向」才应写入科技树。")

# 每棵树：中文查询与关键词（用于匹配与归属）
TREE_QUERIES = {
    "ai": ["AI chip", "Nvidia", "HBM", "TSMC advanced packaging", "AI datacenter"],
    "energy": ["data center power", "SMR nuclear", "grid storage", "gas turbine AI"],
    "space": ["Starship", "satellite constellation", "reusable rocket", "space data center"],
    "quantum": ["quantum computing", "logical qubit", "quantum error correction", "post-quantum"],
    "bci": ["brain computer interface", "Neuralink", "gene editing", "AI drug discovery"],
    "network": ["6G standard", "AI glasses", "XR headset", "satellite direct-to-cell"],
}
TREE_KEYWORDS = {
    "ai": ["ai chip", "gpu", "hbm", "cowos", "advanced packaging", "datacenter", "data center", "llm", "model", "inference", "asic", "foundry", "nvidia", "tsmc", "openai", "anthropic", "deepseek", "agent"],
    "energy": ["nuclear", "smr", "small modular", "gas turbine", "grid", "power purchase", "storage", "battery", "datacenter power", "electricity"],
    "space": ["starship", "rocket", "launch", "satellite", "starlink", "constellation", "orbital", "space station", "in-orbit"],
    "quantum": ["quantum", "qubit", "qec", "post-quantum", "pqc", "annealer", "photonic computing"],
    "bci": ["brain-computer", "brain computer", "neuralink", "bci", "gene editing", "crispr", "cell therapy", "mrna", "ai drug", "synthetic biology", "biotech"],
    "network": ["6g", "5g-a", "ran", "ntn", "satellite direct", "xr", "ar glasses", "smart glasses", "headset", "spatial computing", "optical module"],
}
IMPORTANT_HINTS = ["breakthrough", "first", "record", "launch", "unveil", "approve", "milestone", "量产", "突破", "首发", "首个", "商用", "上市", "融资", "收购", "重大"]


def load(path, default=None):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def fetch(url, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


_TR = {"google_ok": True, "cache": {}}


def translate_zh(text, timeout=8):
    """把英文标题/摘要翻译成简体中文；Google 优先，失败自动切 MyMemory。失败返回空串。"""
    text = re.sub(r"\s+", " ", html.unescape(str(text or ""))).strip()
    if not text or not re.search(r"[A-Za-z]", text):
        return ""
    if text in _TR["cache"]:
        return _TR["cache"][text]
    q = urllib.parse.quote(text)
    providers = (["google"] if _TR["google_ok"] else []) + ["mymemory"]
    for p in providers:
        try:
            if p == "google":
                url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=" + q
            else:
                url = "https://api.mymemory.translated.net/get?q=%s&langpair=en|zh-CN" % q
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json,*/*"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                d = json.loads(r.read().decode("utf-8", "ignore"))
            if p == "google":
                zh = "".join(seg[0] for seg in d[0] if seg and seg[0]).strip()
            else:
                zh = (((d.get("responseData") or {}).get("translatedText")) or "").strip()
                if zh.lower().startswith("mymemory warning"):
                    zh = ""
            zh = html.unescape(zh)
            if zh:
                _TR["cache"][text] = zh
                return zh
        except Exception as e:
            if p == "google":
                _TR["google_ok"] = False
            print("  ! translate(%s) failed: %s" % (p, e))
    return ""


def normalize_candidates(cands):
    for c in cands:
        c["title"] = re.sub(r"\s+", " ", html.unescape(str(c.get("title") or ""))).strip()
        c["summary"] = re.sub(r"\s+", " ", html.unescape(str(c.get("summary") or ""))).strip()


def localize_candidates(cands):
    n = 0
    for c in cands:
        title = c.get("title") or ""
        summary = c.get("summary") or ""
        if title and not c.get("titleZh"):
            zh = translate_zh(title)
            if zh:
                c["titleZh"] = zh
                n += 1
        title_zh = c.get("titleZh") or ""
        if title_zh and summary and summary.startswith(title):
            # 摘要常是「标题 + 媒体名」，标题已含媒体名，直接复用标题译文，避免中英混杂
            c["summaryZh"] = title_zh
        elif summary and not c.get("summaryZh"):
            zh = translate_zh(summary)
            if zh:
                c["summaryZh"] = zh
                n += 1
    return n


def parse_rss(xml_bytes):
    out = []
    try:
        root = ET.fromstring(xml_bytes)
    except Exception:
        return out
    for item in root.iter("item"):
        title = html.unescape((item.findtext("title") or "").strip())
        link = (item.findtext("link") or "").strip()
        desc = html.unescape(re.sub(r"<[^>]+>", "", item.findtext("description") or "")).strip()
        pub = (item.findtext("pubDate") or "").strip()
        dt = None
        for fmt in ("%a, %d %b %Y %H:%M:%S %Z", "%a, %d %b %Y %H:%M:%S %z", "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%dT%H:%M:%S%z"):
            try:
                dt = datetime.strptime(pub, fmt)
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                break
            except Exception:
                pass
        out.append({"title": title, "url": link, "summary": re.sub(r"\s+", " ", desc)[:280], "date": dt.isoformat() if dt else "", "source": "rss"})

    def local(tag):
        return tag.rsplit("}", 1)[-1]

    for entry in root.iter():
        if local(entry.tag) != "entry":
            continue
        title = ""; link = ""; desc = ""; pub = ""
        for ch in entry:
            nm = local(ch.tag)
            if nm == "title":
                title = html.unescape((ch.text or "").strip())
            elif nm == "link":
                link = (ch.get("href") or "").strip() or link
            elif nm in ("summary", "content") and not desc:
                desc = html.unescape(re.sub(r"<[^>]+>", "", ch.text or "")).strip()
            elif nm in ("published", "updated") and not pub:
                pub = (ch.text or "").strip()
        if not title:
            continue
        dt = None
        for fmt in ("%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%d"):
            try:
                dt = datetime.strptime(pub, fmt)
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                break
            except Exception:
                pass
        out.append({"title": title, "url": link, "summary": re.sub(r"\s+", " ", desc)[:280], "date": dt.isoformat() if dt else "", "source": "rss"})
    return out


def google_news(query, days=7):
    q = urllib.parse.quote(query + " when:%dd" % days)
    url = "https://news.google.com/rss/search?q=%s&hl=en-US&gl=US&ceid=US:en" % q
    try:
        return parse_rss(fetch(url))
    except Exception as e:
        print("  ! google news failed: %s" % e)
        return []


def bing_news(query, days=7):
    url = "https://www.bing.com/news/search?q=%s&format=rss" % urllib.parse.quote(query)
    try:
        return parse_rss(fetch(url))
    except Exception as e:
        print("  ! bing news failed: %s" % e)
        return []


def hn_search(query):
    url = "https://hn.algolia.com/api/v1/search?query=%s&tags=story&hitsPerPage=12" % urllib.parse.quote(query)
    out = []
    try:
        d = json.loads(fetch(url).decode("utf-8", "ignore"))
    except Exception as e:
        print("  ! hn failed: %s" % e)
        return out
    for h in d.get("hits", []):
        title = h.get("title") or ""
        u = h.get("url") or ("https://news.ycombinator.com/item?id=%s" % h.get("objectID"))
        if not title:
            continue
        out.append({
            "title": title, "url": u, "summary": "HN 讨论热度 %s 分 / %s 评论" % (h.get("points") or 0, h.get("num_comments") or 0),
            "date": h.get("created_at") or "", "source": "hn",
        })
    return out


def classify(text):
    t = text.lower()
    hits = []
    for tid, kws in TREE_KEYWORDS.items():
        if any(k in t for k in kws):
            hits.append(tid)
    return hits


def score(text):
    t = text.lower()
    return sum(1 for k in IMPORTANT_HINTS if k in t)


def match_companies(text):
    # 从树数据里读公司名做简单子串匹配（公司名较短或英文名 >=3 字符）
    cos = {}
    for fn in os.listdir(TREES_DIR) if os.path.isdir(TREES_DIR) else []:
        if not fn.endswith(".json") or fn.startswith("_"):
            continue
        d = load(os.path.join(TREES_DIR, fn), {})
        for c in d.get("companies", []) or []:
            nm = (c.get("nameEn") or "").strip()
            nm2 = (c.get("name") or "").strip()
            if nm and len(nm) >= 3 and nm.lower() not in ("ibm",):
                cos.setdefault(nm.lower(), c.get("id"))
            if nm2 and len(nm2) >= 3 and re.match(r"^[\u4e00-\u9fa5]", nm2):
                cos.setdefault(nm2, c.get("id"))
    out = []
    tl = text.lower()
    for k, cid in cos.items():
        if k.lower() in tl and cid and cid not in out:
            out.append(cid)
    return out[:6]


def main():
    offline = "--offline" in sys.argv
    translate_only = "--translate-only" in sys.argv
    no_translate = "--no-translate" in sys.argv
    days = 7
    for i, a in enumerate(sys.argv):
        if a == "--days" and i + 1 < len(sys.argv):
            try:
                days = int(sys.argv[i + 1])
            except Exception:
                pass
    os.makedirs(SNIFF_DIR, exist_ok=True)
    if translate_only:
        payload = load(OUT, {})
        cands = payload.get("candidates", []) or []
        normalize_candidates(cands)
        n = localize_candidates(cands) if not no_translate else 0
        payload["count"] = len(cands)
        payload["note"] = SNIFF_NOTE
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=1)
        print("[sniff] translate-only: translated=%d candidates=%d -> %s" % (n, len(cands), OUT))
        return
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=days + 2)

    raw = []
    if not offline:
        for tid, queries in TREE_QUERIES.items():
            for q in queries:
                items = google_news(q, days)
                if not items:
                    items = bing_news(q, days)
                for it in items:
                    it["_q"] = tid
                raw.extend(items)
                print("  [%s] %s -> %d" % (tid, q, len(items)))
            for q in queries[:2]:
                for it in hn_search(q):
                    it["_q"] = tid
                    raw.append(it)
        # arXiv cs.AR / quant-ph 的少量 cs.AI 最新帖子（可选）
        for q in ["large language model", "humanoid robot", "quantum error correction"]:
            url = "http://export.arxiv.org/api/query?search_query=all:%s&sortBy=submittedDate&sortOrder=descending&max_results=6" % urllib.parse.quote(q)
            try:
                items = parse_rss(fetch(url))
                for it in items:
                    it["_q"] = "ai" if "language" in q or "robot" in q else "quantum"
                raw.extend(items)
                print("  [arxiv] %s -> %d" % (q, len(items)))
            except Exception as e:
                print("  ! arxiv failed: %s" % e)

    inbox = load(INBOX, {"candidates": []})
    for it in inbox.get("candidates", []) or []:
        it["_q"] = it.get("_q") or (it.get("tree") or "ai")
        it["source"] = it.get("source") or "inbox"
        raw.append(it)

    # 过滤 + 去重 + 生成候选
    cands = []
    seen = set()
    for it in raw:
        if not isinstance(it, dict):
            continue
        title = (it.get("title") or "").strip()
        if not title or len(title) < 8:
            continue
        key = re.sub(r"\s+", " ", title.lower())[:90]
        if key in seen:
            continue
        dt = None
        try:
            if it.get("date"):
                dt = datetime.fromisoformat(str(it["date"]).replace("Z", "+00:00"))
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
        except Exception:
            dt = None
        if dt and dt < cutoff:
            continue
        text = title + " " + (it.get("summary") or "")
        trees = classify(text)
        if not trees:
            trees = [it.get("_q")] if it.get("_q") else []
        if not trees:
            continue
        seen.add(key)
        sc = score(text)
        cands.append({
            "date": dt.strftime("%Y-%m-%d") if dt else (datetime.now(timezone.utc).strftime("%Y-%m-%d")),
            "title": title[:120],
            "summary": (it.get("summary") or title)[:240],
            "treeIds": trees[:2],
            "tree": trees[0],
            "nodeIds": [],
            "companyIds": match_companies(text),
            "importance": 3 if sc >= 2 else (2 if sc == 1 else 1),
            "tags": ["sniff"] + (["inbox"] if it.get("source") == "inbox" else []),
            "sources": [{"title": (it.get("source") or "来源") + " / " + title[:40], "url": it.get("url") or ""}],
            "pending": True,
            "_scan": now.strftime("%Y-%m-%d"),
        })

    # 按重要度 + 日期排序；截断 24 条
    cands = sorted(cands, key=lambda c: (c.get("importance") or 0, str(c.get("date") or "")), reverse=True)[:24]

    # 合并上一版未处理候选
    if "--no-merge" not in sys.argv:
        prev = load(OUT, {})
        for p in prev.get("candidates", []) or []:
            if p.get("pending"):
                k = re.sub(r"\s+", " ", (p.get("title") or "").lower())[:90]
                if k and k not in seen:
                    seen.add(k)
                    cands.append(p); cands = cands[:30]

    normalize_candidates(cands)
    if not no_translate:
        localize_candidates(cands)

    payload = {
        "date": now.strftime("%Y-%m-%d"),
        "generatedAt": now.strftime("%Y-%m-%dT%H:%M:%S+00:00"),
        "note": SNIFF_NOTE,
        "count": len(cands),
        "candidates": cands,
        "scanned": len(raw),
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)
    print("[sniff] scanned=%d candidates=%d -> %s" % (len(raw), len(cands), OUT))


if __name__ == "__main__":
    main()
