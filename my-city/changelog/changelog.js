/* 更新日志：优先实时读取 GitHub 公共提交 API，失败时回退到同目录 fallback.json 快照 */
(function () {
  'use strict';
  var list = document.getElementById('clList');
  var sourceEl = document.getElementById('clSource');
  var updatedEl = document.getElementById('clUpdated');
  if (!list) return;
  var API = 'https://api.github.com/repos/WinbowJi/city-mayor/commits?per_page=60';
  var CACHE_KEY = 'cm_changelog_v1';
  var CACHE_TTL = 10 * 60 * 1000;
  var REPO_URL = 'https://github.com/WinbowJi/city-mayor/commits/main';

  var lang = 'zh';
  try { lang = localStorage.getItem('telson.lang') || 'zh'; } catch (e) { }
  if (lang !== 'en' && lang !== 'zh-TW') lang = 'zh';

  function L(zh, tw, en) { return lang === 'en' ? en : (lang === 'zh-TW' ? tw : zh); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var BADGES = {
    feat: ['新功能', '新功能', 'New'],
    fix: ['修复', '修復', 'Fix'],
    balance: ['平衡', '平衡', 'Balance'],
    test: ['测试', '測試', 'Tests'],
    docs: ['文档', '文件', 'Docs'],
    chore: ['杂项', '雜項', 'Chores'],
    refactor: ['重构', '重構', 'Refactor'],
    perf: ['性能', '效能', 'Perf'],
    build: ['构建', '建置', 'Build'],
    style: ['样式', '樣式', 'Style'],
    other: ['更新', '更新', 'Update']
  };

  var state = null;

  function parseCommit(c) {
    var msg = String(c.message || '').split(/\r?\n/)[0];
    var m = /^([a-zA-Z]+)(\([^)]*\))?:\s*([\s\S]*)$/.exec(msg);
    var type = 'other', text = msg;
    if (m && BADGES[m[1].toLowerCase()]) {
      type = m[1].toLowerCase();
      text = m[3] || msg;
    }
    return {
      sha: String(c.sha || ''),
      date: String(c.date || ''),
      type: type,
      text: text,
      url: c.url || (REPO_URL)
    };
  }

  function locale() {
    return lang === 'en' ? 'en-US' : (lang === 'zh-TW' ? 'zh-TW' : 'zh-CN');
  }

  function formatTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString(locale(), { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) { return ''; }
  }

  function formatDay(day) {
    try {
      var d = new Date(day + 'T00:00:00');
      return d.toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
    } catch (e) { return day; }
  }

  function render() {
    if (!state) {
      list.innerHTML = '<p class="cl-note">' + esc(L('正在读取 GitHub 提交记录…', '正在讀取 GitHub 提交記錄…', 'Loading commits from GitHub…')) + '</p>';
      return;
    }
    var data = state.data || [];
    if (!data.length) {
      list.innerHTML = '<p class="cl-note">' + esc(L('暂时没有读取到提交记录，可以直接去 GitHub 查看。', '暫時沒有讀取到提交記錄，可以直接去 GitHub 查看。', 'No commits were loaded right now — you can view them directly on GitHub.')) + '</p>';
      return;
    }
    if (sourceEl) {
      sourceEl.innerHTML = state.source === 'api'
        ? L('数据来源：<b>GitHub 实时提交记录</b>（WinbowJi/city-mayor）', '資料來源：<b>GitHub 即時提交記錄</b>（WinbowJi/city-mayor）', 'Source: <b>live GitHub commits</b> (WinbowJi/city-mayor)')
        : L('GitHub 接口暂时不可用，当前显示<b>本地快照</b>（生成于 ' + esc((state.generated || '').slice(0, 10)) + '）', 'GitHub 介面暫時不可用，目前顯示<b>本機快照</b>（產生於 ' + esc((state.generated || '').slice(0, 10)) + '）', 'GitHub API is unavailable right now, showing a <b>local snapshot</b> (generated ' + esc((state.generated || '').slice(0, 10)) + ')');
    }
    if (updatedEl) {
      var latest = '';
      data.forEach(function (raw) { if (raw.date && raw.date > latest) latest = raw.date; });
      var t = latest ? formatTime(latest) : '';
      updatedEl.textContent = t ? L('最近更新：' + t, '最近更新：' + t, 'Last updated: ' + t) : '';
    }
    var groups = {};
    data.forEach(function (raw) {
      var c = parseCommit(raw);
      var day = c.date.slice(0, 10) || '—';
      (groups[day] = groups[day] || []).push(c);
    });
    var days = Object.keys(groups).sort().reverse();
    var html = '';
    days.forEach(function (day) {
      var items = groups[day];
      html += '<section class="cl-day"><h3>' + esc(formatDay(day)) + ' <span>' + items.length + ' ' + esc(L('条', '條', 'commits')) + '</span></h3>';
      items.forEach(function (c) {
        var label = BADGES[c.type] || BADGES.other;
        html += '<div class="cl-item">' +
          '<span class="cl-badge cl-badge--' + esc(c.type) + '">' + esc(L(label[0], label[1], label[2])) + '</span>' +
          '<span class="cl-msg">' + esc(c.text) + '</span>' +
          '<span class="cl-meta"><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.sha.slice(0, 7)) + ' ↗</a></span>' +
          '</div>';
      });
      html += '</section>';
    });
    list.innerHTML = html;
  }

  function load() {
    try {
      var cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (cached && cached.at && Date.now() - cached.at < CACHE_TTL && Array.isArray(cached.data)) {
        return Promise.resolve({ data: cached.data, source: 'api' });
      }
    } catch (e) { }
    if (typeof fetch !== 'function') return loadFallback();
    return fetch(API, { headers: { 'Accept': 'application/vnd.github+json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (arr) {
        if (!Array.isArray(arr)) throw new Error('bad payload');
        var data = arr.map(function (c) {
          return {
            sha: c.sha,
            date: (c.commit && c.commit.author && c.commit.author.date) || '',
            message: String((c.commit && c.commit.message) || '').split(/\r?\n/)[0],
            url: c.html_url || ''
          };
        });
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: data })); } catch (e) { }
        return { data: data, source: 'api' };
      })
      .catch(loadFallback);
  }

  function loadFallback() {
    return fetch('fallback.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { return { data: j.commits || [], source: 'fallback', generated: j.generated || '' }; })
      .catch(function () { return { data: [], source: 'fallback', generated: '' }; });
  }

  render();
  load().then(function (s) { state = s; render(); });

  document.addEventListener('telson:lang', function (ev) {
    var next = ev && ev.detail && ev.detail.lang;
    lang = next === 'en' ? 'en' : (next === 'zh-TW' ? 'zh-TW' : 'zh');
    render();
  });
})();
