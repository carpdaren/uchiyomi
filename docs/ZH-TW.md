# 繁體中文（台灣）語系與分享用基本設定

這份文件說明本 fork 相對官方 [AngeloSha/uchiyomi](https://github.com/AngeloSha/uchiyomi) 多做了什麼、
怎麼把它跑起來，以及把網址公開分享給朋友之前要知道的限制與管理員設定。官方功能與部署方式都沒有改動，
只新增語系與文件。

- Fork：<https://github.com/carpdaren/uchiyomi>
- 上游：`upstream` → <https://github.com/AngeloSha/uchiyomi>（`main` 為官方 `v0.114.0`）
- 工作分支：`feat/zh-tw`

## 1. 這個分支改了什麼

| 檔案 | 變更 |
| --- | --- |
| `web/public/locales/zh-TW.json` | 新增繁體中文（台灣）語系檔，4954 條字串，以官方 `zh.json` 為底，經 OpenCC `s2twp` 轉為臺灣正體並校訂常用術語（擴充功能、追蹤、備份、工作階段、權限、回應、儲存庫、權杖、篩選、本機…） |
| `web/lib/i18n.ts` | `LOCALES` 加入 `zh-TW`（顯示名稱「繁體中文（台灣）」），原本 `zh` 標示為「简体中文」；`detectLocale()` 讓 `zh-TW` / `zh-Hant` / `zh-Hant-HK` 等瀏覽器自動選到 `zh-TW`，`zh-CN` / `zh-Hans` 仍選 `zh` |
| `web/test/zhTw.test.ts` | 新增 3 個測試：語言選單、瀏覽器語言偵測、語系檔確實是繁體且不含簡體字 |
| `web/test/*.test.ts`、`web/test/e2e/i18n.mjs` | 原本寫死「8 個語系」的清單與計數改為 9，並把 `zh-TW` 納入既有語系檢查 |
| `desktop/src/i18n.js` | 桌面殼層（系統匣、通知、首次啟動頁）同步加入 `zh-TW` 94 條字串；`pickLang()` 讓 `zh-TW`／`zh-Hant`／`zh-HK` 選到 `zh-TW`，`zh-CN`／`zh-Hans` 維持 `zh`（官方 `desktop/test/shell.i18n.test.mjs` 要求桌面與網頁語系一致） |
| `desktop/test/shell.i18n.test.mjs` | 對應更新 `pickLang('zh-TW')` 預期值並補上 `zh-Hant-HK`、`zh-CN` 案例 |
| `deploy/docker-compose.zh-TW.yml` | Compose override：只把 `uchiyomi` 服務改成用官方 `Dockerfile.aio` 從本 fork 建置，其餘沿用官方 `deploy/docker-compose.yml` |
| `docs/ZH-TW.md` | 本文件 |

核心功能（閱讀器、下載器、來源引擎、API、資料庫結構）完全沒有修改，上游更新可直接合併；桌面殼層只多了 zh-TW 語系字串。

## 2. 部署方式

### 2.1 官方映像（不含 zh-TW）

想用官方 `ghcr.io/angelosha/uchiyomi:latest` 就是官方原本的兩行，介面只有 English／简体中文等 8 種語言：

```bash
curl -O https://raw.githubusercontent.com/AngeloSha/uchiyomi/main/deploy/docker-compose.yml
docker compose up -d
```

### 2.2 本 fork 建置（含 zh-TW）

官方映像的網頁是建置時打包進 `/app/web` 的靜態檔，語系清單也在打包後的 JS 裡，沒有辦法只掛載一個
JSON 就多出語言，所以要用同一個官方 `Dockerfile.aio` 從本 fork 建置一次（沒有改任何一行 Dockerfile）：

```bash
git clone https://github.com/carpdaren/uchiyomi.git
cd uchiyomi
git checkout feat/zh-tw
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.zh-TW.yml up -d --build
```

- 服務、磁碟區（`uchiyomi_data`、`uchiyomi_config`、`uchiyomi_library-dl`…）、FlareSolverr、Suwayomi 引擎
  與環境變數都沿用官方 `deploy/docker-compose.yml`，官方那份不用改。
- 第一次開啟 `http://localhost:8080` 會在瀏覽器建立管理員帳號。
- 切換語言：**個人資料 → 設定 → 一般 → 語言 → 繁體中文（台灣）**；語言選擇跟著帳號到其他裝置。
- 更新：`git pull` 之後重跑同一行 `docker compose … up -d --build`。上游官方映像更新時，直接
  `git merge upstream/main` 即可（僅測試計數與 `LOCALES` 需同步調整）。

## 3. Web 閱讀器完整性

Web 版就是完整的閱讀器，不需要安裝桌面或手機客戶端：

- 前端 `web/` 是 Next.js 靜態輸出（`output: 'export'`），建置產出 `out/`，由同一個容器的 BFF 直接提供；
  路由包含 `/`、`/library`、`/series`、`/reader`、`/discover`、`/downloads`、`/search`、`/updates`、
  `/history`、`/moments`、`/collection(s)`、`/profile`、`/admin`、`/upload`、`/wrapped` 等。
- 內含 PWA：`public/manifest.webmanifest` 與 `public/sw.js`，可「加到主畫面／安裝應用」並離線閱讀；
  不安裝也能直接用瀏覽器看。
- 後端 `bff/` 是 Fastify API，內嵌 PostgreSQL（預設）與圖片快取，全部在 `Dockerfile.aio` 的單一容器內。
- 桌面版（Windows/macOS）與 iOS App 只是同一套 Web 的包裝，不是必要條件。

## 4. 公開分享網址前的限制與管理員設定

### 4.1 網址與 HTTPS

- `PUBLIC_ORIGIN` 要設成對外實際網址（例：`https://manga.example.com`），必須在網域根路徑、不能有子路徑；
  cookie、CORS、PWA 與 OIDC 回呼都靠它。放在反向代理後面時，代理指向容器 `uchiyomi` 的 `3000` 埠。
- PWA 安裝、離線閱讀、剪貼簿等瀏覽器功能需要安全內容（HTTPS 或 localhost）；純 HTTP 的區網 IP 可以閱讀，
  但「安裝應用」與離線功能不會完整。官方 [docs/INSTALL.md](INSTALL.md#behind-a-domain-https) 有 Caddy／
  Traefik／Nginx Proxy Manager 的 override 範例。
- 反向代理要讓應用看到訪客真實 IP：`TRUST_PROXY`（預設信任 loopback、linklocal、uniquelocal，即本機／Docker／
  區網的代理）。代理在公網位址或 Cloudflare 橘雲後方時要照 [docs/CONFIGURATION.md](CONFIGURATION.md) 設定，
  否則登入失敗次數限制與活動紀錄會把所有訪客算成同一個位址。

### 4.2 帳號與權限

- **第一個在瀏覽器建立的帳號就是管理員**；之後的帳號由管理員在 **管理 → 成員** 建立（可設為管理員／成員、
  停用、允許或禁止下載、重設密碼）。
- **開放註冊預設關閉**。要讓朋友自行註冊才在 **管理 → 設定 → 伺服器 → 開放註冊** 打開；旁邊的
  **當有人註冊時** 可先設好新成員可看的書庫、年齡分級與是否可下載（預設是全部書庫、無年齡限制、可下載，
  分享給朋友前建議先收窄，例如只給一般書庫並關閉下載）。
- **年齡分級**：可給書庫與帳號設分級；超過分級的作品對該帳號完全看不到（含搜尋、閱讀器、離線下載、OPDS）。
  管理員不受限。18+ 書庫預設隱藏，需要有人按「顯示 18+」才出現。
- **無密碼的家庭檔案** 只能在「家用網路」開啟（預設 192.168.x、10.x、172.16–31.x，可在
  **管理 → 設定 → 伺服器 → 家用網路** 調整）；從外部網路只能用以密碼或 SSO 登入的帳號。經 Cloudflare Tunnel
  進來的人不算在家。
- 登入嘗試有速率限制（同一帳號＋來源位址連續 5 次錯誤暫停 15 分鐘），可在 **管理 → 活動** 查看登入紀錄，
  在 **管理 → 工作階段** 撤銷裝置。
- 私人書庫（Private libraries）只有擁有者看得到，管理員也不行；但伺服器操作者仍能存取資料庫、檔案與備份。

### 4.3 其他分享時要注意的事

- **內容來源與著作權**：Uchiyomi 本身不內建任何漫畫來源，需由管理員在 **管理 → 來源** 自行啟用 MangaDex、
  貼上網站網址或安裝 Mihon/Tachiyomi 擴充功能。公開分享時請只分享自己有權使用的內容，並遵守來源網站條款與
  當地法律。
- **資源**：內嵌 PostgreSQL 與圖片快取；FlareSolverr 閒置約 850 MB、Suwayomi 引擎上限 2 GB，
  小主機可在 `.env` 設 `EXTENSION_ENGINE=0` 省下引擎。
- **備份**：夜間自動備份到 `${BACKUP_PATH:-uchiyomi_backups}`（保留 14 份，`BACKUP_KEEP` 可調）；
  更新前建議先備份。升級用 `docker compose pull` / `up -d --build`，不要 `docker compose down -v`（會刪資料）。
- **機密**：`JWT_SECRET`、VAPID 金鑰、OIDC 用戶端密鑰、`DB_PASSWORD` 等都放在 `.env` 或自動產生於
  `uchiyomi_config` 磁碟區，**不要提交到 Git**；本分支沒有新增任何密碼或機密資料。
- **公開網址的額外防護**（Cloudflare、WAF、只允許特定 IP 等）屬於你的主機與網路設定，不在本 fork 範圍。

## 5. 測試與已知未完成事項

已在本機（Windows、Node v26.15.0）執行：

- `web`：`npm ci`、`npm run build` 成功（Next.js 靜態輸出 19 個路由，`out/locales/zh-TW.json` 已產生）。
- `bff`：`npm ci`、`npm run build`（`tsc`）成功。
- `web`：`npm test` 共 2013 項，1968 通過、45 失敗；這 45 項與未修改的官方 `main`（2010 項、1965 通過、
  45 失敗）完全相同，都是 Windows 路徑分隔字元／CRLF 造成的既有測試失敗（測試以 `/` 比對檔案路徑），
  與本次變更無關；新增的 `test/zhTw.test.ts` 3 項全數通過，語系覆蓋率測試也確認 9 個語系檔都含全部字串。

未完成／需要在有 Docker 的機器上補做：

- 本機沒有 Docker，因此 **沒有實際建置 `Dockerfile.aio` 映像，也沒有用 compose 啟動容器做端對端驗證**；
  建議在部署主機執行第 2.2 節指令後，開 `/` 切到「繁體中文（台灣）」確認介面。
- `web/test/e2e/i18n.mjs` 等 Puppeteer 端對端測試需要執行中的伺服器，這次未執行（僅已把 `zh-TW` 加入清單）。
- 翻譯是機器輔助＋術語校訂，未經母語人士逐條校對；`zh-TW` 有 409 條與簡體 `zh` 相同（多為數字、專有名詞或
  兩地用字相同者），其餘已轉為繁體。發現不順的地方直接改 `web/public/locales/zh-TW.json` 即可，
  缺漏的鍵會回退成英文，不會空白。
- 未研究或申請 VPS、未部署雲端主機、未改動閱讀器功能。
