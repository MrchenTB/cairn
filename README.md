<p align="center">
  <img src="logo/logo.png" alt="Lenva" width="260">
</p>

<h1 align="center">Lenva — 輕量化個人專案管理系統</h1>

<p align="center">
  Lenva — Lightweight Personal Project Management System<br>
  <i>Less managing. More doing.</i>
</p>

> Lenva, formerly known as Cairn. 2026-11 起對外名稱改為 Lenva（[D43](docs/decisions.md)）；GitHub repository、正式站網址、Vercel 與 Supabase 專案仍沿用 cairn 名稱，資料、備份與本機儲存的內部識別也維持不變。

Lenva is a lightweight, intuitive personal project manager designed to help you plan clearly and work with less friction.

給個人使用的輕量專案管理 Web App：同一份任務資料，提供 **List、Board（Kanban）、Gantt** 三種視圖，
加上 Overview、My Tasks、跨專案 Timeline 與全域搜尋。介面受 Linear 啟發（原創設計），
資料透過 **Supabase（Auth + Postgres + RLS）** 在不同電腦間同步，前端可免費部署在 **Vercel**。

> 狀態：版本 1.0.0，**已正式部署**：<https://cairn-omega-blue.vercel.app>（Vercel ＋ Supabase Production，2026-11-07）。真實 Staging 驗收已通過；已知問題與尚未驗證的項目見 [`docs/production-readiness.md`](docs/production-readiness.md) 第 8 節。
> 已完成／待你操作／尚未完成的清單、驗收結果與已知限制見 [`docs/progress.md`](docs/progress.md)。

## 系統分析與設計課程作業

**個人專題**　組長：陳兆璿　專題：Lenva — 輕量化個人專案管理系統

