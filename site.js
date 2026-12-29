/* ラクする道具箱：置けるかの判定・2つを並べる・下のボタン。入力した数字は送信しない。
   元ファイルは tools/site_app.js（site_build.py が site_root/site.js に写す） */
(function () {
  'use strict';
  function num(el) { var v = el ? parseFloat(el.value) : NaN; return v > 0 ? v : null; }
  function cm(x) { return (Math.round(x * 10) / 10) + 'cm'; }

  /* 判定。space={w,d,h} 未入力はnull。p={w,d,h} 単位cm。bed=寝具（向きは変えない） */
  function judge(s, p, bed) {
    var e = 0.0001;
    if (s.w === null && s.d === null && s.h === null) return { state: '', text: '' };
    var kd = bed ? '長さ' : '奥行', bad = [], gap = [], miss = [], turn = false, w = p.w, d = p.d;
    if (s.w !== null && s.d !== null && !bed) {
      var over = function (a, b) { return Math.max(0, a - s.w) + Math.max(0, b - s.d); };
      if (over(p.w, p.d) > e && over(p.d, p.w) < over(p.w, p.d) - e) { turn = true; w = p.d; d = p.w; }
    }
    [['幅', s.w, w], [kd, s.d, d], ['高さ', s.h, p.h]].forEach(function (a) {
      if (a[0] === '高さ' && (bed || !p.h)) return;
      if (a[1] === null) { if (a[0] !== '高さ') miss.push(a[0]); return; }
      if (a[2] - a[1] > e) bad.push(a[0] + ' ' + cm(a[2] - a[1])); else gap.push([a[0], a[1] - a[2]]);
    });
    var tail = miss.length ? '（' + miss.join('・') + 'は未入力）' : '';
    var t = turn ? '向きを90度変えても、' : '';
    if (bed) {
      if (bad.length) return { state: 'ng', text: '寝具より大きい：' + bad.join('・') + tail };
      return { state: 'ok', text: '寝具の内側に収まります。残り：' + gap.map(function (g) { return g[0] + ' ' + cm(g[1]); }).join('・') + tail };
    }
    if (bad.length) return { state: 'ng', text: t + 'はみ出します：' + bad.join('・') + tail, turn: turn };
    var tight = gap.some(function (g) { return g[1] < 1 - e; });
    var head = miss.length ? '入力した所は足ります。' : (turn ? '向きを90度変えれば、本体は置けます。' : '本体は置けます。');
    return { state: tight ? 'tight' : 'ok', turn: turn,
      text: head + 'すき間：' + gap.map(function (g) { return g[0] + ' ' + cm(g[1]); }).join('・') + tail + (tight ? '。ほぼぴったりなので、もう一度測ってください' : '') };
  }
  window.rkJudge = judge;

  function draw(card, s, r) {
    var svg = card.querySelector('svg'); if (!svg) return;
    var w = +card.dataset.w, d = +card.dataset.d, base = +svg.dataset.s;
    var S = Math.min(Math.max(base, (s.w || 0) * 1.1, (s.d || 0) * 1.1), base * 2);
    svg.setAttribute('viewBox', [-S / 2, -S / 2, S, S].join(' '));
    var b = svg.querySelector('.body'), sp = svg.querySelector('.space'), a = r.turn ? d : w, c = r.turn ? w : d;
    b.setAttribute('width', a); b.setAttribute('height', c); b.setAttribute('x', -a / 2); b.setAttribute('y', -c / 2);
    if (s.w && s.d) {
      sp.setAttribute('width', s.w); sp.setAttribute('height', s.d); sp.setAttribute('x', -s.w / 2); sp.setAttribute('y', -s.d / 2);
      sp.style.display = '';
    } else sp.style.display = 'none';
  }

  document.querySelectorAll('.fitbox').forEach(function (box) {
    var q = function (n) { return box.querySelector('[name=' + n + ']'); };
    var cards = [].slice.call(box.querySelectorAll('.fitc')), bed = box.dataset.mode === 'bed', all = box.dataset.all === '1';
    var yes = box.querySelector('.fits'), no = box.querySelector('.fits-no'), cnt = box.querySelector('.cnt'), cat = q('cat');
    function run() {
      var s = { w: num(q('w')), d: num(q('d')), h: num(q('h')) }, nOk = 0, nNo = 0, any = s.w !== null || s.d !== null || s.h !== null;
      cards.forEach(function (c) {
        var r = judge(s, { w: +c.dataset.w, d: +c.dataset.d, h: +c.dataset.h || 0 }, bed);
        var o = c.querySelector('.res'); o.textContent = r.text; o.className = 'res ' + r.state;
        draw(c, s, r);
        if (all) {
          var hide = cat && cat.value && cat.value !== c.dataset.cat; c.hidden = !!hide;
          (r.state === 'ng' ? no : yes).appendChild(c);
          if (!hide) { if (r.state === 'ng') nNo++; else nOk++; }
        }
      });
      if (all) {
        cnt.textContent = any ? ((s.w !== null && s.d !== null) ? '置ける道具 ' : '入力した所が足りる道具 ') + nOk + '件' : '寸法を入れると、置ける道具だけが残ります（いま ' + nOk + '件）';
        box.querySelector('.no-t').textContent = '入らない道具 ' + nNo + '件';
        box.querySelector('.no-d').hidden = nNo === 0;
      }
    }
    if (all) {
      var u = new URLSearchParams(location.search);
      ['w', 'd', 'h'].forEach(function (k) { var v = parseFloat(u.get(k)); if (v > 0 && v <= 1000) q(k).value = v; });
      if (cat && u.get('cat')) { cat.value = u.get('cat'); if (cat.selectedIndex < 0) cat.value = ''; }
    }
    box.addEventListener('input', run); box.addEventListener('submit', function (e) { e.preventDefault(); });
    run();
  });

  function shopClone(from, place, short) {
    return [].slice.call(from.querySelectorAll('a[rel~=sponsored]')).filter(function (a) { return a.id; }).map(function (a) {
      var c = a.cloneNode(true); c.id = a.id.replace(/^[a-z]+-/, place + '-');
      if (short) c.textContent = /rk$/.test(a.id) ? '楽天' : 'Amazon';
      return c;
    });
  }

  /* 2つを並べる：表の中身から作る */
  document.querySelectorAll('.duo').forEach(function (box) {
    var tb = box.parentNode.querySelector('table'); if (!tb) return;
    var hs = [].map.call(tb.querySelectorAll('thead th'), function (t) { return t.textContent; });
    var rs = [].slice.call(tb.querySelectorAll('tbody tr')); if (rs.length < 2) return;
    var names = rs.map(function (r) { return r.querySelector('th a').textContent; });
    var mk = function (i, lab) {
      var s = document.createElement('select'); s.setAttribute('aria-label', lab);
      names.forEach(function (n, k) { s.add(new Option(n, k, k === i, k === i)); }); return s;
    };
    var A = mk(0, '並べる商品（左）'), B = mk(1, '並べる商品（右）'), out = document.createElement('div');
    var top = document.createElement('div'); top.className = 'duo-s'; top.append(A, B); box.append(top, out);
    function cell(cls, txt) { var x = document.createElement('div'); x.className = cls; x.textContent = txt; return x; }
    function run(ev) {
      if (A.value === B.value) { var o = ev && ev.target === B ? A : B; o.value = (+o.value + 1) % names.length; }
      out.textContent = ''; var same = [], a = rs[A.value], b = rs[B.value], ca = a.querySelectorAll('td'), cb = b.querySelectorAll('td');
      for (var i = 0; i < ca.length; i++) {
        var x = ca[i].textContent, y = cb[i].textContent;
        if (x === y) { same.push(hs[i + 1] + '（' + x + '）'); continue; }
        out.append(cell('duo-h', hs[i + 1])); var row = document.createElement('div'); row.className = 'duo-r'; row.append(cell('', x), cell('', y)); out.append(row);
      }
      var sr = document.createElement('div'); sr.className = 'duo-r';
      [a, b].forEach(function (r) { var d = document.createElement('div'); d.className = 'shop'; shopClone(r, 'duo').forEach(function (c) { d.append(c); }); sr.append(d); });
      out.append(cell('duo-h', '商品ページを見る'), sr);
      if (same.length) out.append(cell('fn', '同じ項目：' + same.join('、')));
    }
    A.onchange = B.onchange = run; run(); box.hidden = false;
    var full = box.parentNode.querySelector('details.full'); if (full && innerWidth < 768) full.open = false;
  });

  /* スマホの下のボタン：見ている商品の店のボタンに変わる */
  var st = document.querySelector('.stick');
  if (st) {
    var items = [].slice.call(document.querySelectorAll('.item')), first = st.innerHTML, now = null, ch = document.getElementById('choose'), wait = false;
    var upd = function () {
      wait = false; var mid = innerHeight * 0.5, hit = null;
      items.forEach(function (it) { var r = it.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) hit = it; });
      var c = ch && ch.getBoundingClientRect(), ownBtn = false;
      if (hit) { var br = hit.querySelector('.btns').getBoundingClientRect(); ownBtn = br.top < innerHeight - 72 && br.bottom > 64; }
      st.style.visibility = (!hit && c && c.top < innerHeight && c.bottom > 0) || ownBtn ? 'hidden' : '';
      if (hit === now) return; now = hit;
      if (!hit) { st.innerHTML = first; st.classList.remove('shopbar'); return; }
      st.textContent = ''; st.classList.add('shopbar');
      var n = document.createElement('span'); n.textContent = hit.dataset.short || ''; st.append(n);
      shopClone(hit.querySelector('.btns'), 'stk', true).forEach(function (x) { x.className = ''; st.append(x); });
    };
    addEventListener('scroll', function () { if (!wait) { wait = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd); upd();
  }
})();
