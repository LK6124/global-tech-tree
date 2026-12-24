#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""人工确认 / 丢弃每日嗅探候选。

候选编号 = 页面侧栏「每日嗅探」里的 #N = data/sniff/latest.json 中 candidates 的顺序（从 1 开始）。

用法:
  python tools/confirm_sniff.py --list          # 列出待确认候选
  python tools/confirm_sniff.py 1 3             # 确认 1、3 号 -> 写入 data/events.json
  python tools/confirm_sniff.py --all           # 确认全部候选
  python tools/confirm_sniff.py --drop 2 4      # 丢弃 2、4 号（不写事件）

确认后请运行 python tools/build.py 并提交推送。
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LATEST = os.path.join(ROOT, "data", "sniff", "latest.json")
EVENTS = os.path.join(ROOT, "data", "events.json")


def load(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save(path, obj, indent):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent)


def title_of(c):
    return c.get("titleZh") or c.get("title") or ""


def to_event(c):
    title = title_of(c)
    summary = c.get("summaryZh") or c.get("summary") or title
    tree = c.get("tree") or ((c.get("treeIds") or [""])[0])
    ev = {
        "date": c.get("date", ""),
        "title": title,
        "summary": summary,
        "tree": tree,
        "nodeIds": c.get("nodeIds") or [],
        "companyIds": c.get("companyIds") or [],
        "importance": c.get("importance", 1),
        "sources": c.get("sources") or [],
    }
    if len(c.get("treeIds") or []) > 1:
        ev["treeIds"] = c["treeIds"]
    if c.get("tags"):
        ev["tags"] = c["tags"]
    if c.get("titleZh") and c.get("title") and c["title"] != title:
        ev["titleEn"] = c["title"]
    if c.get("summaryZh") and c.get("summary") and c["summary"] != summary:
        ev["summaryEn"] = c["summary"]
    return ev


def main():
    args = sys.argv[1:]
    payload = load(LATEST, {})
    cands = payload.get("candidates", []) or []
    if not args or "--list" in args:
        if not cands:
            print("没有待确认候选。")
            return
        for i, c in enumerate(cands, 1):
            print("#%d [%s] %s" % (i, c.get("date", ""), title_of(c)))
        print("\n确认：python tools/confirm_sniff.py 1 3   丢弃：python tools/confirm_sniff.py --drop 2")
        return

    nums = [int(a) for a in args if a.isdigit()]
    pick_all = "--all" in args
    drop = "--drop" in args
    if not nums and not pick_all:
        print("用法见文件头：python tools/confirm_sniff.py --list | 1 3 | --all | --drop 2")
        sys.exit(2)
    bad = [n for n in nums if n < 1 or n > len(cands)]
    if bad:
        print("编号超出范围：%s（当前共 %d 条）" % (bad, len(cands)))
        sys.exit(2)
    sel = set(range(len(cands))) if pick_all else {n - 1 for n in nums}
    picked = [cands[i] for i in sorted(sel)]
    remain = [c for i, c in enumerate(cands) if i not in sel]

    if drop:
        payload["candidates"] = remain
        payload["count"] = len(remain)
        save(LATEST, payload, 1)
        print("[confirm] dropped %d candidate(s), %d remain" % (len(picked), len(remain)))
        return

    evdoc = load(EVENTS, {"events": []})
    events = evdoc.get("events", []) or []
    have = {(str(e.get("date", "")), str(e.get("title", ""))) for e in events}
    added = 0
    for c in picked:
        ev = to_event(c)
        key = (str(ev.get("date", "")), str(ev.get("title", "")))
        if key in have:
            continue
        have.add(key)
        events.append(ev)
        added += 1
    evdoc["events"] = events
    save(EVENTS, evdoc, 2)
    payload["candidates"] = remain
    payload["count"] = len(remain)
    save(LATEST, payload, 1)
    print("[confirm] added %d event(s) -> data/events.json; %d candidate(s) remain" % (added, len(remain)))
    print("下一步：python tools/build.py，然后提交并推送。")


if __name__ == "__main__":
    main()
