#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""校验单个 data/trees/*.json 文件（不依赖其他文件）。
用法: python tools/validate_file.py data/trees/ai_l1.json
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REQUIRED_NODE = ["id", "name", "layer", "status", "chokepoint", "summary", "why", "sources"]
REQUIRED_CO = ["id", "name", "nameEn", "role", "strength", "focus", "nodes", "sources"]
STATUSES = {"core", "key", "watch"}
RELS = {"supply", "feed", "enables", "depends", "compete", "demand", "other"}

def main():
    path = sys.argv[1]
    if not os.path.isabs(path):
        path = os.path.join(ROOT, path)
    with open(path, "r", encoding="utf-8") as f:
        d = json.load(f)
    errs, warns = [], []
    layers = [l.get("id") for l in d.get("layers", [])]
    nodes = d.get("nodes", [])
    comps = d.get("companies", [])
    nids = [n.get("id") for n in nodes]
    if len(nids) != len(set(nids)):
        errs.append(f"duplicate node ids: {[x for x in nids if nids.count(x) > 1]}")
    for n in nodes:
        for k in REQUIRED_NODE:
            if k not in n or n[k] in (None, "", []):
                errs.append(f"node {n.get('id')}: missing {k}")
        if n.get("layer") not in layers and layers:
            errs.append(f"node {n.get('id')}: layer {n.get('layer')} not declared in layers {layers}")
        if n.get("status") not in STATUSES:
            errs.append(f"node {n.get('id')}: status must be one of {STATUSES}")
        try:
            cp = int(n.get("chokepoint"))
            if cp < 0 or cp > 3:
                errs.append(f"node {n.get('id')}: chokepoint out of 0-3")
        except Exception:
            errs.append(f"node {n.get('id')}: missing/bad chokepoint")
        for s in n.get("sources", []):
            if not str(s.get("url", "")).startswith("http"):
                errs.append(f"node {n.get('id')}: bad source url {s}")
    cids = [c.get("id") for c in comps]
    if len(cids) != len(set(cids)):
        errs.append(f"duplicate company ids: {[x for x in cids if cids.count(x) > 1]}")
    for c in comps:
        for k in REQUIRED_CO:
            if k not in c or c[k] in (None, "", []):
                errs.append(f"company {c.get('id')}: missing {k}")
        for nid in c.get("nodes", []):
            if nid not in nids:
                errs.append(f"company {c.get('id')}: node {nid} not in this file's nodes")
        for s in c.get("sources", []):
            if not str(s.get("url", "")).startswith("http"):
                errs.append(f"company {c.get('id')}: bad source url {s}")
    for e in d.get("edges", []) + d.get("crossEdges", []):
        if e.get("from") not in nids and not str(e.get("from", "")).startswith(("ai-", "en-", "sp-", "qt-", "bc-", "nt-")):
            errs.append(f"edge from {e.get('from')}: not a known node")
        if e.get("to") not in nids and not str(e.get("to", "")).startswith(("ai-", "en-", "sp-", "qt-", "bc-", "nt-")):
            errs.append(f"edge to {e.get('to')}: not a known node")
        if e.get("rel") not in RELS:
            warns.append(f"edge {e.get('from')}->{e.get('to')}: rel {e.get('rel')} not standard")
    # coverage: companies per node
    covered = {}
    for c in comps:
        for nid in c.get("nodes", []):
            covered[nid] = covered.get(nid, 0) + 1
    for nid in nids:
        if covered.get(nid, 0) < 2:
            warns.append(f"node {nid}: only {covered.get(nid, 0)} company(ies) linked")
    for e in d.get("events", []) or []:
        for k in ["date", "title", "summary"]:
            if not e.get(k):
                errs.append(f"event missing {k}: {e.get('title')}")
    print(f"file: {os.path.basename(path)}  nodes={len(nodes)} companies={len(comps)} edges={len(d.get('edges', []))} events={len(d.get('events', []) or [])}")
    if errs:
        print(f"ERRORS ({len(errs)}):")
        for e in errs:
            print("  ✗", e)
    if warns:
        print(f"WARNINGS ({len(warns)}):")
        for w in warns:
            print("  !", w)
    if errs:
        sys.exit(1)
    print("OK")

if __name__ == "__main__":
    main()