| 作業 | 內容                                                   | 位置                                                    |
| ---- | ------------------------------------------------------ | ------------------------------------------------------- |
| HW1  | 組長姓名、專題題目與專題內容                           | [作業一｜專題介紹](#作業一專題介紹)                     |
| HW2  | 個別任務分配、WBS、甘特圖、PERT/CPM 圖                 | [作業二｜專案管理與時程規劃](#作業二專案管理與時程規劃) |
| HW3  | 功能性與非功能性需求、使用案例圖、三個詳細使用案例     | [hw3.md](hw3.md)                                        |
| HW4  | UML 類別圖、三個使用案例的循序圖與活動圖、需求追溯矩陣 | [hw4.md](hw4.md)                                        |

所有作業內容都可以直接在 GitHub 上閱讀，不需要登入 Lenva。圖表原始檔與截圖放在 [`docs/coursework/`](docs/coursework/)。

## 目錄

- [作業一｜專題介紹](#作業一專題介紹)
  - [1.1 組員資訊](#11-組員資訊) · [1.2 專題名稱](#12-專題名稱) · [1.3 開發背景與動機](#13-開發背景與動機) · [1.4 問題定義](#14-問題定義) · [1.5 專題目標](#15-專題目標)
  - [1.6 目標使用者](#16-目標使用者) · [1.7 核心功能](#17-核心功能) · [1.8 系統特色](#18-系統特色) · [1.9 技術架構簡介](#19-技術架構簡介) · [1.10 系統展示](#110-系統展示)
- [作業二｜專案管理與時程規劃](#作業二專案管理與時程規劃)
  - [2.1 時程資料來源](#21-時程資料來源與標示方式) · [2.2 WBS](#22-工作分解結構wbs) · [2.3 個別組員任務](#23-個別組員任務) · [2.4 甘特圖](#24-專題甘特圖d01)
  - [2.5 PERT/CPM 活動表](#25-pertcpm-活動資料表) · [2.6 CPM 計算](#26-cpm-計算) · [2.7 PERT/CPM 圖](#27-pertcpm-圖d02) · [2.8 分析結果](#28-關鍵路徑分析) · [2.9 PERT 三點估計](#29-pert-三點估計規劃假設) · [2.10 實際與理論排程的差異](#210-實際時程與理論排程的差異)
- [課程作業圖表索引](#課程作業圖表索引)
- 開發與部署：[快速開始](#快速開始本機) · [Supabase 設定](#supabase-設定雲端資料庫與登入) · [常用指令](#常用指令) · [文件](#文件)

---

## 作業一｜專題介紹

> 本專題以已經開發完成並正式上線的 Lenva 為對象，採用 **逆向系統分析（Reverse Engineering）**：
> 從實際程式碼、資料庫 migration、設計決策紀錄、Git commit 與 Pull Request 整理出分析與設計文件。
> Lenva 原名 Cairn，2026-11-29 更名；文件統一使用 Lenva，引用歷史紀錄時保留原名。

### 1.1 組員資訊

本專題為 **個人專題**，組員人數 1 人（包含組長）。

| 角色 | 姓名   |
| ---- | ------ |
| 組長 | 陳兆璿 |

**開發方式：AI-assisted Software Development。** 陳兆璿負責產品構想、需求定義、設計決策、開發管理、AI 協作與成果驗收；程式撰寫、測試與文件製作透過 AI 程式助理（Claude Code）輔助完成，commit 紀錄中可以看到 AI 的共同作者標示。AI 是開發輔助工具，不列為專題組員。

### 1.2 專題名稱

**Lenva — 輕量化個人專案管理系統**（Lenva — Lightweight Personal Project Management System）

### 1.3 開發背景與動機

學生做專題、個人接案或開發自己的作品時，常常同時有好幾個專案在進行。市面上的專案管理工具大致分成兩類：一類是 Jira、Asana 這種為團隊設計的工具，功能完整，但對一個人來說有太多權限、流程與欄位要設定；另一類是待辦清單 App，用起來輕鬆，卻缺少階段、相依關係與甘特圖這些「規劃時程」需要的功能。

我希望有一個介於兩者之間的工具：打開就能用，只要輸入任務名稱就能開始記錄；需要規劃時，又能看到任務之間的先後關係與整體時程。因此以 Linear 的介面品質與 Asana 的實用功能為參考，自行設計資訊架構、設計系統與互動方式，開發出 Lenva。

### 1.4 問題定義

| 問題         | 說明                                                         |
| ------------ | ------------------------------------------------------------ |
| 工具太重     | 團隊型工具的權限、工作流程與大量欄位，對個人使用者是額外負擔 |
| 工具太輕     | 一般待辦清單沒有階段、子任務、相依關係與甘特圖，無法規劃時程 |
| 視角分散     | 清單、看板、時程常放在不同工具，資料要重複輸入，容易不一致   |
| 擔心資料遺失 | 雲端工具在網路不穩時常「看起來存好了」，實際上沒有存到       |

### 1.5 專題目標

1. **一份資料、多種視圖**：同一份任務資料同時提供 List、Board、Gantt，修改一處，其他視圖立即一致。
2. **低門檻**：建立任務只需要名稱；階段、日期、子任務都是選用的。
3. **能規劃時程**：支援任務相依（Finish-to-Start）、衝突提示，以及先預覽再套用的自動排程。
4. **不遺失資料**：每次修改都存到雲端資料庫，失敗時明確提示並可重試，也能匯出備份。
5. **可在不同電腦使用**：登入同一帳號即可在另一台電腦看到相同資料。

### 1.6 目標使用者

| 使用者             | 使用情境                             |
| ------------------ | ------------------------------------ |
| 大學生             | 管理課程專題、作業與報告的時程       |
| 個人工作者、接案者 | 同時追蹤數個客戶專案與交付日期       |
| 個人專案開發者     | 規劃自己的軟體或作品開發階段與里程碑 |

Lenva 是 **單一使用者（Single-user）、桌面優先（Desktop-first）** 的系統：每個帳號只看得到自己的資料，不提供多人協作、角色權限或即時共同編輯。

### 1.7 核心功能

| 類別 | 功能                       | 說明                                                                                            |
| ---- | -------------------------- | ----------------------------------------------------------------------------------------------- |
| 總覽 | **Overview Dashboard**     | 進行中專案數、未完成任務、7 天內到期、逾期四項指標；各專案進度；近期任務與里程碑；未來 6 週時程 |
|      | **My Tasks**               | 跨專案的個人待辦，分為 Today、Upcoming（7 天內）、Overdue、All 四個分頁                         |
|      | **Cross-project Timeline** | 所有專案的時間範圍與里程碑放在同一條時間軸上                                                    |
| 專案 | **Projects**               | 建立、編輯、完成、封存、刪除與排序專案；可設定顏色、狀態與起訖日期                              |
|      | **Project Phases**         | 選擇性的專案階段，用來分組任務與里程碑，可設定顏色                                              |
|      | **Milestones**             | 單日的里程碑標記，不計入進度                                                                    |
| 任務 | **Task Management**        | 只需名稱即可建立；可設定狀態、優先度、起訖日期、描述                                            |
|      | **Subtasks**               | 一層子任務，自動跟隨父任務的階段                                                                |
|      | **Task Detail**            | Task Modal 編輯任務，每個欄位自動儲存，並管理子任務與相依關係                                   |
|      | **Task Dependencies**      | 同一專案內任務的 Finish-to-Start 相依，阻擋循環相依                                             |
| 視圖 | **List View**              | 依階段分組的清單，子任務可在父任務下展開；可拖曳排序、以 ↑／↓ 鍵移動                            |
|      | **Board View**             | To Do／In Progress／Done 看板，只顯示頂層任務（子任務以數量標示），拖曳卡片即可改變狀態         |
|      | **Gantt Chart**            | Day／Week／Month 刻度；拖曳調整日期、畫出相依線、Manual／Auto 排程                              |
| 其他 | **Global Search**          | ⌘／Ctrl + K 搜尋專案、任務與里程碑                                                              |
|      | **Settings**               | 帳號、外觀（主題、時區、每週起始日）、同步狀態、JSON／CSV 匯出與 JSON 備份還原                  |

### 1.8 系統特色

- **One Data Model, Multiple Views**：List、Board、Gantt 讀寫同一份前端資料狀態（zustand store），在 Board 把卡片拖到 Done，切回 List 立即看到相同狀態，不需要重新整理。
- **排程規則一致**：所有視圖修改日期都經過同一個排程入口（Planner）。Manual 模式只提示衝突；Auto 模式先列出受影響任務的「舊日期 → 新日期」，確認後才以單一交易寫入。
- **樂觀更新與誠實回饋**：畫面先更新，再寫入資料庫；寫入失敗時只回復那一筆變更，並出現含 Retry 的提示，不會假裝已儲存。
- **資料安全**：使用 Supabase Auth 登入，6 張資料表全部啟用 Row Level Security，每個帳號只能讀寫自己的資料。
- **鍵盤與可及性**：常用快捷鍵（C 新增任務、⌘／Ctrl + K 搜尋、G 再按 O／M／P／T 切換頁面）、可見的焦點外框、狀態不只用顏色表示。

### 1.9 技術架構簡介

Lenva 是 **前端單頁應用（SPA）＋ Supabase 託管後端** 的架構，沒有自行架設的應用程式伺服器。

| 層級       | 技術                                           | 職責                                                                       |
| ---------- | ---------------------------------------------- | -------------------------------------------------------------------------- |
| 介面層     | React 19、TypeScript、Tailwind CSS 4、Radix UI | 各頁面與視圖（`src/features/`）、共用元件與 design tokens                  |
| 狀態層     | zustand ＋ immer                               | 全域資料狀態、樂觀更新、FIFO 寫入佇列、失敗回滾與 Retry                    |
| 領域層     | 純 TypeScript 函式                             | 日期、排程、相依驗證、進度計算等業務規則（`src/domain/`）                  |
| 資料存取層 | Repository 介面                                | `SupabaseRepository`（雲端）與 `LocalRepository`（未設定雲端時的本機模式） |
| 後端服務   | Supabase（Auth、PostgreSQL、RLS、RPC）         | 身分驗證、資料儲存、資料列層級權限、原子性排程寫入                         |
| 部署       | Vercel                                         | 託管靜態網站、安全標頭（CSP）；合併到 master 後自動部署                    |

測試方面使用 Vitest（單元、元件、資料庫與 RLS 測試）與 Playwright（端對端測試）。

### 1.10 系統展示

- 正式網站：<https://cairn-omega-blue.vercel.app>（需要登入；只開放擁有者本人的帳號，新使用者註冊已關閉，沒有公開的 Demo 帳號。課程作業內容不需要登入即可閱讀）
- 程式碼：本 repository（網址沿用舊名 cairn）

以下截圖是在本機模式（不連雲端）以 **示範資料** 拍攝：專案內容就是作業二的 WBS，因此畫面左下角顯示「Local only — not synced」。

| Overview                                                    | Gantt（Week 刻度）                                    |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| ![Overview](docs/coursework/assets/screenshot-overview.png) | ![Gantt](docs/coursework/assets/screenshot-gantt.png) |
| **List**                                                    | **Board**                                             |
| ![List](docs/coursework/assets/screenshot-list.png)         | ![Board](docs/coursework/assets/screenshot-board.png) |

---

## 作業二｜專案管理與時程規劃

### 2.1 時程資料來源與標示方式

Lenva 的開發期間為 2026-11-01 至 2026-11-30，共有 80 個 commit、20 個 Pull Request（其中 18 個已合併，編號 #1–#25 中其餘號碼為 Issue）。以下時程是 **依開發紀錄重建的專案時程**，不是事前寫好的計畫。每個工作項目的日期依據分為三種：

| 標示     | 意義                                                         |
| -------- | ------------------------------------------------------------ |
| **紀錄** | 日期有 commit 或 PR 合併時間佐證                             |
| **推估** | 成果有 commit 佐證，但起訖日沒有直接紀錄，依前後 commit 推估 |
| **估計** | 沒有任何紀錄，為課程規劃合理估計                             |

> 為了讓甘特圖與 PERT/CPM 使用相同的活動，每個工作項目以「天」為單位，工期 = 實際經過的日曆天數。第 0 天 = 2026-11-01 開始。

### 2.2 工作分解結構（WBS）

所有工作項目的負責人皆為陳兆璿（個人專題）。

```text
Lenva 個人專案管理系統
├── 1 規劃與設計
│   ├── 1.1 需求分析與產品規劃 ............ A
│   ├── 1.2 系統架構與技術選型 ............ B
│   ├── 1.3 UI/UX 研究與 Design System .... C
│   ├── 1.4 資料庫與資料層設計 ............ D
│   └── 1.5 部署平台調查與部署文件 ........ E
├── 2 系統開發
│   ├── 2.1 核心專案與任務功能 ............ F
│   ├── 2.2 Gantt 與排程功能 .............. G
│   └── 2.3 整合測試與介面迭代 ............ H
├── 3 上線與驗收
│   └── 3.1 雲端驗收與正式部署 ............ I
├── 4 維護與改善
│   ├── 4.1 可靠性修正 F1–F5 .............. J
│   ├── 4.2 UI/UX 改善第一、二階段 ........ K
│   ├── 4.3 E2E 測試穩定性修正 ............ L
│   └── 4.4 UI/UX 改善第三階段 ............ M
└── 5 品牌與成果
    ├── 5.1 品牌更新為 Lenva .............. N
    └── 5.2 系統分析與設計文件 ............ O
```

| WBS | 活動 | 工作內容                                                              | 主要產出                                      | 佐證                        |
| --- | ---- | --------------------------------------------------------------------- | --------------------------------------------- | --------------------------- |
| 1.1 | A    | 訂定並確認 PRD、界定 V1 範圍與驗收標準                                | PRD、驗收清單                                 | 估計（PRD 早於 repository） |
| 1.2 | B    | 技術選型、分層架構、資料與 Repository 合約                            | `architecture.md`、`contracts.ts`、`types.ts` | f68615b                     |
| 1.3 | C    | 參考 Linear 介面研究，定義色彩、字體與元件規範                        | `design-research.md`、`tokens.css`            | 532b5c4                     |
| 1.4 | D    | 6 張資料表、RLS、trigger、RPC；Repository 與 store                    | `init.sql` migration、`store.ts`              | 532b5c4                     |
| 1.5 | E    | 比較部署平台與 Supabase 免費方案限制，撰寫部署步驟                    | `platform-notes.md`、`deployment.md`          | 532b5c4、eb99138            |
| 2.1 | F    | Projects、Task Modal、List、Board、Overview、My Tasks、搜尋、Settings | 各功能頁面                                    | 9709fd5                     |
| 2.2 | G    | Gantt 圖表與拖曳、相依線、Manual／Auto 排程、Timeline                 | `gantt/`、`scheduling.ts`                     | 9709fd5                     |
| 2.3 | H    | 1.0.0 全面 QA、Gantt 與 UI/UX 迭代、Task Modal 自動儲存               | 1.0.0、UX 稽核報告                            | 9709fd5～a82a516            |
| 3.1 | I    | 真實 Supabase Staging 驗收、搬到 Vercel、正式上線                     | 正式網站、PR #1                               | b1dbb54～9c9fe72            |
| 4.1 | J    | 修正寫入失敗回報、斷線登入判斷、備份一致性等 5 項問題                 | PR #4–#9                                      | 11-09                       |
| 4.2 | K    | List 分隔線、階段預設顏色、My Tasks Today、Gantt 階段分組             | PR #10–#15                                    | 11-09                       |
| 4.3 | L    | 修正電腦忙碌時才會失敗的 E2E 測試                                     | PR #17                                        | 11-10                       |
| 4.4 | M    | Gantt 任務清單可隱藏、List 鍵盤導覽、Gantt 分隔線                     | PR #19、#21、#24                              | 11-10～11-11                |
| 5.1 | N    | 產品更名為 Lenva、新 Logo，保留內部識別                               | PR #25（D43）                                 | 11-29                       |
| 5.2 | O    | 逆向整理需求、使用案例與 UML 設計文件                                 | 本作業 README、hw3、hw4                       | 11-30                       |

### 2.3 個別組員任務

本專題為個人專題，所有工作項目的負責人皆為 **陳兆璿**。開發採 AI-assisted Software Development：陳兆璿負責構想、需求、設計決策、開發管理與驗收，AI 程式助理（Claude Code）輔助程式撰寫、測試與文件製作（見 [1.1](#11-組員資訊)）。

| 組員   | 負責項目                                        | 工作內容                                                                       | 主要產出                                     |
| ------ | ----------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------- |
| 陳兆璿 | 需求分析與產品規劃（A）                         | 訂定並確認 PRD、界定 V1 範圍與 16 項驗收標準、追蹤進度                         | PRD、驗收清單、時程表                        |
| 陳兆璿 | 系統架構規劃（B）                               | 技術選型、前端分層架構、資料與 Repository 合約                                 | `architecture.md`、`contracts.ts`            |
| 陳兆璿 | UI/UX 設計（C）                                 | 參考 Linear 做介面研究，定義色彩、字體、元件與互動規範                         | `design-research.md`、design tokens          |
| 陳兆璿 | 資料庫設計、後端與雲端服務整合（D）             | 6 張資料表、RLS、trigger、RPC；Supabase Auth 與 Repository 實作                | migration、`supabaseRepository.ts`           |
| 陳兆璿 | 部署規劃（E）                                   | 比較部署平台與 Supabase 免費方案限制，撰寫部署步驟                             | `platform-notes.md`、`deployment.md`         |
| 陳兆璿 | 專案與任務管理功能開發（F）                     | Projects、Task Modal、子任務、階段、里程碑、Overview、My Tasks、搜尋、Settings | 各功能頁面                                   |
| 陳兆璿 | List、Board、Gantt 視圖開發（F、G）             | 三種視圖、拖曳、Gantt 相依線、Manual／Auto 排程、跨專案 Timeline               | `list/`、`board/`、`gantt/`、`scheduling.ts` |
| 陳兆璿 | 系統測試與錯誤修正（H、J、L）                   | 1.0.0 全面 QA、可靠性修正 F1–F5、E2E 測試穩定性                                | 測試程式、PR #4–#9、#17                      |
| 陳兆璿 | UI/UX 優化（H、K、M）                           | Gantt 與 List 迭代、Task Modal 自動儲存、UX-01～UX-09 改善                     | PR #10–#15、#19、#21、#24                    |
| 陳兆璿 | 系統部署與驗收（I）                             | Staging 真實雲端驗收、環境隔離、Vercel 正式上線、Preview 驗收流程              | 正式網站、PR #1                              |
| 陳兆璿 | 品牌識別設計（N）                               | 產品更名為 Lenva、新 Logo 與標語                                               | PR #25、`logo/`                              |
| 陳兆璿 | 系統分析與設計、UML 圖表製作、專題文件撰寫（O） | 逆向整理需求、使用案例、WBS、甘特圖、PERT/CPM 與 UML 圖                        | 本 README、hw3.md、hw4.md、D01～D10          |
| 陳兆璿 | 簡報製作與成果展示                              | 期末簡報與系統展示                                                             | 簡報（依課程安排，尚未進行，未列入下方時程） |

### 2.4 專題甘特圖（D01）

![D01 專題甘特圖](docs/coursework/diagrams/gantt.svg)

圖例：紅色系 = CPM 關鍵活動；藍紫色 = 非關鍵活動；**虛線淺色框** = 日期為「推估」或「估計」；菱形 = 里程碑（標在當天結束處）。

| 里程碑          | 日期  | 依據                                                    |
| --------------- | ----- | ------------------------------------------------------- |
| v1.0.0 功能完成 | 11-06 | 9709fd5「finish Cairn 1.0.0 features and full QA pass」 |
| 正式上線        | 11-07 | PR #1 合併（18:44），Vercel ＋ Supabase Production      |
| Lenva 品牌上線  | 11-29 | PR #25 合併                                             |
| 作業文件完成    | 11-30 | 本作業                                                  |

甘特圖顯示的是 **實際（重建）日期**。11-08（星期日）與 11-12～11-28 沒有任何開發紀錄（系統已上線運作），所以圖上有明顯的空白；與理論最早排程的差異見 [2.10](#210-實際時程與理論排程的差異)。

### 2.5 PERT/CPM 活動資料表

活動編號、工期與前置活動與甘特圖完全相同（兩張圖都由 [`schedule.py`](docs/coursework/diagram-sources/schedule.py) 的同一份資料產生）。所有活動的負責人皆為陳兆璿，因此表中不另列負責人欄位。

| 活動 ID | 工作名稱                   | 工期（天） | 前置活動 |
| ------- | -------------------------- | ---------: | -------- |
| A       | 需求分析與產品規劃         |          1 | —        |
| B       | 系統架構與技術選型         |          1 | A        |
| C       | UI/UX 研究與 Design System |          1 | A        |
| D       | 資料庫與資料層設計         |          1 | B        |
| E       | 部署平台調查與部署文件     |          1 | B        |
| F       | 核心專案與任務功能         |          2 | C、D     |
| G       | Gantt 與排程功能           |          2 | C、D     |
| H       | 整合測試與介面迭代         |          1 | F、G     |
| I       | 雲端驗收與正式部署         |          1 | E、H     |
| J       | 可靠性修正 F1–F5           |          1 | I        |
| K       | UI/UX 改善第一、二階段     |          1 | I        |
| L       | E2E 測試穩定性修正         |          1 | J        |
| M       | UI/UX 改善第三階段         |          2 | K        |
| N       | 品牌更新為 Lenva           |          1 | L、M     |
| O       | 系統分析與設計文件         |          1 | N        |

依賴關係的理由：資料庫設計（D）要等架構合約（B）確定；功能開發（F、G）需要資料層（D）與設計規範（C）；正式部署（I）需要整合測試完成（H）與部署文件（E）；上線後的修正（J、K）都在正式版之上進行；品牌更新（N）在所有改善合併後才進行。

### 2.6 CPM 計算

**採用固定工期**：CPM 使用 2.5 的工期（依紀錄重建的實際經過天數），不使用 PERT 期望工期，避免兩種工期混用。PERT 三點估計另列於 2.9，只作為規劃假設參考。

公式（以天為單位的經過時間）：

- Forward Pass：ES = 所有前置活動 EF 的最大值（起始活動 ES = 0），EF = ES + Duration
- Backward Pass：LF = 所有後續活動 LS 的最小值（結束活動 LF = 專案總工期），LS = LF − Duration
- Total Float = LS − ES；Total Float = 0 者為關鍵活動

計算過程中需要取最大值或最小值的節點：

| 節點       | 計算                                                                                 |
| ---------- | ------------------------------------------------------------------------------------ |
| F、G 的 ES | max(EF<sub>C</sub> = 2, EF<sub>D</sub> = 3) = 3                                      |
| H 的 ES    | max(EF<sub>F</sub> = 5, EF<sub>G</sub> = 5) = 5                                      |
| I 的 ES    | max(EF<sub>E</sub> = 3, EF<sub>H</sub> = 6) = 6                                      |
| N 的 ES    | max(EF<sub>L</sub> = 9, EF<sub>M</sub> = 10) = 10 → 專案總工期 = EF<sub>O</sub> = 12 |
| I 的 LF    | min(LS<sub>J</sub> = 8, LS<sub>K</sub> = 7) = 7                                      |
| B 的 LF    | min(LS<sub>D</sub> = 2, LS<sub>E</sub> = 5) = 2                                      |
| A 的 LF    | min(LS<sub>B</sub> = 1, LS<sub>C</sub> = 2) = 1                                      |

完整結果（日曆日期 = 11/01 + ES 到 11/01 + EF − 1，避免差一天）：

| 活動 | 工期 |  ES |  EF |  LS |  LF | Total Float | 關鍵 | 理論日期（最早排程） | 實際日期（重建） | 日期依據 |
| ---- | ---: | --: | --: | --: | --: | ----------: | :--: | -------------------- | ---------------- | -------- |
| A    |    1 |   0 |   1 |   0 |   1 |           0 |  ●   | 11-01                | 11-01            | 估計     |
| B    |    1 |   1 |   2 |   1 |   2 |           0 |  ●   | 11-02                | 11-02            | 紀錄     |
| C    |    1 |   1 |   2 |   2 |   3 |           1 |      | 11-02                | 11-02            | 推估     |
| D    |    1 |   2 |   3 |   2 |   3 |           0 |  ●   | 11-03                | 11-03            | 紀錄     |
| E    |    1 |   2 |   3 |   5 |   6 |           3 |      | 11-03                | 11-03            | 紀錄     |
| F    |    2 |   3 |   5 |   3 |   5 |           0 |  ●   | 11-04～11-05         | 11-04～11-05     | 推估     |
| G    |    2 |   3 |   5 |   3 |   5 |           0 |  ●   | 11-04～11-05         | 11-04～11-05     | 推估     |
| H    |    1 |   5 |   6 |   5 |   6 |           0 |  ●   | 11-06                | 11-06            | 紀錄     |
| I    |    1 |   6 |   7 |   6 |   7 |           0 |  ●   | 11-07                | 11-07            | 紀錄     |
| J    |    1 |   7 |   8 |   8 |   9 |           1 |      | 11-08                | 11-09            | 紀錄     |
| K    |    1 |   7 |   8 |   7 |   8 |           0 |  ●   | 11-08                | 11-09            | 紀錄     |
| L    |    1 |   8 |   9 |   9 |  10 |           1 |      | 11-09                | 11-10            | 紀錄     |
| M    |    2 |   8 |  10 |   8 |  10 |           0 |  ●   | 11-09～11-10         | 11-10～11-11     | 紀錄     |
| N    |    1 |  10 |  11 |  10 |  11 |           0 |  ●   | 11-11                | 11-29            | 紀錄     |
| O    |    1 |  11 |  12 |  11 |  12 |           0 |  ●   | 11-12                | 11-30            | 紀錄     |

### 2.7 PERT/CPM 圖（D02）

以 Activity-on-Node（AON）繪製。每個節點上排為 ES／工期／EF，中間為活動編號與名稱，下排為 LS／TF／LF；紅框與紅色箭頭為關鍵路徑。

<p align="center"><img src="docs/coursework/diagrams/pert-cpm.svg" alt="D02 PERT/CPM 網路圖" width="640"></p>

> C、D 都同時是 F、G 的前置活動，這種「兩個前置對兩個後續」的結構在分層圖上必然有一處交叉，其餘連線沒有交叉。

### 2.8 關鍵路徑分析

**關鍵路徑**（兩條等長，在 F／G 處分岔後於 H 會合）：

- A → B → D → **F** → H → I → K → M → N → O
- A → B → D → **G** → H → I → K → M → N → O

**預計專案總工期：12 天**（理論最早排程，11/01～11/12）。

**具有浮時的活動：**

| 活動                         | Total Float | 說明                                                |
| ---------------------------- | ----------: | --------------------------------------------------- |
| C UI/UX 研究與 Design System |        1 天 | 只需在 D 完成時一起完成，可與 B 平行，也可延後 1 天 |
| E 部署平台調查與部署文件     |        3 天 | 只需在正式部署（I）前完成，彈性最大                 |
| J 可靠性修正 F1–F5           |        1 天 | 與 K→M 平行；J→L 共 2 天，比 K→M 的 3 天短 1 天     |
| L E2E 測試穩定性修正         |        1 天 | 同上                                                |

**關鍵路徑為什麼重要：** 關鍵活動的總浮時為 0，任何一個延誤一天，整個專案就延後一天；有浮時的活動則可以在浮時內調整，不影響完工日。以本專題為例，F 與 G 兩項功能開發同時在關鍵路徑上，代表要縮短工期，必須兩者同時加快，只加快其中一項沒有效果；E 有 3 天浮時，時間緊迫時可以先延後 E，把時間集中在關鍵活動。紀錄中 F 與 G 在同一段期間完成：開發時以 AI 輔助、依資料夾劃分模組實作，再由陳兆璿整合與驗收。實際開發也呼應這個結果：部署文件（E）在 11-03 就寫好，到 11-07 才真正用上。

> **說明：** 關鍵路徑與總工期是依活動依賴關係與工期計算出的 **理論結果**，假設平行的活動可以同時進行。本專題為個人開發，實際進度仍受可用時間與資源限制；AI 輔助可以降低部分工作的執行成本，但不代表所有平行活動一定能同時完成。

### 2.9 PERT 三點估計（規劃假設）

下表是 **為課程練習訂定的規劃假設**，不是實際量測值，也 **不用於** 2.6 的 CPM 計算。較高的悲觀時間給了技術風險較高的活動：資料庫與 RLS（D）、Gantt 互動與排程（G）、需要外部平台設定的部署（I）。

TE = (O + 4M + P) / 6，變異數 σ² = ((P − O) / 6)²

| 活動 |   O |   M |   P |   TE |    σ² |
| ---- | --: | --: | --: | ---: | ----: |
| A    | 0.5 |   1 |   2 | 1.08 | 0.063 |
| B    | 0.5 |   1 |   2 | 1.08 | 0.063 |
| C    | 0.5 |   1 |   2 | 1.08 | 0.063 |
| D    |   1 |   1 |   3 | 1.33 | 0.111 |
| E    | 0.5 |   1 | 1.5 | 1.00 | 0.028 |
| F    | 1.5 |   2 |   4 | 2.25 | 0.174 |
| G    | 1.5 |   2 |   5 | 2.42 | 0.340 |
| H    | 0.5 |   1 |   2 | 1.08 | 0.063 |
| I    |   1 |   1 |   3 | 1.33 | 0.111 |
| J    | 0.5 |   1 |   2 | 1.08 | 0.063 |
| K    | 0.5 |   1 | 1.5 | 1.00 | 0.028 |
| L    | 0.5 |   1 |   2 | 1.08 | 0.063 |
| M    | 1.5 |   2 |   3 | 2.08 | 0.063 |
| N    | 0.5 |   1 |   2 | 1.08 | 0.063 |
| O    | 0.5 |   1 |   2 | 1.08 | 0.063 |

以 TE 重新做 Forward Pass，最長路徑為 A → B → D → **G** → H → I → K → M → N → O：期望工期 13.58 天，路徑變異數 0.965，標準差約 0.98 天。這個估計沿用 PERT 的標準假設：只看這一條固定的關鍵路徑（不考慮其他路徑因工期變動而變成關鍵路徑）、各活動工期彼此獨立，並以常態分配近似路徑總工期。在常態分配假設下，12 天內完成的機率約 5%（Z ≈ −1.61），14 天內約 66%（Z ≈ 0.42）。也就是說，若事前以這組假設規劃，12 天的理論工期幾乎沒有緩衝，排 14～15 天會比較實際。

### 2.10 實際時程與理論排程的差異

| 項目 | 理論最早排程 | 實際（重建） | 差異原因                                                                     |
| ---- | ------------ | ------------ | ---------------------------------------------------------------------------- |
| A～I | 11-01～11-07 | 11-01～11-07 | 相同；功能開發（F、G）的起訖日為推估                                         |
| J、K | 11-08        | 11-09        | 11-08 為星期日，沒有開發紀錄（+1 天）                                        |
| L、M | 11-09～11-10 | 11-10～11-11 | 承接上一列的延後（+1 天）                                                    |
| N    | 11-11        | 11-29        | 11-12～11-28 沒有開發紀錄，系統已上線運作；品牌更新在 11-29 才進行（+18 天） |
| O    | 11-12        | 11-30        | 承接 N（+18 天）                                                             |

理論工期 12 天，實際日曆期間 30 天（11/01～11/30）。差距來自非工作日與上線後的暫停期，不是關鍵活動本身的工期變長；若扣除這 18 天，實際進度與 CPM 最早排程一致。

---

## 課程作業圖表索引

| 編號 | 圖表                                                                      | 所在文件         | 原始檔                                                                                 |
| ---- | ------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------- |
| D01  | [甘特圖](docs/coursework/diagrams/gantt.svg)                              | 本頁 2.4         | [gantt.mmd](docs/coursework/diagram-sources/gantt.mmd)（Mermaid）                      |
| D02  | [PERT/CPM 網路圖](docs/coursework/diagrams/pert-cpm.svg)                  | 本頁 2.7         | [pert-cpm.dot](docs/coursework/diagram-sources/pert-cpm.dot)（Graphviz）               |
| D03  | [使用案例圖](docs/coursework/diagrams/use-case.svg)                       | [hw3.md](hw3.md) | [use-case.puml](docs/coursework/diagram-sources/use-case.puml)                         |
| D04  | [類別圖（一）領域模型](docs/coursework/diagrams/class-diagram.svg)        | [hw4.md](hw4.md) | [class-diagram.puml](docs/coursework/diagram-sources/class-diagram.puml)               |
| D04b | [類別圖（二）設計元件](docs/coursework/diagrams/class-diagram-design.svg) | [hw4.md](hw4.md) | [class-diagram-design.puml](docs/coursework/diagram-sources/class-diagram-design.puml) |
| D05  | [UC-01 循序圖](docs/coursework/diagrams/uc01-sequence.svg)                | [hw4.md](hw4.md) | [uc01-sequence.puml](docs/coursework/diagram-sources/uc01-sequence.puml)               |
| D06  | [UC-01 活動圖](docs/coursework/diagrams/uc01-activity.svg)                | [hw4.md](hw4.md) | [uc01-activity.puml](docs/coursework/diagram-sources/uc01-activity.puml)               |
| D07  | [UC-02 循序圖](docs/coursework/diagrams/uc02-sequence.svg)                | [hw4.md](hw4.md) | [uc02-sequence.puml](docs/coursework/diagram-sources/uc02-sequence.puml)               |
| D08  | [UC-02 活動圖](docs/coursework/diagrams/uc02-activity.svg)                | [hw4.md](hw4.md) | [uc02-activity.puml](docs/coursework/diagram-sources/uc02-activity.puml)               |
| D09  | [UC-03 循序圖](docs/coursework/diagrams/uc03-sequence.svg)                | [hw4.md](hw4.md) | [uc03-sequence.puml](docs/coursework/diagram-sources/uc03-sequence.puml)               |
| D10  | [UC-03 活動圖](docs/coursework/diagrams/uc03-activity.svg)                | [hw4.md](hw4.md) | [uc03-activity.puml](docs/coursework/diagram-sources/uc03-activity.puml)               |

每張圖都有 SVG（`docs/coursework/diagrams/`）與 2 倍解析度 PNG（`docs/coursework/diagrams/png/`）。圖片在 GitHub 上會縮小顯示，點擊圖片可開啟原尺寸。重新產生圖表的方法見 [diagram-sources/README.md](docs/coursework/diagram-sources/README.md)。

---

## 快速開始（本機）

需求：Node.js 24（`package.json` engines 為 `24.x`，`.node-version` 指定 24）、npm。

```bash
npm install
```

```bash
npm run dev
```

開啟 http://localhost:5173 。

- **沒有設定 Supabase 時**，App 以「本機模式」執行：資料只存在這個瀏覽器（localStorage），不需登入，
  側邊欄會明確顯示 **Local only — not synced**。適合先試用；**不是**雲端同步。
- 要跨電腦同步，請完成下方「Supabase 設定」，把金鑰填進 `.env.local` 後重新啟動。

## Supabase 設定（雲端資料庫與登入）

詳細步驟見 [`supabase/README.md`](supabase/README.md)。最短流程：

1. 在 https://supabase.com 建立免費專案。
2. 打開專案的 **SQL Editor**，依檔名順序貼上並執行 `supabase/migrations/` 內的**每一個** SQL（目前 2 個），再執行 `supabase/verify.sql` 確認全部 `pass`。
3. 在 **Project Settings → API** 複製 Project URL 與 **publishable（或 anon）key**。
4. 複製 `.env.example` 為 `.env.local` 並填入：
   ```bash
   cp .env.example .env.local
   ```
5. `npm run dev`，登入（或註冊）自己的帳號。Supabase 預設要求 email 確認，內建寄信服務有限制，建議改在 Dashboard 直接新增使用者並勾選 Auto Confirm，細節見 [`docs/deployment.md`](docs/deployment.md)。
6. 建立好自己的帳號後，到 **Authentication → Providers / Settings** 關閉新使用者註冊（避免陌生人註冊）。

部署到 Vercel 與上線後的驗收清單見 [`docs/deployment.md`](docs/deployment.md)。

> ⚠️ 只有 publishable／anon key 可以放在前端。**永遠不要**把 service role key 放進 `.env.local` 或提交到 Git。

## 常用指令

| 指令                 | 說明                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`        | 開發伺服器                                                                                       |
| `npm run build`      | 型別檢查 + 產生正式版到 `dist/`                                                                  |
| `npm run typecheck`  | TypeScript 型別檢查                                                                              |
| `npm run lint`       | oxlint 程式碼檢查                                                                                |
| `npm test`           | 所有 Vitest 測試（domain 單元測試、元件測試、資料庫／RLS 測試）                                  |
| `npm run test:unit`  | 只跑單元與元件測試（不含資料庫）                                                                 |
| `npm run test:db`    | 只跑資料庫 migration、約束與 RLS 測試（PGlite，不需 Docker）                                     |
| `npm run test:e2e`   | Playwright 端對端測試（本機模式）                                                                |
| `npm run test:cloud` | Playwright 端對端測試（雲端模式，對本機模擬的 Supabase，不需帳號）                               |
| `npm run test:prod`  | 用正式版 build 與真實的 `vercel.json` 跑主要流程（CSP、深層網址、lazy chunks、不外洩測試程式碼） |
| `npm run preview`    | 在本機預覽已建置的 `dist/`（先執行 `npm run build`）                                             |

E2E 測試需要 Playwright 的 Chromium（第一次執行前：`npx playwright install chromium`）。目前自動化測試只在 Chromium 跑過；Safari 與 Firefox 請依 [`docs/deployment.md`](docs/deployment.md) 最後的清單手動檢查。各組測試的數字與日期見 [`docs/progress.md`](docs/progress.md) 第 3 節。

## 文件

- [`docs/production-readiness.md`](docs/production-readiness.md)：上線準備度：審查結果、風險、還缺什麼
- [`docs/cloud-test-plan.md`](docs/cloud-test-plan.md)：Staging 環境建立步驟與真實雲端驗收清單
- [`docs/deployment.md`](docs/deployment.md)：部署步驟（Supabase＋Vercel）與需要你親自完成的事項
- [`docs/architecture.md`](docs/architecture.md)：架構、資料模型、規則與重要取捨
- [`docs/decisions.md`](docs/decisions.md)：決策紀錄
- [`docs/design-research.md`](docs/design-research.md)：Linear 設計研究與 design tokens
- [`docs/gantt-evaluation.md`](docs/gantt-evaluation.md)：甘特圖套件評估
- [`docs/platform-notes.md`](docs/platform-notes.md)：Supabase／Cloudflare 免費方案與限制（早期的 Cloudflare 調查紀錄，網站現已改用 Vercel）
- [`docs/task-autosave-implementation.md`](docs/task-autosave-implementation.md)：Task Modal 自動儲存的互動規則、測試結果與限制
- [`CLAUDE.md`](CLAUDE.md)：開發工作流程（模型分工與委派方式）
- [`docs/progress.md`](docs/progress.md)：進度與驗收結果（已完成／待你操作／尚未完成）、測試結果、已知限制
- [`supabase/README.md`](supabase/README.md)：資料庫 migration、RLS 檢查與 Auth 設定的詳細步驟
- [`docs/coursework/`](docs/coursework/)：系統分析與設計課程作業的圖表、原始檔與截圖（作業本文見上方與 [hw3.md](hw3.md)、[hw4.md](hw4.md)）
