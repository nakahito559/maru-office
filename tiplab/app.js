/* 1분 꿀팁 연구소 · 링크 모음
 * items.json 을 불러와 필터 탭 · 번호 검색 · 카드 목록을 렌더링한다.
 */
(function () {
  'use strict';

  var state = { cat: 'all', q: '' };
  var data = null;

  var el = {
    tabs: document.getElementById('tabs'),
    search: document.getElementById('search'),
    clear: document.getElementById('clear'),
    list: document.getElementById('list'),
    updated: document.getElementById('updated'),
    name: document.getElementById('site-name'),
    handle: document.getElementById('site-handle'),
    tagline: document.getElementById('tagline'),
    disclosure: document.getElementById('disclosure'),
    promo: document.getElementById('promo')
  };

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\s#·\-_/]/g, '');
  }

  function matches(item, raw) {
    var q = norm(raw);
    if (!q) return true;
    var fields = [item.id, item.title, item.note, item.partner, item.chip, item.price && item.price.now];
    return fields.some(function (f) { return norm(f).indexOf(q) !== -1; });
  }

  function catLabel(id) {
    for (var i = 0; i < data.categories.length; i++) {
      if (data.categories[i].id === id) return data.categories[i].label;
    }
    return id;
  }

  function catDesc(id) {
    for (var i = 0; i < data.categories.length; i++) {
      if (data.categories[i].id === id) return data.categories[i].desc || '';
    }
    return '';
  }

  function elt(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }

  function card(item) {
    var a = document.createElement('a');
    a.className = 'card';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.dataset.cat = item.cat;
    a.dataset.id = item.id;
    a.setAttribute('aria-label', '#' + item.id + ' ' + item.title + ' (새 창에서 열림)');

    a.appendChild(elt('span', 'num', '#' + item.id));

    var body = elt('span', 'card-body');
    body.appendChild(elt('span', 'card-title', item.title));

    var meta = elt('span', 'card-meta');
    if (item.partner) meta.appendChild(elt('span', 'partner', item.partner));
    if (item.note) meta.appendChild(elt('span', 'card-note', item.note));
    if (meta.childNodes.length) body.appendChild(meta);

    if (item.price && item.price.now) {
      var price = elt('span', 'price');
      if (item.price.was) {
        price.appendChild(elt('span', 'was', item.price.was));
        price.appendChild(elt('span', 'arrow-mini', '→'));
      }
      price.appendChild(elt('span', 'now', item.price.now));
      if (item.chip) price.appendChild(elt('span', 'chip', item.chip));
      body.appendChild(price);
    } else if (item.chip) {
      var chipRow = elt('span', 'price');
      chipRow.appendChild(elt('span', 'chip', item.chip));
      body.appendChild(chipRow);
    }

    a.appendChild(body);
    var arrow = elt('span', 'arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    a.appendChild(arrow);

    return a;
  }

  function setCat(cat) {
    state.cat = cat;
    renderTabs();
    renderList();
  }

  function applyFeatured() {
    var f = data.featured;
    if (!f || !f.text || !el.promo) return;
    el.promo.textContent = '';
    if (f.badge) el.promo.appendChild(elt('span', 'promo-badge', f.badge));
    el.promo.appendChild(elt('span', 'promo-text', f.text));
    if (f.cta) el.promo.appendChild(elt('span', 'promo-cta', f.cta + ' ›'));
    el.promo.hidden = false;
    el.promo.addEventListener('click', function () {
      state.q = '';
      el.search.value = '';
      el.clear.hidden = true;
      setCat(f.cat || 'all');
      var controls = document.querySelector('.controls');
      if (controls && controls.scrollIntoView) {
        controls.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  function renderTabs() {
    el.tabs.textContent = '';
    data.categories.forEach(function (c) {
      var count = c.id === 'all'
        ? data.items.length
        : data.items.filter(function (i) { return i.cat === c.id; }).length;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab';
      b.dataset.cat = c.id;
      b.setAttribute('aria-pressed', String(state.cat === c.id));
      b.appendChild(document.createTextNode(c.label));
      b.appendChild(elt('span', 'cnt', String(count)));
      b.addEventListener('click', function () {
        state.cat = c.id;
        renderTabs();
        renderList();
        // 탭 전환 시 검색은 유지하되, 결과가 없으면 사용자가 알 수 있게 그대로 둔다.
        if (state.cat === 'all' && state.q) { /* noop */ }
      });
      el.tabs.appendChild(b);
    });
  }

  function filtered() {
    return data.items.filter(function (item) {
      var okCat = state.cat === 'all' || item.cat === state.cat;
      return okCat && matches(item, state.q);
    });
  }

  function summaryEl(htmlParts) {
    var p = elt('p', 'summary');
    p.setAttribute('aria-live', 'polite');
    htmlParts.forEach(function (part) {
      if (part.bold) p.appendChild(elt('strong', '', part.bold));
      p.appendChild(document.createTextNode(part.text || ''));
    });
    return p;
  }

  function renderEmpty() {
    el.list.textContent = '';
    var box = elt('div', 'empty');
    box.appendChild(elt('div', 'empty-icon', '🔍'));
    box.appendChild(elt('h3', '', '찾는 번호가 없어요'));
    box.appendChild(elt('p', '', '영상·고정댓글에 적힌 번호(예: D1, A13)를 그대로 입력했는지 확인해 주세요.'));
    var btn = elt('button', '', '전체 보기');
    btn.type = 'button';
    btn.addEventListener('click', function () {
      state.cat = 'all';
      state.q = '';
      el.search.value = '';
      el.clear.hidden = true;
      renderTabs();
      renderList();
    });
    box.appendChild(btn);
    el.list.appendChild(box);
  }

  function renderList() {
    var items = filtered();
    el.list.textContent = '';

    var term = state.q.trim();
    if (term) {
      el.list.appendChild(summaryEl([
        { text: '‘' + term + '’ 검색 결과 ' },
        { bold: String(items.length) },
        { text: '개' }
      ]));
    } else if (state.cat === 'all') {
      el.list.appendChild(summaryEl([{ text: '전체 링크 ' }, { bold: String(items.length) }, { text: '개' }]));
    } else {
      el.list.appendChild(summaryEl([{ text: catLabel(state.cat) + ' ' }, { bold: String(items.length) }, { text: '개' }]));
    }

    if (!items.length) {
      if (state.cat !== 'all' || term) renderEmpty();
      return;
    }

    // 전체 보기 + 검색어 없음 → 카테고리별 섹션으로 묶어서 표시
    if (state.cat === 'all' && !term) {
      data.categories.forEach(function (c) {
        if (c.id === 'all') return;
        var group = items.filter(function (i) { return i.cat === c.id; });
        if (!group.length) return;
        var sec = elt('section', 'section');
        var head = elt('div', 'section-head');
        head.appendChild(elt('h2', '', c.label));
        if (c.desc) head.appendChild(elt('p', 'section-desc', c.desc));
        sec.appendChild(head);
        var cards = elt('div', 'cards');
        group.forEach(function (i) { cards.appendChild(card(i)); });
        sec.appendChild(cards);
        el.list.appendChild(sec);
      });
      return;
    }

    var cards = elt('div', 'cards');
    items.forEach(function (i) { cards.appendChild(card(i)); });
    el.list.appendChild(cards);
  }

  function applyProfile() {
    var p = data.profile || {};
    if (p.name) el.name.textContent = p.name;
    if (p.handle) el.handle.textContent = p.handle;
    if (p.tagline) el.tagline.textContent = p.tagline;
    if (p.disclosure) el.disclosure.textContent = p.disclosure;
    if (data.updatedAt) {
      var d = String(data.updatedAt).replace(/-/g, '.');
      el.updated.textContent = '최종 업데이트 ' + d;
    }
  }

  function readHash() {
    var h = '';
    try { h = decodeURIComponent(location.hash.replace(/^#/, '')).trim(); } catch (e) { h = ''; }
    if (!h) return;
    for (var i = 0; i < data.items.length; i++) {
      if (data.items[i].id.toLowerCase() === h.toLowerCase()) {
        state.q = data.items[i].id;
        el.search.value = state.q;
        el.clear.hidden = false;
        return;
      }
    }
  }

  function showError() {
    el.list.textContent = '';
    var box = elt('div', 'empty');
    box.appendChild(elt('div', 'empty-icon', '⚠️'));
    box.appendChild(elt('h3', '', '목록을 불러오지 못했어요'));
    box.appendChild(elt('p', '', '잠시 후 새로고침해 주세요. 문제가 계속되면 페이지 주소를 확인해 주세요.'));
    el.list.appendChild(box);
  }

  function bind() {
    el.search.addEventListener('input', function () {
      state.q = el.search.value || '';
      el.clear.hidden = !state.q;
      renderList();
    });
    el.clear.addEventListener('click', function () {
      state.q = '';
      el.search.value = '';
      el.clear.hidden = true;
      el.search.focus();
      renderList();
    });
    el.search.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        el.clear.click();
      }
    });
  }

  function init() {
    fetch('items.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        data = json;
        if (!data || !Array.isArray(data.items) || !Array.isArray(data.categories)) {
          throw new Error('invalid items.json');
        }
        applyProfile();
        applyFeatured();
        readHash();
        bind();
        renderTabs();
        renderList();
      })
      .catch(function (err) {
        if (window.console && console.error) console.error('[tiplab-links]', err);
        showError();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
