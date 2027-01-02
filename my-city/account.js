/* 游戏介绍页的账号面板：注册 / 登录 / 云端存档列表（跟随站点三语切换） */
(function () {
  function $(s) { return document.querySelector(s); }

  var form = $('#authForm');
  if (!form) return;

  var msg = $('#authMsg');
  var body = $('#cloudBody');
  var btnLogin = $('#btnLogin');
  var btnRegister = $('#btnRegister');
  var heroBtn = $('#heroAuthBtn');
  var authTitle = $('#authTitle');
  var authLogged = $('#authLogged');
  var authWho = $('#authWho');

  var lang = 'zh';
  try {
    lang = localStorage.getItem('telson.lang') || 'zh';
  } catch (e) { }
  if (lang !== 'en' && lang !== 'zh-TW') lang = 'zh';

  function L(zh, tw, en) {
    return lang === 'en' ? en : (lang === 'zh-TW' ? tw : zh);
  }

  function setHeroText(zh, tw, en) {
    if (!heroBtn) return;
    heroBtn.setAttribute('data-zh', zh);
    heroBtn.setAttribute('data-zh-tw', tw);
    heroBtn.setAttribute('data-en', en);
    heroBtn.textContent = L(zh, tw, en);
  }

  function setLoggedIn(user) {
    if (form) form.hidden = true;
    if (authLogged) authLogged.hidden = false;
    if (authWho) authWho.textContent = user.username;
    if (authTitle) authTitle.textContent = L('已登录', '已登入', 'Signed in');
    setHeroText('已登录 · ' + user.username, '已登入 · ' + user.username, 'Signed in · ' + user.username);
  }

  function setGuest() {
    if (form) form.hidden = false;
    if (authLogged) authLogged.hidden = true;
    if (authTitle) authTitle.textContent = L('登录 / 注册', '登入 / 註冊', 'Sign in / Sign up');
    setHeroText('登录 / 注册', '登入 / 註冊', 'Sign in / Sign up');
  }

  function say(text, kind) {
    if (!msg) return;
    msg.textContent = text || '';
    msg.className = 'auth-msg' + (kind ? ' auth-msg--' + kind : '');
  }

  function busy(on) {
    if (btnLogin) btnLogin.disabled = on;
    if (btnRegister) btnRegister.disabled = on;
  }

  function fmtTime(ts) {
    try {
      var loc = lang === 'en' ? 'en-US' : (lang === 'zh-TW' ? 'zh-TW' : 'zh-CN');
      return new Date(ts * 1000).toLocaleString(loc, { hour12: false });
    } catch (e) {
      return '';
    }
  }

  function slotLabel(s) {
    if (s.id === 'auto') return L('自动存档', '自動存檔', 'Autosave');
    return s.name || L('未命名存档', '未命名存檔', 'Untitled save');
  }

  var lastView = { kind: 'guest', noteKey: 'default', user: null, saves: [] };

  function guestNote(key) {
    if (key === 'offline') return L('云端服务暂时连不上（可能维护中）。不登录也能玩，进度存在本机浏览器里。',
      '雲端服務暫時連不上（可能維護中）。不登入也能玩，進度存在本機瀏覽器裡。',
      'Cloud service is temporarily unreachable (maybe under maintenance). You can still play without signing in — progress is saved in this browser.');
    if (key === 'opening') return L('云端存档正在开通中。现在进游戏用的是这台电脑上的本机存档，等开通后登录即可同步。',
      '雲端存檔正在開通中。現在進遊戲用的是這臺電腦上的本機存檔，等開通後登入即可同步。',
      'Cloud saves are still being set up. For now the game uses local saves on this computer; sign in once it is live to sync.');
    return L('尚未登录。登录后这里会列出你在云端的全部存档，可以直接读档继续。',
      '尚未登入。登入後這裡會列出你在雲端的全部存檔，可以直接讀檔繼續。',
      'Not signed in yet. Once you sign in, all your cloud saves will be listed here so you can load and continue.');
  }

  function renderGuest(noteKey) {
    setGuest();
    lastView = { kind: 'guest', noteKey: noteKey || 'default', user: null, saves: [] };
    body.innerHTML =
      '<p class="muted" style="font-size:13.5px;margin:0">' +
      escapeHtml(guestNote(lastView.noteKey)) +
      '</p>';
  }

  function renderSaves(user, saves) {
    setLoggedIn(user);
    lastView = { kind: 'saves', noteKey: 'default', user: user, saves: saves };
    var head = '<p class="auth-user">' + escapeHtml(L('已登录：', '已登入：', 'Signed in: ')) +
      '<strong>' + escapeHtml(user.username) + '</strong>' +
      ' <button type="button" class="linkbtn" id="btnLogout">' + escapeHtml(L('退出', '登出', 'Sign out')) + '</button></p>';
    if (!saves.length) {
      body.innerHTML = head + '<p class="muted" style="font-size:13.5px;margin:10px 0 0">' +
        escapeHtml(L('云端还没有存档。进入游戏后新建存档会自动同步。',
          '雲端還沒有存檔。進入遊戲後新建存檔會自動同步。',
          'No cloud saves yet. New saves will sync automatically once you play.')) + '</p>';
    } else {
      var rows = saves.map(function (s) {
        return '<div class="save-row">' +
          '<span class="save-slot">' + escapeHtml(slotLabel(s)) + '</span>' +
          '<span class="save-size">' + Math.round(s.bytes / 1024) + ' KB · ' + fmtTime(s.updatedAt) + '</span>' +
          '<a class="save-go" href="play/?save=' + encodeURIComponent(s.id) + '">' +
          escapeHtml(L('继续游玩 →', '繼續遊玩 →', 'Continue →')) + '</a>' +
          '<button type="button" class="linkbtn" data-crename="' + escapeHtml(s.id) + '">' +
          escapeHtml(L('重命名', '重新命名', 'Rename')) + '</button>' +
          '<button type="button" class="linkbtn" data-cdel="' + escapeHtml(s.id) + '">' +
          escapeHtml(L('删除', '刪除', 'Delete')) + '</button>' +
          '</div>';
      }).join('');
      body.innerHTML = head + rows;
    }
    body.querySelectorAll('[data-crename]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-crename');
        var cur = (saves.find(function (x) { return x.id === id; }) || {}).name || '';
        var name = window.prompt(L('重命名云端存档', '重新命名雲端存檔', 'Rename cloud save'), cur);
        if (name == null) return;
        name = String(name).trim().slice(0, 40);
        if (!name) { say(L('名字不能为空', '名稱不能為空', 'Name cannot be empty'), 'err'); return; }
        MCCloud.rename(id, name).then(function () {
          say(L('已重命名', '已重新命名', 'Renamed'), 'ok');
          refresh();
        }).catch(function (e) {
          say(L('重命名失败：', '重新命名失敗：', 'Rename failed: ') + e.message, 'err');
        });
      });
    });
    body.querySelectorAll('[data-cdel]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-cdel');
        var cur = ((saves.find(function (x) { return x.id === id; }) || {}).name) || slotLabel({ id: id, name: '' });
        if (!window.confirm(L('确定删除云端存档「' + cur + '」？此操作不可恢复。', '確定刪除雲端存檔「' + cur + '」？此操作不可恢復。', 'Delete cloud save "' + cur + '"? This cannot be undone.'))) return;
        MCCloud.del(id).then(function () {
          say(L('已删除云端存档', '已刪除雲端存檔', 'Cloud save deleted'), 'ok');
          refresh();
        }).catch(function (e) {
          say(L('删除失败：', '刪除失敗：', 'Delete failed: ') + e.message, 'err');
        });
      });
    });
    var lo = $('#btnLogout');
    if (lo) lo.addEventListener('click', function () {
      busy(true);
      MCCloud.logout().then(function () {
        say(L('已退出登录', '已登出', 'Signed out'), 'ok');
        refresh();
      }).catch(function (e) {
        say(L('退出失败：', '登出失敗：', 'Sign out failed: ') + e.message, 'err');
      }).then(function () { busy(false); });
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function refresh() {
    renderGuest('default');
    return MCCloud.me().then(function (j) {
      if (!j.user) {
        renderGuest('default');
        return;
      }
      renderSaves(j.user, j.saves || []);
    }).catch(function () {
      renderGuest('offline');
    });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var u = ($('#authUser').value || '').trim();
    var p = $('#authPass').value || '';
    if (!u || !p) { say(L('请填写用户名和密码', '請填寫使用者名稱和密碼', 'Enter your username and password'), 'err'); return; }
    busy(true);
    say(L('登录中…', '登入中…', 'Signing in…'));
    MCCloud.login(u, p).then(function (j) {
      say(L('欢迎回来，', '歡迎回來，', 'Welcome back, ') + j.user.username, 'ok');
      $('#authPass').value = '';
      refresh();
    }).catch(function (e) {
      say(e.status === 401 ? L('用户名或密码不对', '使用者名稱或密碼不對', 'Incorrect username or password')
        : e.status === 429 ? L('尝试太频繁，请稍后再试', '嘗試太頻繁，請稍後再試', 'Too many attempts, please try again later')
          : L('登录失败：', '登入失敗：', 'Sign in failed: ') + e.message, 'err');
    }).then(function () { busy(false); });
  });

  if (btnRegister) {
    btnRegister.addEventListener('click', function () {
      var u = ($('#authUser').value || '').trim();
      var p = $('#authPass').value || '';
      if (!u || p.length < 8) {
        say(L('用户名 3～24 位、密码至少 8 位', '使用者名稱 3～24 位、密碼至少 8 位', 'Username 3–24 characters, password at least 8'), 'err');
        return;
      }
      busy(true);
      say(L('注册中…', '註冊中…', 'Creating account…'));
      MCCloud.register(u, p).then(function (j) {
        say(L('注册成功，已自动登录：', '註冊成功，已自動登入：', 'Account created and signed in: ') + j.user.username, 'ok');
        $('#authPass').value = '';
        refresh();
      }).catch(function (e) {
        say(e.status === 409 ? L('这个用户名已被占用', '這個使用者名稱已被占用', 'That username is already taken')
          : e.status === 429 ? L('注册太频繁，请稍后再试', '註冊太頻繁，請稍後再試', 'Too many sign-ups, please try again later')
            : L('注册失败：', '註冊失敗：', 'Sign up failed: ') + e.message, 'err');
      }).then(function () { busy(false); });
    });
  }

  /* 站点切换语言时，已渲染的动态文案跟着刷新 */
  document.addEventListener('telson:lang', function (ev) {
    var next = ev && ev.detail && ev.detail.lang;
    lang = next === 'en' ? 'en' : (next === 'zh-TW' ? 'zh-TW' : 'zh');
    say('');
    if (lastView.kind === 'saves') renderSaves(lastView.user, lastView.saves);
    else renderGuest(lastView.noteKey);
  });

  /* 启动：先探测后端，再拉账号状态 */
  MCCloud.probe().then(function (j) {
    if (!j) {
      /* 后端还没上线：不当作错误，明确告诉玩家现在就是本机存档 */
      renderGuest('opening');
      say(L('云端存档开通中', '雲端存檔開通中', 'Cloud saves coming soon'), '');
      var card = $('#authCard');
      if (card) card.classList.add('is-offline');
      return;
    }
    refresh();
  });
})();
