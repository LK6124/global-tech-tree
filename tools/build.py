#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""全球科技树 · 构建脚本
合并 data/trees/*.json + data/events.json + data/sniff/latest.json -> site/data.json
并做基础校验（漏字段、坏边、重复 id 等）。
用法: python tools/build.py [--check]
"""
import json, os, sys, glob, time, re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TREES_DIR = os.path.join(ROOT, "data", "trees")
SITE_DIR = os.path.join(ROOT, "site")
OUT = os.path.join(SITE_DIR, "data.json")

REQUIRED_TREE = ["id", "name", "nameEn", "tagline", "summary", "layers", "nodes", "companies", "edges"]
REQUIRED_NODE = ["id", "name", "layer", "status", "chokepoint", "summary", "why", "sources"]
REQUIRED_CO = ["id", "name", "nameEn", "role", "strength", "focus", "nodes", "sources"]
STATUSES = {"core", "key", "watch"}
RELS = {"supply", "feed", "enables", "depends", "compete", "demand", "other"}

def load_json(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def main():
    check = "--check" in sys.argv
    errors, warns = [], []
    tree_order = ["ai", "energy", "space", "quantum", "bci", "network"]
    tree_meta = {}
    raw_files = sorted(glob.glob(os.path.join(TREES_DIR, "*.json")))
    merged = {}  # id -> tree dict
    tree_events = []
    tree_cross = []
    for fp in raw_files:
        base = os.path.basename(fp)
        if base.startswith("_"):
            continue
        d = load_json(fp, {})
        tree_events.extend(d.get("events", []) or [])
        if d.get("_events"):
            tree_events.extend(d.get("_events") or [])
        if d.get("crossEdges"):
            tree_cross.extend(d.get("crossEdges") or [])
        tid = d.get("id")
        if not tid:
            errors.append(f"{base}: missing id")
            continue
        if tid not in merged:
            merged[tid] = {
                "id": tid, "name": d.get("name", tid), "nameEn": d.get("nameEn", ""),
                "tagline": d.get("tagline", ""), "summary": d.get("summary", ""),
                "accent": d.get("accent", "#4cc9f0"), "layers": [], "nodes": [],
                "companies": [], "edges": [], "sources": [],
            }
        t = merged[tid]
        for k in ["name", "nameEn", "tagline", "summary", "accent"]:
            if not t.get(k) and d.get(k):
                t[k] = d[k]
        # dedupe layers by id
        have_layers = {l.get("id") for l in t["layers"]}
        for l in (d.get("layers", []) or []):
            if l.get("id") not in have_layers:
                t["layers"].append(l)
                have_layers.add(l.get("id"))
        for k in ["nodes", "companies", "edges", "sources"]:
            t[k].extend(d.get(k, []) or [])

    # ---- validate & index ----
    companies = {}
    co_nodes = defaultdict(list)
    node_global = {}
    for tid, t in merged.items():
        t["kind"] = "tree"
        layer_ids = [l.get("id") for l in t["layers"]]
        if len(layer_ids) != len(set(layer_ids)):
            errors.append(f"tree {tid}: duplicate layer ids")
        seen_n = set()
        for n in t["nodes"]:
            for k in REQUIRED_NODE:
                if k not in n or n[k] in (None, "", []):
                    errors.append(f"node {n.get('id','?')}: missing {k}")
            if n.get("id") in seen_n:
                errors.append(f"tree {tid}: duplicate node id {n.get('id')}")
            seen_n.add(n.get("id"))
            if n.get("layer") not in layer_ids:
                errors.append(f"node {n.get('id')}: layer {n.get('layer')} not in {layer_ids}")
            if n.get("status") not in STATUSES:
                errors.append(f"node {n.get('id')}: bad status {n.get('status')}")
            try:
                cp = int(n.get("chokepoint", 0))
                n["chokepoint"] = max(0, min(3, cp))
            except Exception:
                errors.append(f"node {n.get('id')}: bad chokepoint")
            n["tree"] = tid
            if n.get("id") in node_global:
                errors.append(f"duplicate node id {n.get('id')}")
            node_global[n.get("id")] = n
        for e in t["edges"]:
            if e.get("from") not in seen_n or e.get("to") not in seen_n:
                warns.append(f"tree {tid}: edge {e.get('from')}->{e.get('to')} references unknown node in tree")
            if e.get("rel") not in RELS:
                e["rel"] = "supply"
        for c in t["companies"]:
            for k in REQUIRED_CO:
                if k not in c or c[k] in (None, "", []):
                    errors.append(f"company {c.get('id','?')}: missing {k}")
            cid = c.get("id")
            if cid not in companies:
                companies[cid] = dict(c)
                companies[cid]["nodes"] = list(c.get("nodes", []))
                companies[cid]["_trees"] = set()
                co_nodes[cid] = list(c.get("nodes", []))
            else:
                existing = companies[cid]
                for k in ["ticker", "exchange", "hq", "founded", "website", "role", "strength", "focus"]:
                    if not existing.get(k) and c.get(k):
                        existing[k] = c[k]
                for p in c.get("products", []) or []:
                    if p not in existing.get("products", []):
                        existing.setdefault("products", []).append(p)
                for m in c.get("metrics", []) or []:
                    existing.setdefault("metrics", []).append(m)
                for s in c.get("sources", []) or []:
                    existing.setdefault("sources", []).append(s)
                for nid in c.get("nodes", []) or []:
                    if nid not in existing["nodes"]:
                        existing["nodes"].append(nid)
            companies[cid]["_trees"].add(tid)

    # cross edges
    cross = load_json(os.path.join(TREES_DIR, "_cross.json"), {"edges": []})
    cross_edges = list(cross.get("edges", []) or []) + list(tree_cross)
    # dedupe cross edges by from+to+label
    seen_ce = set()
    _ce = []
    for e in cross_edges:
        k = (e.get("from"), e.get("to"), e.get("label"))
        if k in seen_ce:
            continue
        seen_ce.add(k)
        _ce.append(e)
    cross_edges = _ce
    cross = {"edges": cross_edges}
    for e in cross.get("edges", []):
        if e.get("from") not in node_global or e.get("to") not in node_global:
            if not check:
                errors.append(f"cross edge {e.get('from')}->{e.get('to')}: unknown node")
            continue
        if e.get("rel") not in RELS:
            e["rel"] = "supply"
    # attach company nodes->tree mapping
    for n in node_global.values():
        n["companies"] = [cid for cid, ns in co_nodes.items() if n["id"] in ns]

    trees = []
    for tid in tree_order:
        if tid in merged:
            trees.append(merged[tid])
    for tid, t in merged.items():
        if tid not in tree_order:
            trees.append(t)

    for t in trees:
        # node companies convenience
        pass
    for cid, c in companies.items():
        c["trees"] = sorted(c.pop("_trees"))
        c["company"] = True

    events = load_json(os.path.join(ROOT, "data", "events.json"), {}).get("events", [])
    events = list(events) + [e for e in tree_events if e not in events]
    # dedupe by date+title
    seen_ev = set()
    dedup = []
    for e in events:
        key = (str(e.get("date", "")), str(e.get("title", "")))
        if key in seen_ev:
            continue
        seen_ev.add(key)
        dedup.append(e)
    events = sorted(dedup, key=lambda e: str(e.get("date", "")), reverse=True)
    sniff = load_json(os.path.join(ROOT, "data", "sniff", "latest.json"), {})
    generated_at = time.strftime("%Y-%m-%dT%H:%M:%S+08:00")
    stats = {
        "trees": len(trees),
        "nodes": len(node_global),
        "companies": len(companies),
        "edges": sum(len(t["edges"]) for t in trees) + len(cross.get("edges", [])),
        "events": len(events),
    }
    if errors:
        print(f"[build] {len(errors)} ERRORS")
        for e in errors[:80]:
            print("  ✗", e)
    if warns:
        print(f"[build] {len(warns)} warnings")
        for w in warns[:30]:
            print("  !", w)
    if check:
        if errors:
            sys.exit(1)
        print("[build] OK (check mode)")
        return

    # ---------- split into index / tree details / company details ----------
    detail_keys = ("why", "metrics", "sources")
    index_trees = []
    details = {}
    for t in trees:
        idx_nodes = []
        detail_nodes = {}
        for n in t["nodes"]:
            idx_nodes.append({k: n[k] for k in ("id", "name", "nameEn", "layer", "status", "chokepoint", "hub", "hubFor", "summary", "tree", "companies") if k in n})
            detail_nodes[n["id"]] = {k: n[k] for k in detail_keys if n.get(k) not in (None, "", [])}
        details[t["id"]] = {"schema": "gtt-v2-tree", "id": t["id"], "generatedAt": generated_at, "nodes": detail_nodes}
        it = {k: t[k] for k in ("id", "name", "nameEn", "tagline", "summary", "accent", "layers", "edges", "kind") if k in t}
        it["nodes"] = idx_nodes
        it["companies"] = [c.get("id") for c in t.get("companies", []) if c.get("id")]
        index_trees.append(it)
    light_companies = {}
    for cid, c in companies.items():
        light_companies[cid] = {k: c[k] for k in ("id", "name", "nameEn", "role", "nodes", "trees") if k in c}
    index_payload = {
        "schema": "gtt-v2-index",
        "generatedAt": generated_at,
        "trees": index_trees,
        "companies": light_companies,
        "crossEdges": cross.get("edges", []),
        "events": events,
        "sniff": sniff,
        "stats": stats,
    }
    companies_payload = {"schema": "gtt-v2-companies", "generatedAt": generated_at, "companies": companies}

    os.makedirs(SITE_DIR, exist_ok=True)
    details_dir = os.path.join(SITE_DIR, "trees")
    os.makedirs(details_dir, exist_ok=True)
    for tid, d in details.items():
        with open(os.path.join(details_dir, tid + ".json"), "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    keep_detail = {tid + ".json" for tid in details}
    for fn in os.listdir(details_dir):
        if fn.endswith(".json") and fn not in keep_detail:
            try:
                os.remove(os.path.join(details_dir, fn))
            except OSError:
                pass
    with open(os.path.join(SITE_DIR, "companies.json"), "w", encoding="utf-8") as f:
        json.dump(companies_payload, f, ensure_ascii=False, separators=(",", ":"))
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(index_payload, f, ensure_ascii=False, separators=(",", ":"))
    print(f"[build] wrote {OUT}: trees={stats['trees']} nodes={stats['nodes']} companies={stats['companies']} edges={stats['edges']} events={stats['events']}")
    print(f"[build] split: index + {len(details)} tree detail files + companies.json")
    if errors:
        print(f"[build] note: {len(errors)} errors (non-check run still writes)")

if __name__ == "__main__":
    main()
