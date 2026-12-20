# game.telson.dev

telson 的网页小游戏小站。纯静态，手写 HTML / CSS / JS，无框架、无构建、无第三方依赖。

线上地址：https://game.telson.dev/（GitHub Pages，`CNAME` 写 `game.telson.dev`）

## 目录

```
telson-games/
├── index.html              游戏中心首页：游戏列表（海图深色主题）
├── 404.html
├── robots.txt / sitemap.xml / CNAME
├── assets/
│   ├── css/base.css        基础设计系统（沿用 telson.dev 旧深色版，提供完整组件类）
│   ├── css/site.css        海图深色主题覆盖 + 首页游戏卡片等专属样式
│   ├── js/main.js          导航/滚动进度/reveal/语言切换（中·繁·EN）
│   └── img/                图标、封面图
└── my-city/                《我的城市》网页版
    ├── index.html          介绍 + 账号登录 / 云端存档
    ├── my-city.css         介绍页深色细节
    ├── account.js / cloud.js / api-config.js
    ├── assets/cityhall.png
    └── play/               游戏本体（index.html + js/ + css/）
```

## 如何新增一款游戏

1. 在仓库根目录新建 `<slug>/`（例如 `star-trader/`），放 `index.html`（介绍页）与 `play/` 或直接游戏本体；
   介绍页里引 `../assets/css/base.css` + `../assets/css/site.css`，导航和页脚照 `my-city/index.html` 改。
2. 在根 `index.html` 的 `.games-list` 里加一张 `article.game-card`（封面、编号、简介、标签、入口链接）。
3. 在 `sitemap.xml` 补一条 `<url>`，`robots.txt` 无需改动。

## 本地预览

```powershell
python -m http.server 8090 --bind 127.0.0.1
# 打开 http://127.0.0.1:8090/ 与 http://127.0.0.1:8090/my-city/play/
```

## 云端存档后端

`my-city/api-config.js` 指向 `https://winbow-net.com/mycity/api`（跨域 Bearer token）。需要后端 CORS
白名单包含 `https://game.telson.dev`，否则只能本机存档，登录/云同步会被浏览器拦截。

## 部署

- GitHub 仓库：`telson-dev/games`（main 分支），Settings → Pages → Source = Deploy from a branch → `main / (root)`
- Custom domain 填 `game.telson.dev`，开启 Enforce HTTPS
- DNS：`game` 记录 CNAME 到 `telson-dev.github.io`
