/* 全球科技树 · GLOBAL TECH TREE — 前端应用（纯原生 JS，无依赖） */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var DATA = null;
  var TREE_ORDER = ['ai', 'energy', 'space', 'quantum', 'bci', 'network'];
  var STATE = { tree: 'ai', node: null, company: null, side: 'events', evScope: 'all', searchIdx: -1, searchRes: [] };

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function s(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(e);
    return e;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hexA(hex, a) {
    var h = (hex || '#4cc9f0').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  /* label metrics: approximate rendered width in "CJK glyph units" */
  function glyphUnits(str) {
    var u = 0, t = String(str || '');
    for (var i = 0; i < t.length; i++) u += (t.charCodeAt(i) >= 0x2e80) ? 1 : 0.56;
    return u;
  }
  /* wrap a node name into at most 2 lines so it stays inside its column */
  function labelLines(str, maxUnits) {
    var s = String(str || '');
    function wrap(limit) {
      var lines = [], cur = '', cu = 0, i = 0;
      while (i < s.length) {
        var u = glyphUnits(s.charAt(i));
        if (cu + u > limit && cur) {
          lines.push(cur); cur = ''; cu = 0;
          if (lines.length >= 2) break;
        }
        cur += s.charAt(i); cu += u; i++;
      }
      if (cur) lines.push(cur);
      return { lines: lines, done: i >= s.length };
    }
    var r = wrap(maxUnits);
    if (!r.done) {
      r = wrap(Math.max(maxUnits - 1, 2));
      if (r.lines.length === 1) r.lines.push('');
      r.lines[1] += '…';
    }
    return r.lines.length ? r.lines : [''];
  }

  /* ---------- data accessors ---------- */
  function treeById(id) {
    if (!DATA) return null;
    for (var i = 0; i < DATA.trees.length; i++) if (DATA.trees[i].id === id) return DATA.trees[i];
    return null;
  }
  function nodeById(id) {
    if (!DATA || !id) return null;
    for (var i = 0; i < DATA.trees.length; i++) {
      var t = DATA.trees[i];
      for (var j = 0; j < t.nodes.length; j++) if (t.nodes[j].id === id) return t.nodes[j];
    }
    return null;
  }
  function companyById(id) { return DATA && DATA.companies ? DATA.companies[id] : null; }
  function treeOfNode(n) { return n ? treeById(n.tree) : null; }
  function statusLabel(s) { return s === 'core' ? '核心' : s === 'key' ? '关键' : '观察'; }
  function statusCls(s) { return s === 'core' ? 'core' : s === 'key' ? 'key' : 'watch'; }
  function layerName(tree, lid) {
    if (!tree) return lid || '';
    for (var i = 0; i < (tree.layers || []).length; i++) if (tree.layers[i].id === lid) return tree.layers[i].name || lid;
    return lid || '';
  }
  function cpHtml(cp) {
    var out = '<span class="cp">';
    for (var i = 0; i < 3; i++) out += '<i class="' + (i < (cp || 0) ? 'on' : '') + '"></i>';
    return out + '</span>';
  }
  function coInitials(c) {
    var nm = (c.name || '').replace(/\s+/g, '');
    if (/^[\u4e00-\u9fa5]/.test(nm)) return nm.slice(0, 2);
    var parts = (c.nameEn || c.name || '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/);
    return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : (parts[0] || '?')[1] || '')).toUpperCase();
  }
  function fmtDate(iso) {
    if (!iso) return '';
    var m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[1] + '.' + m[2] + '.' + m[3]) : String(iso);
  }

  /* ---------- lazy loading: tree details & company profiles ---------- */
  var DETAIL = { trees: {}, loading: {} };      // tid -> detail payload
  var COMPANIES = { loaded: false, promise: null, failed: false };
  var GRAPH = { k: 1, tx: 0, ty: 0, W: 0, H: 0, fitK: 1, auto: true, lastDrag: 0 };

  function fetchJSON(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function assignInto(dst, src) {
    for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) dst[k] = src[k];
    return dst;
  }
  function markInlineDetails() {
    // when data was injected inline (window.__DATA__), all details are already present
    (DATA.trees || []).forEach(function (t) {
      var has = (t.nodes || []).some(function (n) { return n.why || n.metrics || n.sources; });
      if (has) DETAIL.trees[t.id] = { inline: true };
    });
    COMPANIES.loaded = true;
  }
  function ensureCompanies() {
    if (COMPANIES.loaded) return Promise.resolve(DATA.companies || {});
    if (COMPANIES.failed) return Promise.reject(new Error('公司档案加载失败'));
    if (COMPANIES.promise) return COMPANIES.promise;
    COMPANIES.promise = fetchJSON('./companies.json').then(function (d) {
      var full = d.companies || {};
      DATA.companies = DATA.companies || {};
      for (var cid in full) {
        if (!Object.prototype.hasOwnProperty.call(full, cid)) continue;
        var base = DATA.companies[cid] || {};
        DATA.companies[cid] = assignInto(assignInto({}, base), full[cid]);
      }
      COMPANIES.loaded = true;
      return DATA.companies;
    }).catch(function (err) {
      COMPANIES.promise = null;
      COMPANIES.failed = true;
      throw err;
    });
    return COMPANIES.promise;
  }
  function ensureTreeDetail(tid) {
    if (DETAIL.trees[tid]) return Promise.resolve(DETAIL.trees[tid]);
    if (DETAIL.loading[tid]) return DETAIL.loading[tid];
    DETAIL.loading[tid] = fetchJSON('./trees/' + encodeURIComponent(tid) + '.json').then(function (d) {
      DETAIL.trees[tid] = d;
      var t = treeById(tid);
      var dn = d.nodes || {};
      if (t) {
        (t.nodes || []).forEach(function (n) {
          var extra = dn[n.id];
          if (!extra) return;
          if (extra.why != null) n.why = extra.why;
          if (extra.metrics) n.metrics = extra.metrics;
          if (extra.sources) n.sources = extra.sources;
        });
      }
      return d;
    }).catch(function (err) {
      DETAIL.loading[tid] = null;
      throw err;
    });
    return DETAIL.loading[tid];
  }
  function detailState() {
    return { tree: !!DETAIL.trees[STATE.tree], node: false };
  }

  /* ---------- boot ---------- */
  function boot() {
    var inline = window.__DATA__ || null;
    var load = inline ? Promise.resolve(inline) : fetch('./data.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    load.then(function (d) {
      DATA = d;
      if (inline) markInlineDetails();
      var gl = $('graphLoading'); if (gl) gl.hidden = true;
      if (!treeById(STATE.tree)) STATE.tree = (DATA.trees[0] || {}).id || 'ai';
      renderTabs();
      renderMetaTop();
      renderStats();
      renderSide();
      renderTree();
      bindGlobal();
      bindGraphView();
      var h = (location.hash || '').replace(/^#/, '');
      if (h) handleDeepLink(h);
      prefetch();
    }).catch(function (err) {
      var gl = $('graphLoading'); if (gl) gl.hidden = true;
      $('graphEmpty').hidden = false;
      $('graphEmpty').textContent = '数据加载失败：' + err.message + '（请先运行 python tools/build.py 生成 site/data.json）';
      $('treeTitle').textContent = '数据未就绪';
    });
  }
  function prefetch() {
    var go = function () {
      ensureTreeDetail(STATE.tree).catch(function () { });
      ensureCompanies().then(function () { INDEX = null; }).catch(function () { });
    };
    if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 2500 });
    else setTimeout(go, 1200);
  }

  function handleDeepLink(h) {
    // formats: node=<id> | tree=<id> | co=<id> | tree=<id>&node=<id>
    var m;
    if (h.indexOf('&') >= 0) {
      var parts = h.split('&'), map = {};
      parts.forEach(function (p) { var kv = p.split('='); if (kv.length === 2) map[kv[0]] = kv[1]; });
      if (map.tree && treeById(map.tree)) switchTree(map.tree);
      if (map.node) { var n0 = nodeById(decodeURIComponent(map.node)); if (n0) { switchTree(n0.tree, true); selectNode(n0.id); } return; }
      if (map.co) { var c0 = companyById(decodeURIComponent(map.co)); if (c0) openCompany(c0.id); }
      return;
    }
    if ((m = h.match(/^tree=([\w-]+)$/))) { if (treeById(m[1])) switchTree(m[1]); return; }
    if ((m = h.match(/^node=(.+)$/))) { var n = nodeById(decodeURIComponent(m[1])); if (n) { switchTree(n.tree, true); selectNode(n.id); } return; }
    if ((m = h.match(/^co=(.+)$/))) { var c = companyById(decodeURIComponent(m[1])); if (c) openCompany(c.id); return; }
  }
  function setHash(s) {
    try { history.replaceState(null, '', s ? '#' + s : location.pathname + location.search); } catch (e) { }
  }

  /* ---------- topbar tabs / meta ---------- */
  function renderTabs() {
    var wrap = $('treeTabs');
    wrap.innerHTML = '';
    DATA.trees.forEach(function (t) {
      var b = document.createElement('button');
      b.className = 'tab' + (t.id === STATE.tree ? ' active' : '') + (t.id === 'ai' ? ' main' : '');
      b.style.setProperty('--tabc', t.accent || '#4cc9f0');
      b.setAttribute('data-tree', t.id);
      b.innerHTML = '<span class="dot"></span><span>' + esc(t.name) + '</span><span class="cnt">' + (t.nodes || []).length + '</span>';
      b.addEventListener('click', function () { switchTree(t.id); });
      wrap.appendChild(b);
    });
  }
  function renderMetaTop() {
    var st = DATA.stats || {};
    var gen = DATA.generatedAt ? String(DATA.generatedAt).slice(0, 10) : '';
    $('topbarMeta').innerHTML = '<span><span class="pulse"></span>数据更新 ' + esc(gen) + '</span>' +
      '<span>' + (st.trees || DATA.trees.length) + ' 树 · ' + (st.nodes || 0) + ' 节点 · ' + (st.companies || 0) + ' 公司</span>';
    $('footGen').textContent = '数据生成：' + (DATA.generatedAt || '—');
  }
  function renderStats() {
    var st = DATA.stats || {};
    var items = [
      ['树', st.trees != null ? st.trees : DATA.trees.length, 'cy'],
      ['节点', st.nodes != null ? st.nodes : 0, 'vi'],
      ['公司', st.companies != null ? st.companies : Object.keys(DATA.companies || {}).length, 'go'],
      ['事件', st.events != null ? st.events : (DATA.events || []).length, 'pi']
    ];
    $('statsRow').innerHTML = items.map(function (it) {
      return '<div class="stat"><div class="v ' + it[2] + '">' + it[1] + '</div><div class="k">' + it[0] + '</div></div>';
    }).join('');
  }

  /* ---------- switch tree ---------- */
  function switchTree(id, keepSelection) {
    if (!treeById(id)) return;
    STATE.tree = id;
    if (!keepSelection) { STATE.node = null; closeDrawer(); }
    renderTabs();
    renderTree();
    renderSide();
    if (!keepSelection) setHash('tree=' + id);
    var stage = $('stage');
    if (stage && stage.scrollIntoView) stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------- tree stage ---------- */
  function renderTree() {
    var tree = treeById(STATE.tree);
    if (!tree) return;
    $('treeTitle').textContent = tree.name;
    $('treeNameEn').textContent = tree.nameEn || '';
    $('treeTagline').textContent = tree.tagline || '';
    $('treeSummary').textContent = tree.summary || '';
    renderGraph(tree);
    renderLegend(tree);
  }
  function renderLegend(tree) {
    var hasHub = false;
    var t = treeById(STATE.tree);
    (DATA.crossEdges || []).forEach(function (e) {
      if (t.nodes.some(function (n) { return n.id === e.to || n.id === e.from; })) hasHub = true;
    });
    var l = '<span class="lg"><i style="background:#ffd166;box-shadow:0 0 8px #ffd166"></i>核心节点 core</span>' +
      '<span class="lg"><i style="background:' + hexA(tree.accent, 1) + ';box-shadow:0 0 8px ' + tree.accent + '"></i>关键节点 key</span>' +
      '<span class="lg"><i style="background:rgba(120,160,255,.45)"></i>观察节点 watch</span>' +
      '<span class="lg"><i class="ring"></i>节点越大 = 卡点强度越高（0-3）</span>' +
      '<span class="lg"><i class="l"></i>上下游供给关系（自上而下）</span>';
    if (hasHub) l += '<span class="lg"><i class="dash"></i>跨树枢纽配套（虚线）</span>';
    $('stageLegend').innerHTML = l;
  }

  /* ---------- graph layout + svg ---------- */
  function renderGraph(tree) {
    var svg = $('graphSvg');
    var wrap = $('graphWrap');
    var empty = $('graphEmpty');
    svg.innerHTML = '';
    var nodes = tree.nodes || [];
    if (!nodes.length) { empty.hidden = false; svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); return; }
    empty.hidden = true;

    var accent = tree.accent || '#4cc9f0';
    var layers = (tree.layers && tree.layers.length ? tree.layers : [{ id: '', name: '', desc: '' }]).slice();
    // group nodes per layer, keep layer order (top -> bottom = upstream -> downstream)
    var byLayer = {};
    layers.forEach(function (L) { byLayer[L.id] = []; });
    nodes.forEach(function (n) {
      if (!byLayer[n.layer]) { byLayer[n.layer] = []; layers.push({ id: n.layer, name: n.layer, desc: '' }); }
      byLayer[n.layer].push(n);
    });

    // cross edges
    var cross = DATA.crossEdges || [];
    var inTreeIds = {};
    nodes.forEach(function (n) { inTreeIds[n.id] = true; });
    var hubMap = {}; // fromId -> [{to}]
    var outCross = {}; // fromId -> [{to}]
    cross.forEach(function (e) {
      if (inTreeIds[e.to] && !inTreeIds[e.from]) {
        (hubMap[e.from] = hubMap[e.from] || []).push(e);
      } else if (inTreeIds[e.from] && !inTreeIds[e.to]) {
        (outCross[e.from] = outCross[e.from] || []).push(e);
      } else if (inTreeIds[e.from] && inTreeIds[e.to]) {
        // in-tree cross edge: treat as normal edge if not already in tree.edges
      }
    });
    var hubIds = Object.keys(hubMap);

    // geometry
    var LBL_MAX = 11;            // max "CJK glyph units" per label line (12px font in a 146px column)
    var LBL_LH = 14;             // extra line height
    var nLines = 1;
    nodes.forEach(function (n) { nLines = Math.max(nLines, labelLines(n.name, LBL_MAX).length); });
    hubIds.forEach(function (hid) { var hn = nodeById(hid); if (hn) nLines = Math.max(nLines, labelLines(hn.name, LBL_MAX).length); });
    var COL_W = 146, ROW_H = 100 + (nLines - 1) * LBL_LH, BAND_HDR = 54, BAND_BOT = 30, BAND_GAP = 44;
    var LEFT_LBL = 104, HUB_W = hubIds.length ? 236 : 0, PAD_X = 26, PAD_TOP = 18, PAD_BOT = 34;
    var maxCnt = 1;
    layers.forEach(function (L) { maxCnt = Math.max(maxCnt, (byLayer[L.id] || []).length); });
    var cols = clamp(maxCnt, 2, 6);
    var contentW = cols * COL_W;
    var gridX = PAD_X + LEFT_LBL + HUB_W;
    var W = gridX + contentW + PAD_X;
    var bands = [];
    var y = PAD_TOP + 26;
    layers.forEach(function (L, li) {
      var arr = byLayer[L.id] || [];
      var rows = Math.max(1, Math.ceil(arr.length / cols));
      var perRow = Math.ceil(arr.length / rows);
      bands.push({ layer: L, arr: arr, rows: rows, perRow: perRow, top: y, h: BAND_HDR + rows * ROW_H + BAND_BOT, idx: li });
      y += BAND_HDR + rows * ROW_H + BAND_BOT + BAND_GAP;
    });
    var H = y - BAND_GAP + PAD_BOT;

    // place nodes
    var pos = {};
    bands.forEach(function (B) {
      B.arr.forEach(function (n, i) {
        var r = Math.floor(i / B.perRow);
        var c = i % B.perRow;
        var inRow = Math.min(B.perRow, B.arr.length - r * B.perRow);
        var rowStart = gridX + (contentW - inRow * COL_W) / 2;
        n._x = rowStart + (c + 0.5) * COL_W;
        n._y = B.top + BAND_HDR + r * ROW_H + ROW_H / 2 - 6;
        n._r = 15 + clamp(Number(n.chokepoint) || 0, 0, 3) * 4 + (n.status === 'core' ? 2 : 0);
        pos[n.id] = n;
      });
    });
    // place hub nodes on the left gutter, near the average y of their targets
    var hubPos = {};
    var hubUsed = [];
    hubIds.sort(function (a, b) {
      var ya = avgTargetY(hubMap[a]), yb = avgTargetY(hubMap[b]);
      return ya - yb;
    });
    function avgTargetY(list) {
      var sum = 0, k = 0;
      list.forEach(function (e) { if (pos[e.to]) { sum += pos[e.to]._y; k++; } });
      return k ? sum / k : 0;
    }
    hubIds.forEach(function (hid) {
      var hn = nodeById(hid);
      if (!hn) return;
      var hy = avgTargetY(hubMap[hid]);
      for (var t = 0; t < 12; t++) {
        var hit = false;
        for (var i = 0; i < hubUsed.length; i++) if (Math.abs(hubUsed[i] - hy) < 86) { hit = true; break; }
        if (!hit) break;
        hy += 90;
      }
      hy = clamp(hy, PAD_TOP + 96, H - 70);
      hubUsed.push(hy);
      hubPos[hid] = { x: PAD_X + LEFT_LBL + HUB_W * 0.46, y: hy, r: 22, node: hn };
    });

    GRAPH.W = W; GRAPH.H = H;
    var grp = s('g', { id: 'graphRoot' }, svg);
    applyView();

    // defs
    var defs = s('defs', {}, svg);
    var gl = s('radialGradient', { id: 'nodeGlow', cx: '50%', cy: '50%', r: '50%' }, defs);
    s('stop', { offset: '0%', 'stop-color': accent, 'stop-opacity': '.55' }, gl);
    s('stop', { offset: '60%', 'stop-color': accent, 'stop-opacity': '.18' }, gl);
    s('stop', { offset: '100%', 'stop-color': accent, 'stop-opacity': '0' }, gl);
    var gl2 = s('radialGradient', { id: 'nodeGlowGold', cx: '50%', cy: '50%', r: '50%' }, defs);
    s('stop', { offset: '0%', 'stop-color': '#ffd166', 'stop-opacity': '.6' }, gl2);
    s('stop', { offset: '60%', 'stop-color': '#ffd166', 'stop-opacity': '.2' }, gl2);
    s('stop', { offset: '100%', 'stop-color': '#ffd166', 'stop-opacity': '0' }, gl2);
    var filt = s('filter', { id: 'softGlow', x: '-80%', y: '-80%', width: '260%', height: '260%' }, defs);
    s('feGaussianBlur', { stdDeviation: '2.4', result: 'b' }, filt);
    var mg = s('feMerge', {}, filt);
    s('feMergeNode', { in: 'b' }, mg); s('feMergeNode', { in: 'SourceGraphic' }, mg);

    // layer bands
    var gb = s('g', { 'class': 'bands' }, grp);
    bands.forEach(function (B) {
      var layer = B.layer;
      var rc = s('rect', {
        x: PAD_X + LEFT_LBL - 8 + (HUB_W ? HUB_W - 8 : 0), y: B.top, width: contentW + 16, height: B.h,
        rx: 14, fill: B.idx % 2 ? 'rgba(120,160,255,.025)' : 'rgba(120,160,255,.045)', stroke: 'rgba(120,160,255,.08)'
      }, gb);
      rc.setAttribute('class', 'band-glow');
      s('line', { x1: PAD_X + LEFT_LBL - 8, x2: W - PAD_X, y1: B.top + B.h + BAND_GAP / 2, y2: B.top + B.h + BAND_GAP / 2, 'class': 'band-line' }, gb);
      // layer label
      var lbl = s('text', { x: PAD_X, y: B.top + 28, 'class': 'band-lbl' }, gb);
      lbl.textContent = layer.id || (B.idx + 1);
      var nm = s('text', { x: PAD_X, y: B.top + 46, 'class': 'band-lbl', fill: hexA(accent, .95), style: 'fill:' + hexA(accent, .95) + ';font-size:11.5px;font-weight:600;letter-spacing:.2px;text-transform:none' }, gb);
      nm.textContent = layer.name || '';
      // count
      var cnt = s('text', { x: PAD_X, y: B.top + 62, 'class': 'band-lbl' }, gb);
      cnt.textContent = (B.arr.length + ' 节点');
      cnt.style.fontSize = '9.5px';
    });
    // hub gutter caption
    if (hubIds.length) {
      var hc = s('text', { x: PAD_X, y: PAD_TOP + 12, 'class': 'hub-band-note' }, gb);
      hc.textContent = '◈ 上游枢纽（跨树配套）';
      var hl = s('line', { x1: PAD_X, y1: PAD_TOP + 20, x2: PAD_X + LEFT_LBL + HUB_W - 18, y2: PAD_TOP + 20, stroke: 'rgba(255,209,102,.3)', 'stroke-dasharray': '4 5' }, gb);
    }

    // edges
    var ge = s('g', { 'class': 'edges' }, grp);
    var edgeList = (tree.edges || []).filter(function (e) { return pos[e.from] && pos[e.to]; });
    // endpoint offset grouping
    var outDeg = {}, inDeg = {};
    edgeList.forEach(function (e) { outDeg[e.from] = (outDeg[e.from] || 0) + 1; inDeg[e.to] = (inDeg[e.to] || 0) + 1; });
    var oi = {}, ii = {};
    function spread(idx, n) { return n <= 1 ? 0 : (-14 + (28 * idx) / (n - 1)); }
    var edgePaths = [];
    edgeList.forEach(function (e) {
      var a = pos[e.from], b = pos[e.to];
      var o = oi[e.from] = oi[e.from] || 0, i = ii[e.to] = ii[e.to] || 0;
      var dx1 = spread(o, outDeg[e.from]); oi[e.from]++;
      var dx2 = spread(i, inDeg[e.to]); ii[e.to]++;
      var x1, y1, x2, y2, c1x, c1y, c2x, c2y;
      var dyLayer = layerIndex(layers, a.layer) - layerIndex(layers, b.layer);
      if (dyLayer < 0) { // a above b: bottom -> top
        x1 = a._x + dx1; y1 = a._y + a._r + 3; x2 = b._x + dx2; y2 = b._y - b._r - 3;
        var my = y1 + (y2 - y1) * 0.52;
        c1x = x1; c1y = my; c2x = x2; c2y = y2 - (y2 - y1) * 0.48;
      } else if (dyLayer > 0) { // a below b: top -> bottom
        x1 = a._x + dx1; y1 = a._y - a._r - 3; x2 = b._x + dx2; y2 = b._y + b._r + 3;
        var my2 = y1 + (y2 - y1) * 0.5;
        c1x = x1; c1y = my2; c2x = x2; c2y = y1 + (y2 - y1) * 0.5;
      } else { // same layer: arc below
        x1 = a._x + a._r + 2; y1 = a._y; x2 = b._x - b._r - 2; y2 = b._y;
        var sag = 64 + Math.abs(x2 - x1) * 0.1;
        c1x = x1 + (x2 - x1) * 0.25; c1y = Math.max(y1, y2) + sag;
        c2x = x1 + (x2 - x1) * 0.75; c2y = Math.max(y1, y2) + sag;
      }
      var d = 'M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1);
      var cls = 'ed' + (e.rel === 'demand' ? '' : '') ;
      var p = s('path', { d: d, 'class': 'ed', 'data-from': e.from, 'data-to': e.to, stroke: e.rel === 'compete' ? '#f472b6' : (e.rel === 'demand' ? 'rgba(255,209,102,.55)' : 'rgba(140,170,255,.5)') }, ge);
      edgePaths.push({ p: p, e: e });
      // flow overlay
      s('path', { d: d, 'class': 'ed ed-anim', 'data-from': e.from, 'data-to': e.to, stroke: hexA(accent, .75), 'stroke-width': 1.6 }, ge);
    });
    // hub edges (cross-tree, dashed gold)
    hubIds.forEach(function (hid) {
      var hp = hubPos[hid]; if (!hp) return;
      hubMap[hid].forEach(function (e) {
        var t = pos[e.to]; if (!t) return;
        var x1 = hp.x + hp.r + 4, y1 = hp.y, x2 = t._x - t._r - 4, y2 = t._y;
        var mx = x1 + (x2 - x1) * 0.5;
        var d = 'M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' C' + mx.toFixed(1) + ',' + y1.toFixed(1) + ' ' + mx.toFixed(1) + ',' + y2.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1);
        s('path', { d: d, 'class': 'ed ed-cross', 'data-from': hid, 'data-to': e.to, 'data-cross': '1', stroke: '#ffd166', 'stroke-width': 1.6 }, ge);
      });
    });

    // nodes
    var gn = s('g', { 'class': 'nodes' }, grp);
    nodes.forEach(function (n) {
      var g = s('g', { 'class': 'nd', 'data-nid': n.id, transform: 'translate(' + n._x.toFixed(1) + ',' + n._y.toFixed(1) + ')' }, gn);
      var accentN = tree.accent || '#4cc9f0';
      s('circle', { r: n._r + 13, fill: 'url(#nodeGlow)', 'class': 'halo', opacity: .55 }, g);
      s('circle', { r: n._r, fill: hexA(accentN, .2), stroke: accentN, 'stroke-width': 1.7, filter: 'url(#softGlow)' }, g);
      s('circle', { r: Math.max(3, n._r * 0.34), fill: accentN, opacity: .95 }, g);
      if (n.hub) {
        s('circle', { r: n._r + 6, fill: 'none', stroke: '#ffd166', 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: .85 }, g);
      }
      var lines = labelLines(n.name, LBL_MAX);
      lines.forEach(function (ln, li) {
        var lbl = s('text', { 'class': 'lbl', 'text-anchor': 'middle', y: n._r + 17 + li * LBL_LH }, g);
        lbl.textContent = ln;
      });
      if (n.nameEn) {
        var sub = s('text', { 'class': 'sub', 'text-anchor': 'middle', y: n._r + 17 + (lines.length - 1) * LBL_LH + 13 }, g);
        sub.textContent = n.nameEn.length > 16 ? n.nameEn.slice(0, 15) + '…' : n.nameEn;
      }
      bindNodeEvents(g, n);
    });
    // hub nodes in gutter
    hubIds.forEach(function (hid) {
      var hp = hubPos[hid]; if (!hp) return;
      var n = hp.node;
      var htree = treeOfNode(n) || {};
      var c = htree.accent || '#ffd166';
      var g = s('g', { 'class': 'nd hub-node', 'data-nid': n.id, transform: 'translate(' + hp.x.toFixed(1) + ',' + hp.y.toFixed(1) + ')' }, gn);
      s('circle', { r: hp.r + 14, fill: 'url(#nodeGlowGold)', 'class': 'halo', opacity: .6 }, g);
      s('circle', { r: hp.r, fill: hexA(c, .22), stroke: '#ffd166', 'stroke-width': 1.7, filter: 'url(#softGlow)' }, g);
      s('circle', { r: 6.5, fill: '#ffd166', opacity: .95 }, g);
      var hlines = labelLines(n.name, LBL_MAX);
      hlines.forEach(function (ln, li) {
        var lbl = s('text', { 'class': 'lbl', 'text-anchor': 'middle', y: hp.r + 17 + li * LBL_LH }, g);
        lbl.textContent = ln;
      });
      var sub = s('text', { 'class': 'sub', 'text-anchor': 'middle', y: hp.r + 17 + (hlines.length - 1) * LBL_LH + 13 }, g);
      sub.textContent = (htree.name || '') + ' · 枢纽';
      sub.style.fill = '#e8c07a';
      bindNodeEvents(g, n, true);
    });
    // map for highlight
    tree._edgePaths = edgePaths;
    tree._hubEdges = Array.prototype.slice.call(ge.querySelectorAll('[data-cross]'));
    tree._elById = {};
    Array.prototype.forEach.call(gn.querySelectorAll('.nd'), function (g) { tree._elById[g.getAttribute('data-nid')] = g; });

    // apply prior selection
    if (STATE.node) applyHighlight(STATE.node, tree);
    GRAPH.mode = 'width';
    fitGraph();
  }
  /* ---------- graph view: pan / zoom / fit / fullscreen ---------- */
  function graphMetrics() {
    var sc = $('graphScroll');
    var cw = sc ? sc.clientWidth : 0, ch = sc ? sc.clientHeight : 0;
    if (!cw) cw = ($('graphWrap') || {}).clientWidth || 900;
    if (!ch) ch = ($('graphWrap') || {}).clientHeight || 560;
    return { cw: Math.max(cw, 80), ch: Math.max(ch, 80) };
  }
  function clampView() {
    var svg = $('graphSvg');
    if (!svg || !GRAPH.k) return;
    var m = graphMetrics();
    var vw = m.cw / GRAPH.k, vh = m.ch / GRAPH.k;
    if (vw >= GRAPH.W) GRAPH.tx = (GRAPH.W - vw) / 2;
    else GRAPH.tx = clamp(GRAPH.tx, -6, GRAPH.W - vw + 6);
    if (vh >= GRAPH.H) GRAPH.ty = (GRAPH.H - vh) / 2;
    else GRAPH.ty = clamp(GRAPH.ty, -6, GRAPH.H - vh + 6);
  }
  function applyView() {
    var svg = $('graphSvg');
    if (!svg || !GRAPH.k || !GRAPH.W || !GRAPH.H) return;
    clampView();
    var m = graphMetrics();
    var vw = m.cw / GRAPH.k, vh = m.ch / GRAPH.k;
    svg.setAttribute('viewBox', GRAPH.tx.toFixed(2) + ' ' + GRAPH.ty.toFixed(2) + ' ' + vw.toFixed(2) + ' ' + vh.toFixed(2));
    var pct = $('zoomPct');
    if (pct) pct.textContent = Math.round(GRAPH.k / GRAPH.fitK * 100) + '%';
  }
  function fitGraph() {
    if (!GRAPH.W || !GRAPH.H) return;
    var m = graphMetrics();
    var kAll = Math.min(m.cw / GRAPH.W, m.ch / GRAPH.H);
    if (GRAPH.mode === 'width') {
      var kW = m.cw / GRAPH.W;
      GRAPH.fitK = kW;
      GRAPH.k = kW;
      GRAPH.auto = true;
      GRAPH.tx = 0;
      GRAPH.ty = (GRAPH.H * kW <= m.ch) ? (GRAPH.H - m.ch / kW) / 2 : 0;
      applyView();
      return;
    }
    GRAPH.fitK = kAll;
    GRAPH.k = kAll;
    GRAPH.auto = true;
    GRAPH.tx = (GRAPH.W - m.cw / kAll) / 2;
    GRAPH.ty = (GRAPH.H - m.ch / kAll) / 2;
    applyView();
  }
  function zoomAt(factor, cx, cy) {
    var m = graphMetrics();
    if (cx == null) cx = m.cw / 2;
    if (cy == null) cy = m.ch / 2;
    var oldVw = m.cw / GRAPH.k, oldVh = m.ch / GRAPH.k;
    var ux = GRAPH.tx + cx / GRAPH.k, uy = GRAPH.ty + cy / GRAPH.k;
    var minK = GRAPH.fitK * 0.5, maxK = GRAPH.fitK * 6;
    var nk = clamp(GRAPH.k * factor, minK, maxK);
    if (Math.abs(nk - GRAPH.k) < 1e-6) return;
    GRAPH.k = nk;
    GRAPH.auto = false;
    GRAPH.tx = ux - cx / GRAPH.k;
    GRAPH.ty = uy - cy / GRAPH.k;
    applyView();
  }
  function bindGraphView() {
    var sc = $('graphScroll');
    if (!sc) return;
    var tb = $('graphToolbar');
    if (tb) {
      tb.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-g]'); if (!b) return;
        ev.stopPropagation();
        var act = b.getAttribute('data-g');
        if (act === 'in') zoomAt(1.25);
        else if (act === 'out') zoomAt(0.8);
        else if (act === 'fit') { GRAPH.mode = 'all'; fitGraph(); }
        else if (act === 'fs') toggleFullscreen();
      });
    }
    sc.addEventListener('wheel', function (ev) {
      if (!STATE.tree) return;
      ev.preventDefault();
      var r = sc.getBoundingClientRect();
      var cx = ev.clientX - r.left, cy = ev.clientY - r.top;
      zoomAt(ev.deltaY < 0 ? 1.12 : 0.89, cx, cy);
    }, { passive: false });
    // drag to pan
    var drag = null;
    sc.addEventListener('mousedown', function (ev) {
      if (ev.button !== 0) return;
      if (ev.target.closest('.graph-toolbar')) return;
      drag = { x: ev.clientX, y: ev.clientY, tx: GRAPH.tx, ty: GRAPH.ty, moved: false };
    });
    window.addEventListener('mousemove', function (ev) {
      if (!drag) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;
      GRAPH.auto = false;
      GRAPH.tx = drag.tx - dx / GRAPH.k;
      GRAPH.ty = drag.ty - dy / GRAPH.k;
      applyView();
    });
    window.addEventListener('mouseup', function () {
      if (drag && drag.moved) GRAPH.lastDrag = Date.now();
      drag = null;
    });
    // touch pan/pinch
    var touch = null;
    sc.addEventListener('touchstart', function (ev) {
      if (ev.touches.length === 1) touch = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, tx: GRAPH.tx, ty: GRAPH.ty, d: 0, kind: 'pan' };
      else if (ev.touches.length === 2) {
        var a = ev.touches[0], b = ev.touches[1];
        touch = { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), kind: 'pinch' };
      }
    }, { passive: true });
    sc.addEventListener('touchmove', function (ev) {
      if (!touch) return;
      if (touch.kind === 'pinch' && ev.touches.length === 2) {
        var a = ev.touches[0], b = ev.touches[1];
        var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        var r = sc.getBoundingClientRect();
        if (touch.d > 0) zoomAt(d / touch.d, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top);
        touch.d = d;
        ev.preventDefault();
      } else if (touch.kind === 'pan' && ev.touches.length === 1) {
        var dx = ev.touches[0].clientX - touch.x, dy = ev.touches[0].clientY - touch.y;
        GRAPH.auto = false;
        GRAPH.tx = touch.tx - dx / GRAPH.k;
        GRAPH.ty = touch.ty - dy / GRAPH.k;
        applyView();
        ev.preventDefault();
      }
    }, { passive: false });
    sc.addEventListener('touchend', function (ev) { if (ev.touches.length === 0) touch = null; });
    // resize keeps auto-fit view intact
    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (GRAPH.auto) fitGraph(); else applyView(); }, 120);
    });
    document.addEventListener('fullscreenchange', function () {
      setTimeout(function () { if (GRAPH.auto) fitGraph(); else applyView(); }, 60);
      var fb = document.querySelector('#graphToolbar [data-g="fs"]');
      if (fb) fb.textContent = document.fullscreenElement ? '退出全屏' : '全屏';
    });
  }
  function toggleFullscreen() {
    var wrap = $('graphWrap');
    if (!wrap) return;
    if (document.fullscreenElement) { if (document.exitFullscreen) document.exitFullscreen(); }
    else if (wrap.requestFullscreen) wrap.requestFullscreen();
    else if (wrap.webkitRequestFullscreen) wrap.webkitRequestFullscreen();
  }

  function layerIndex(layers, lid) {
    for (var i = 0; i < layers.length; i++) if (layers[i].id === lid) return i;
    return 0;
  }

  function bindNodeEvents(g, n, isHub) {
    g.addEventListener('mouseenter', function (ev) {
      showTip(n, ev);
      applyHighlight(n.id, treeById(STATE.tree), true);
    });
    g.addEventListener('mousemove', function (ev) { moveTip(ev); });
    g.addEventListener('mouseleave', function () {
      hideTip();
      applyHighlight(STATE.node, treeById(STATE.tree));
    });
    g.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (isHub) { switchTree(n.tree, true); selectNode(n.id); }
      else selectNode(n.id);
    });
  }
  function showTip(n, ev) {
    var tip = $('tooltip');
    var tree = treeById(n.tree);
    var cos = (n.companies || []).map(function (cid) { var c = companyById(cid); return c ? c.name : cid; });
    tip.innerHTML = '<b>' + esc(n.name) + '</b>' +
      '<div class="tt-m">' + esc((n.summary || '').slice(0, 86)) + ((n.summary || '').length > 86 ? '…' : '') + '</div>' +
      '<div class="tt-s">' + esc((tree ? tree.name : '') + ' · ' + statusLabel(n.status) + ' · 卡点 ' + (n.chokepoint || 0) + '/3 · ' + cos.length + ' 家公司') + '</div>';
    tip.hidden = false;
    moveTip(ev);
  }
  function moveTip(ev) {
    var tip = $('tooltip'), wrap = $('graphWrap').getBoundingClientRect();
    var x = ev.clientX - wrap.left + 14, y = ev.clientY - wrap.top + 14;
    x = Math.min(x, wrap.width - 280); y = Math.min(y, wrap.height - 90);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { $('tooltip').hidden = true; }

  function applyHighlight(nodeId, tree, hoverMode) {
    if (!tree || !tree._elById) return;
    var els = tree._elById;
    var active = !!nodeId;
    var nb = {};
    if (active) {
      nb[nodeId] = 1;
      (tree._edgePaths || []).forEach(function (o) {
        if (o.e.from === nodeId || o.e.to === nodeId) { nb[o.e.from] = 1; nb[o.e.to] = 1; }
      });
      (tree._hubEdges || []).forEach(function (p) {
        var f = p.getAttribute('data-from'), t = p.getAttribute('data-to');
        if (f === nodeId || t === nodeId) { nb[f] = 1; nb[t] = 1; }
      });
    }
    for (var id in els) {
      var g = els[id];
      if (!active) { g.classList.remove('dim'); g.classList.remove('sel'); }
      else {
        var on = !!nb[id];
        g.classList.toggle('dim', !on);
        g.classList.toggle('sel', id === nodeId);
      }
    }
    (tree._edgePaths || []).forEach(function (o) {
      var on = active && (o.e.from === nodeId || o.e.to === nodeId);
      o.p.classList.toggle('hl', on);
      o.p.classList.toggle('dim', active && !on);
    });
    (tree._hubEdges || []).forEach(function (p) {
      var on = active && (p.getAttribute('data-from') === nodeId || p.getAttribute('data-to') === nodeId);
      p.classList.toggle('hl', on);
      p.classList.toggle('dim', active && !on);
    });
  }

  /* ---------- selection / drawer ---------- */
  function selectNode(id) {
    var n = nodeById(id);
    if (!n) return;
    STATE.node = id;
    applyHighlight(id, treeById(STATE.tree));
    openDrawer(n, true);
    setHash('node=' + encodeURIComponent(id));
    ensureTreeDetail(n.tree).then(function () {
      if (STATE.node !== id) return;
      openDrawer(n, false);
    }).catch(function () {
      if (STATE.node !== id) return;
      openDrawer(n, false, '详情加载失败，显示摘要信息。');
    });
  }
  function closeDrawer() { $('drawer').classList.remove('open'); STATE.node = null; setHash('tree=' + STATE.tree); }

  function openDrawer(n, loading, warn) {
    var dr = $('drawer');
    if (loading) {
      var tree0 = treeOfNode(n) || {};
      dr.innerHTML = '<div class="dr-head">' +
        '<button class="dr-close" data-act="close" aria-label="关闭">✕</button>' +
        '<div class="dr-tree"><i style="background:' + (tree0.accent || '#4cc9f0') + '"></i>' + esc(tree0.name || '') + '</div>' +
        '<h3 class="dr-h">' + esc(n.name) + '</h3>' +
        '</div><div class="dr-body"><div class="dr-loading"><span class="spinner"></span>正在加载节点详情…</div></div>';
      dr.classList.add('open');
      return;
    }
    var tree = treeOfNode(n) || {};
    var accent = tree.accent || '#4cc9f0';
    var curTree = treeById(STATE.tree);
    // companies in this node
    var cos = (n.companies || []).slice().map(companyById).filter(Boolean);
    // neighbors in current tree
    var gens = [];
    if (curTree) {
      (curTree.edges || []).forEach(function (e) {
        if (e.from === n.id) { var t = nodeById(e.to); if (t) gens.push({ n: t, rel: e.rel || 'supply', dir: 'out', label: e.label }); }
        else if (e.to === n.id) { var f = nodeById(e.from); if (f) gens.push({ n: f, rel: e.rel || 'supply', dir: 'in', label: e.label }); }
      });
    }
    // cross-tree neighbors
    var xo = [];
    (DATA.crossEdges || []).forEach(function (e) {
      if (e.from === n.id) { var t = nodeById(e.to); if (t) xo.push({ n: t, e: e }); }
      else if (e.to === n.id) { var f = nodeById(e.from); if (f) xo.push({ n: f, e: e }); }
    });
    var isHub = !!n.hub;
    var html = '';
    html += '<div class="dr-head">' +
      '<button class="dr-close" data-act="close" aria-label="关闭">✕</button>' +
      '<div class="dr-tree"><i style="background:' + accent + ';box-shadow:0 0 8px ' + accent + '"></i>' + esc(tree.name || '') + ' · ' + esc(tree.nameEn || '') + ' · ' + esc(layerName(tree, n.layer)) + '</div>' +
      '<h3 class="dr-h">' + esc(n.name) + '</h3>' +
      (n.nameEn ? '<div class="dr-en">' + esc(n.nameEn) + '</div>' : '') +
      '<div class="dr-badges">' +
      '<span class="badge ' + statusCls(n.status) + '">' + statusLabel(n.status) + '</span>' +
      '<span class="badge">卡点强度 ' + cpHtml(n.chokepoint) + ' ' + (n.chokepoint || 0) + '/3</span>' +
      (isHub ? '<span class="badge hub">◈ 上游枢纽 · 配套 ' + ((n.hubFor || []).map(function (tid) { var tt = treeById(tid); return tt ? tt.name : tid; }).join('/') || 'AI') + '</span>' : '') +
      '</div></div>';
    html += '<div class="dr-body">';
    if (warn) html += '<div class="dr-warn">' + esc(warn) + '</div>';
    html += '<div class="dr-sec"><h4>这是什么</h4><p>' + esc(n.summary || '') + '</p></div>';
    if (n.why) html += '<div class="dr-sec"><h4>为什么重要</h4><p class="muted">' + esc(n.why) + '</p></div>';
    if (n.metrics && n.metrics.length) {
      html += '<div class="dr-sec"><h4>关键数据</h4><div class="metrics">' + n.metrics.map(function (m) {
        return '<div class="metric"><div class="ml">' + esc(m.label || '') + '</div><div class="mv">' + esc(m.value || '') + '</div></div>';
      }).join('') + '</div></div>';
    }
    if (cos.length) {
      html += '<div class="dr-sec"><h4>核心代表公司（' + cos.length + '）</h4><div class="co-list">' + cos.map(function (c) {
        return '<button class="co-card" data-cid="' + esc(c.id) + '">' +
          '<span class="co-av">' + esc(coInitials(c)) + '</span>' +
          '<span style="min-width:0;text-align:left"><span class="co-nm">' + esc(c.name) + '</span><span class="co-rl" style="display:block">' + esc(c.role || '') + '</span></span>' +
          '<span class="co-ar">›</span></button>';
      }).join('') + '</div></div>';
    }
    if (gens.length) {
      html += '<div class="dr-sec"><h4>相邻节点（' + (curTree ? curTree.name : '') + '）</h4><div class="nb-list">' + gens.map(function (x) {
        return '<button class="nb" data-nid="' + esc(x.n.id) + '">' + (x.dir === 'in' ? '← ' : '') + esc(x.n.name) + '<span class="rel">' + esc(x.rel) + '</span></button>';
      }).join('') + '</div></div>';
    }
    if (xo.length) {
      html += '<div class="dr-sec"><h4>跨树配套关系</h4><div class="nb-list">' + xo.map(function (x) {
        var tt = treeOfNode(x.n);
        return '<button class="nb" data-nid="' + esc(x.n.id) + '" data-tree="' + esc(x.n.tree) + '">' + esc((tt ? tt.name + ' / ' : '') + x.n.name) + '<span class="rel">' + esc(x.e.rel || '') + '</span></button>';
      }).join('') + '</div>' +
        (isHub && curTree && curTree.id !== 'energy' ? '<button class="jump-btn" data-tree-jump="' + esc(n.tree) + '">查看它在「' + esc(tree.name || n.tree) + '」树中的位置 →</button>' : '') +
        '</div>';
    } else if (isHub && curTree && curTree.id !== n.tree) {
      html += '<div class="dr-sec"><button class="jump-btn" data-tree-jump="' + esc(n.tree) + '">查看它在「' + esc(tree.name || n.tree) + '」树中的位置 →</button></div>';
    }
    if (n.sources && n.sources.length) {
      html += '<div class="dr-sec"><h4>资料来源</h4><div class="src-list">' + n.sources.map(function (sx) {
        return '<a href="' + esc(sx.url || '#') + '" target="_blank" rel="noopener noreferrer"><span class="as">' + esc(sx.asOf ? String(sx.asOf).slice(0, 10) : '') + '</span><span>' + esc(sx.title || sx.url || '') + '</span></a>';
      }).join('') + '</div></div>';
    }
    html += '</div>';
    dr.innerHTML = html;
    dr.classList.add('open');
  }

  function openCompany(cid) {
    var c = companyById(cid);
    if (!c) return;
    var m = $('companyModal');
    if (!COMPANIES.loaded) {
      $('modalCard').innerHTML = '<div class="mc-loading"><span class="spinner"></span>正在加载公司档案…</div>';
      m.hidden = false;
      document.body.style.overflow = 'hidden';
      ensureCompanies().then(function () {
        if (m.hidden) return;
        renderCompany(cid);
      }).catch(function () {
        if (m.hidden) return;
        $('modalCard').innerHTML = '<div class="mc-loading">公司档案加载失败，请刷新页面重试。<button class="nb" data-act="close" style="margin-left:8px">关闭</button></div>';
      });
      return;
    }
    renderCompany(cid);
  }
  function renderCompany(cid) {
    var c = companyById(cid);
    if (!c) return;
    var m = $('companyModal');
    var trees = (c.trees || []).map(function (tid) { var t = treeById(tid); return t ? t.name : tid; });
    var html = '';
    html += '<div class="mc-head">' +
      '<button class="mc-close" data-act="close" aria-label="关闭">✕</button>' +
      '<div class="mc-top"><div class="mc-av">' + esc(coInitials(c)) + '</div>' +
      '<div><div class="mc-nm">' + esc(c.name) + '</div><div class="mc-en">' + esc(c.nameEn || '') + '</div></div></div>' +
      '<div class="mc-meta">' +
      (c.ticker ? '<span class="badge">' + esc((c.exchange ? c.exchange + ':' : '') + c.ticker) + '</span>' : '<span class="badge">未上市 / 非上市</span>') +
      (c.hq ? '<span class="badge">总部 ' + esc(c.hq) + '</span>' : '') +
      (c.founded ? '<span class="badge">成立 ' + esc(c.founded) + '</span>' : '') +
      (trees.length ? '<span class="badge" style="border-color:rgba(120,160,255,.3)">' + esc(trees.join(' / ')) + '</span>' : '') +
      '</div></div>';
    html += '<div class="mc-body">';
    if (c.role) html += '<div class="dr-sec"><h4>角色定位</h4><p>' + esc(c.role) + '</p></div>';
    if (c.strength) html += '<div class="dr-sec"><h4>核心技术与差异化优势</h4><p class="muted">' + esc(c.strength) + '</p></div>';
    if (c.focus) html += '<div class="dr-sec"><h4>当前侧重（2025-2026）</h4><p class="muted">' + esc(c.focus) + '</p></div>';
    if (c.products && c.products.length) {
      html += '<div class="dr-sec"><h4>代表产品 / 平台</h4><div class="nb-list">' + c.products.map(function (p) { return '<span class="nb" style="cursor:default">' + esc(p) + '</span>'; }).join('') + '</div></div>';
    }
    if (c.metrics && c.metrics.length) {
      html += '<div class="dr-sec"><h4>关键数据</h4><div class="metrics">' + c.metrics.map(function (x) {
        return '<div class="metric"><div class="ml">' + esc(x.label || '') + '</div><div class="mv">' + esc(x.value || '') + '</div></div>';
      }).join('') + '</div></div>';
    }
    if (c.nodes && c.nodes.length) {
      html += '<div class="dr-sec"><h4>所属节点</h4><div class="nb-list">' + c.nodes.map(function (nid) {
        var n = nodeById(nid); if (!n) return '';
        return '<button class="nb" data-nid="' + esc(nid) + '" data-tree="' + esc(n.tree) + '">' + esc((treeById(n.tree) ? treeById(n.tree).name + ' / ' : '') + n.name) + '</button>';
      }).join('') + '</div></div>';
    }
    if (c.website) html += '<div class="dr-sec"><h4>官网</h4><div class="src-list"><a href="' + esc(c.website) + '" target="_blank" rel="noopener noreferrer">' + esc(c.website) + '</a></div></div>';
    if (c.sources && c.sources.length) {
      html += '<div class="dr-sec"><h4>资料来源</h4><div class="src-list">' + c.sources.map(function (sx) {
        return '<a href="' + esc(sx.url || '#') + '" target="_blank" rel="noopener noreferrer"><span class="as">' + esc(sx.asOf ? String(sx.asOf).slice(0, 10) : '') + '</span><span>' + esc(sx.title || sx.url || '') + '</span></a>';
      }).join('') + '</div></div>';
    }
    html += '</div>';
    $('modalCard').innerHTML = html;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeCompany() {
    $('companyModal').hidden = true;
    document.body.style.overflow = '';
  }

  /* ---------- sidebar ---------- */
  function renderSide() {
    var tabs = [['events', '事件流'], ['sniff', '每日嗅探'], ['meta', '数据口径']];
    var evs = DATA.events || [];
    var sniff = DATA.sniff || {};
    var cands = sniff.candidates || [];
    var counts = { events: evs.length, sniff: cands.length };
    $('sideTabs').innerHTML = tabs.map(function (t) {
      return '<button class="st' + (STATE.side === t[0] ? ' active' : '') + '" data-side="' + t[0] + '">' + t[1] + '<span class="b">' + (counts[t[0]] != null ? counts[t[0]] : '') + '</span></button>';
    }).join('');
    var body = $('sideBody');
    if (STATE.side === 'events') body.innerHTML = sideEventsHtml(evs);
    else if (STATE.side === 'sniff') body.innerHTML = sideSniffHtml(sniff, cands);
    else body.innerHTML = sideMetaHtml();
  }
  function eventItemHtml(e, isSniff, idx) {
    var tree = e.tree || (e.treeIds && e.treeIds[0]) || '';
    var tt = treeById(tree);
    var evTitle = e.titleZh || e.title || '';
    var evSummary = e.summaryZh || e.summary || '';
    var tags = '';
    if (tt) tags += '<span class="tag tree" data-tree="' + esc(tree) + '" style="border-color:' + hexA(tt.accent, .4) + ';color:' + hexA(tt.accent, 1) + '">' + esc(tt.name) + '</span>';
    (e.treeIds || []).forEach(function (tid) {
      if (tid === tree) return;
      var t = treeById(tid); if (!t) return;
      tags += '<span class="tag tree" data-tree="' + esc(tid) + '" style="border-color:' + hexA(t.accent, .4) + ';color:' + hexA(t.accent, 1) + '">' + esc(t.name) + '</span>';
    });
    if (e.importance === 3) tags += '<span class="tag imp3">重大</span>';
    if (isSniff) tags += '<span class="tag warn">待人工确认</span>';
    (e.nodeIds || []).forEach(function (nid) {
      var n = nodeById(nid); if (!n) return;
      tags += '<span class="tag node" data-nid="' + esc(nid) + '" data-tree="' + esc(n.tree) + '">' + esc(n.name) + '</span>';
    });
    (e.companyIds || []).forEach(function (cid) {
      var c = companyById(cid); if (!c) return;
      tags += '<span class="tag co" data-cid="' + esc(cid) + '">' + esc(c.name) + '</span>';
    });
    var srcs = (e.sources || []).map(function (sx) {
      return '<a href="' + esc(sx.url || '#') + '" target="_blank" rel="noopener noreferrer">↗ ' + esc(sx.title || '来源') + '</a>';
    }).join('');
    return '<div class="ev" data-ev>' +
      '<div class="ev-date">' + (isSniff && idx ? '#' + idx + ' · ' : '') + esc(fmtDate(e.date)) + '</div>' +
      '<div class="ev-body"><div class="ev-title" title="' + esc(e.title || '') + '">' + esc(evTitle) + '</div>' +
      '<div class="ev-sum">' + esc(evSummary) + '</div>' +
      '<div class="ev-meta">' + tags + '</div>' +
      (srcs ? '<div class="ev-src">' + srcs + '</div>' : '') +
      '</div></div>';
  }
  function sideEventsHtml(evs) {
    var t = treeById(STATE.tree);
    var list = evs.filter(function (e) {
      if (STATE.evScope === 'all') return true;
      return e.tree === STATE.tree || (e.treeIds || []).indexOf(STATE.tree) >= 0;
    });
    var head = '<div class="sniff-head">共 ' + list.length + ' 条 · 按日期倒序 · 点击条目展开摘要' +
      ' <button class="nb" data-scope="all" style="padding:2px 8px;font-size:11px;' + (STATE.evScope === 'all' ? 'border-color:rgba(76,201,240,.5);color:#fff' : '') + '">全部</button>' +
      '<button class="nb" data-scope="tree" style="padding:2px 8px;font-size:11px;' + (STATE.evScope === 'tree' ? 'border-color:rgba(76,201,240,.5);color:#fff' : '') + '">仅 ' + esc((t || {}).name || '') + '</button>' +
      '</div>';
    if (!list.length) return head + '<div class="side-note">暂无事件。每日嗅探会给出候选，确认后写入事件流。</div>';
    return head + list.map(function (e) { return eventItemHtml(e, false); }).join('');
  }
  function sideSniffHtml(sniff, cands) {
    var head = '<div class="sniff-head"><strong>「每日嗅探」</strong>：每日全网扫描重大技术/公司/方向变化，产出<span class="warn">候选</span>（附中文翻译），经人工确认后合入树数据。' +
      (sniff.date ? ' <span style="font-family:var(--mono);font-size:10.5px;color:var(--txt3)">最近扫描 ' + esc(sniff.date) + '</span>' : '') +
      (sniff.note ? '<br>' + esc(sniff.note) : '') +
      (sniff.count ? '<br><span style="font-family:var(--mono);font-size:10.5px;color:var(--txt3)">本次扫描 ' + sniff.count + ' 条候选</span>' : '') +
      '</div>';
    if (!cands.length) return head + '<div class="side-note">当前扫描暂无候选。运行 <code>python tools/sniff.py</code> 手动触发一次嗅探；候选需人工确认，不自动改写节点与公司档案。</div>';
    return head + cands.map(function (e, i) { return eventItemHtml(e, true, i + 1); }).join('');
  }
  function sideMetaHtml() {
    var st = DATA.stats || {};
    var per = DATA.trees.map(function (t) {
      return '<div class="kv"><span>' + esc(t.name) + '</span><span>' + (t.nodes || []).length + ' 节点 / ' + (t.companies || []).length + ' 公司 / ' + (t.edges || []).length + ' 边</span></div>';
    }).join('');
    return '<div class="meta-tab">' +
      '<h4>阅读指引</h4><ul>' +
      '<li><b>AI 主树</b>四层：L1 底层制造（只收与 AI 直接相关的半导体环节）→ L2 算力基础设施 → L3 模型与软件 → L4 应用层。</li>' +
      '<li><b>五棵独立树</b>：能源、商业航天、量子计算、脑机接口与生物科技、下一代通信与空间计算。</li>' +
      '<li><b>能源</b>不并入 AI 树，但以「上游枢纽」节点挂跨树边配套（AI 树左侧金色虚线节点）。</li>' +
      '<li>点击节点看详情与相邻关系；公司卡片可继续点开公司档案。</li>' +
      '<li><b>状态</b>：核心 core / 关键 key / 观察 watch；<b>卡点强度</b> 0-3（越高越稀缺、越难替代，节点越大）。</li>' +
      '</ul>' +
      '<h4>当前统计</h4><div class="kv"><span>树</span><span>' + (st.trees || DATA.trees.length) + '</span></div>' +
      '<div class="kv"><span>节点</span><span>' + (st.nodes || 0) + '</span></div>' +
      '<div class="kv"><span>公司</span><span>' + (st.companies || 0) + '</span></div>' +
      '<div class="kv"><span>关系边</span><span>' + (st.edges || 0) + '</span></div>' +
      '<div class="kv"><span>事件</span><span>' + (st.events || (DATA.events || []).length) + '</span></div>' +
      '<div style="height:8px"></div>' + per +
      '<h4 style="margin-top:16px">数据口径与免责声明</h4><ul>' +
      '<li>数据为公开资料人工整理 + 每日嗅探候选；涉及规模、产能、份额、性能的数字多为估算，标注「约 / 估 / E」；货币未注明时为美元。</li>' +
      '<li>节点与公司为「核心代表」而非穷尽清单；面向投研与产业进展跟踪，不构成任何投资建议。</li>' +
      '<li>科技树低频维护：季度性复盘更新；每日嗅探只产出待确认候选。</li>' +
      '<li>数据生成时间：' + esc(DATA.generatedAt || '—') + '</li>' +
      '</ul>' +
      '</div>';
  }
  function bindSide() {
    var sideTabs = $('sideTabs'), sideBody = $('sideBody');
    sideTabs.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-side]'); if (!b) return;
      STATE.side = b.getAttribute('data-side');
      renderSide();
    });
    sideBody.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-tree], [data-nid], [data-cid], [data-scope]');
      if (t) {
        if (t.hasAttribute('data-cid')) { ev.stopPropagation(); openCompany(t.getAttribute('data-cid')); return; }
        if (t.hasAttribute('data-nid')) { ev.stopPropagation(); var n = nodeById(t.getAttribute('data-nid')); if (n) { switchTree(n.tree, true); selectNode(n.id); } return; }
        if (t.hasAttribute('data-tree')) { ev.stopPropagation(); switchTree(t.getAttribute('data-tree')); return; }
        if (t.hasAttribute('data-scope')) { ev.stopPropagation(); STATE.evScope = t.getAttribute('data-scope'); renderSide(); return; }
      }
      var item = ev.target.closest('.ev');
      if (item) { item.classList.toggle('open'); }
    });
  }

  /* ---------- drawer / modal event delegation ---------- */
  function bindDrawer() {
    var dr = $('drawer');
    dr.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-act], [data-cid], [data-nid], [data-tree-jump]');
      if (!t) return;
      if (t.getAttribute('data-act') === 'close') { closeDrawer(); return; }
      if (t.hasAttribute('data-cid')) { openCompany(t.getAttribute('data-cid')); return; }
      if (t.hasAttribute('data-tree-jump')) {
        var tid = t.getAttribute('data-tree-jump');
        switchTree(tid, true);
        if (STATE.node) selectNode(STATE.node);
        return;
      }
      if (t.hasAttribute('data-nid')) {
        var nid = t.getAttribute('data-nid');
        var n = nodeById(nid);
        if (n) {
          if (n.tree !== STATE.tree) switchTree(n.tree, true);
          selectNode(nid);
        }
        return;
      }
    });
    var modal = $('companyModal');
    modal.addEventListener('click', function (ev) {
      if (ev.target === modal) { closeCompany(); return; }
      var t = ev.target.closest('[data-act], [data-nid]');
      if (!t) return;
      if (t.getAttribute('data-act') === 'close') { closeCompany(); return; }
      if (t.hasAttribute('data-nid')) {
        var n = nodeById(t.getAttribute('data-nid'));
        if (n) { closeCompany(); switchTree(n.tree, true); selectNode(n.id); }
      }
    });
  }

  /* ---------- search ---------- */
  function buildIndex() {
    var idx = [];
    DATA.trees.forEach(function (t) {
      (t.nodes || []).forEach(function (n) {
        idx.push({ kind: 'node', title: n.name, sub: t.name + ' · ' + (n.nameEn || '') + ' · ' + layerName(t, n.layer), keys: [n.name, n.nameEn || '', t.name, n.summary || '', n.id].join(' '), data: n });
      });
    });
    Object.keys(DATA.companies || {}).forEach(function (cid) {
      var c = DATA.companies[cid];
      idx.push({ kind: 'company', title: c.name, sub: (c.nameEn || '') + ' · ' + (c.role || '').slice(0, 40), keys: [c.name, c.nameEn || '', c.role || '', c.strength || '', c.id, (c.products || []).join(' ')].join(' '), data: c });
    });
    (DATA.events || []).forEach(function (e) {
      var et = e.titleZh || e.title || '';
      var es = e.summaryZh || e.summary || '';
      idx.push({ kind: 'event', title: et, sub: fmtDate(e.date) + ' · ' + es.slice(0, 40), keys: [e.title || '', e.titleZh || '', e.summary || '', e.summaryZh || '', (e.tags || []).join(' ')].join(' '), data: e });
    });
    return idx;
  }
  var INDEX = null;
  function doSearch(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) { STATE.searchRes = []; $('searchDrop').hidden = true; return; }
    if (!COMPANIES.loaded && !COMPANIES.failed) {
      ensureCompanies().then(function () {
        INDEX = null;
        var cur = ($('searchInput') || {}).value || '';
        if (cur.trim().toLowerCase() === q) doSearch(cur);
      }).catch(function () { });
    }
    if (!INDEX) INDEX = buildIndex();
    var terms = q.split(/\s+/);
    var res = INDEX.filter(function (it) {
      var k = it.keys.toLowerCase();
      return terms.every(function (t) { return k.indexOf(t) >= 0; });
    });
    // ranking: node first, exact title matches first
    res.sort(function (a, b) {
      var sa = (a.title.toLowerCase().indexOf(q) === 0 ? 0 : 1) + (a.kind === 'node' ? 0 : a.kind === 'company' ? 1 : 2);
      var sb = (b.title.toLowerCase().indexOf(q) === 0 ? 0 : 1) + (b.kind === 'node' ? 0 : b.kind === 'company' ? 1 : 2);
      return sa - sb;
    });
    STATE.searchRes = res.slice(0, 24);
    STATE.searchIdx = -1;
    renderSearchDrop();
  }
  function renderSearchDrop() {
    var drop = $('searchDrop');
    var res = STATE.searchRes;
    if (!res.length) {
      drop.innerHTML = '<div class="sr-empty">未找到匹配的节点 / 公司 / 事件</div>';
      drop.hidden = false;
      return;
    }
    var kmap = { node: '节点', company: '公司', event: '事件' };
    drop.innerHTML = res.map(function (r, i) {
      return '<div class="sr-item' + (i === STATE.searchIdx ? ' active' : '') + '" data-i="' + i + '">' +
        '<span class="sr-kind ' + r.kind + '">' + kmap[r.kind] + '</span>' +
        '<span class="sr-main"><span class="sr-title">' + esc(r.title) + '</span><span class="sr-sub">' + esc(r.sub) + '</span></span></div>';
    }).join('');
    drop.hidden = false;
  }
  function pickSearch(i) {
    var r = STATE.searchRes[i]; if (!r) return;
    $('searchDrop').hidden = true;
    $('searchInput').value = '';
    STATE.searchRes = [];
    if (r.kind === 'node') { switchTree(r.data.tree, true); selectNode(r.data.id); }
    else if (r.kind === 'company') { openCompany(r.data.id); }
    else {
      STATE.side = 'events';
      STATE.evScope = 'all';
      renderSide();
      var items = $('sideBody').querySelectorAll('.ev');
      // find first event matching title
      for (var i = 0; i < items.length; i++) {
        if (items[i].querySelector('.ev-title').textContent === r.title) {
          items[i].classList.add('open');
          items[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
          break;
        }
      }
    }
  }
  function bindSearch() {
    var inp = $('searchInput'), drop = $('searchDrop');
    var timer = null;
    inp.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { doSearch(inp.value); }, 110);
    });
    inp.addEventListener('focus', function () { if (inp.value.trim()) doSearch(inp.value); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (STATE.searchRes.length) { STATE.searchIdx = (STATE.searchIdx + 1) % STATE.searchRes.length; renderSearchDrop(); } }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (STATE.searchRes.length) { STATE.searchIdx = (STATE.searchIdx - 1 + STATE.searchRes.length) % STATE.searchRes.length; renderSearchDrop(); } }
      else if (ev.key === 'Enter') { ev.preventDefault(); if (STATE.searchIdx >= 0) pickSearch(STATE.searchIdx); else if (STATE.searchRes.length) pickSearch(0); }
      else if (ev.key === 'Escape') { drop.hidden = true; inp.blur(); }
    });
    drop.addEventListener('mousedown', function (ev) {
      var it = ev.target.closest('.sr-item'); if (!it) return;
      ev.preventDefault();
      pickSearch(Number(it.getAttribute('data-i')));
    });
    document.addEventListener('click', function (ev) {
      if (!$('searchWrap').contains(ev.target)) drop.hidden = true;
    });
  }

  /* ---------- global bindings ---------- */
  function bindGlobal() {
    bindSearch();
    bindSide();
    bindDrawer();
    document.addEventListener('keydown', function (ev) {
      if (ev.key === '/' && document.activeElement !== $('searchInput') && !/input|textarea/i.test((document.activeElement || {}).tagName || '')) {
        ev.preventDefault(); $('searchInput').focus();
      }
      if (ev.key === 'Escape') {
        if (!$('companyModal').hidden) { closeCompany(); return; }
        if ($('drawer').classList.contains('open')) closeDrawer();
      }
    });
    $('graphScroll').addEventListener('click', function (ev) {
      if (Date.now() - GRAPH.lastDrag < 260) return;
      if (!ev.target.closest('.nd') && STATE.node) { closeDrawer(); applyHighlight(null, treeById(STATE.tree)); }
    });
    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace(/^#/, ''); if (h) handleDeepLink(h);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
