# Lenva Overview 儀表板改版｜開發報告

> 日期：2026-12-22 ｜ 分支：`feat/overview-dashboard-redesign`（基準 `master@beb7d3e`）｜ 決策紀錄：[D44](decisions.md)
> 截圖使用合成資料，日期固定在 2026-12-22。

**Overview 現在先回答「整體狀況如何」，再回答「哪裡需要處理」，最後讓你直接處理。** 沒有改動資料庫、同步、排程規則或其他頁面，也沒有新增套件。

![新版淺色主題](overview-dashboard-assets/after-light.png)

## 1　資訊架構與版面

| 層級    | 區塊                              | 回答的問題                       | 可以做的事                               |
| ------- | --------------------------------- | -------------------------------- | ---------------------------------------- |
| Summary | 四個數字                          | 目前有多少專案、多少事、多少急事 | 點數字前往對應清單                       |
| Insight | Project progress                  | 哪個專案進度落後、哪個有逾期     | 開啟專案                                 |
| Insight | Task status                       | 所有任務目前處於什麼狀態         | 前往含已完成任務的完整清單               |
| Insight | Upcoming deadlines                | 今天起八天，哪一天最集中         | 選日期，右側清單跟著改變                 |
| Insight | Project timeline                  | 六週內專案如何重疊、何時到期     | 開啟專案 Gantt 或 Timeline               |
| Action  | Needs attention（依選取改變標題） | 現在該處理哪幾件                 | 開任務、改狀態、Undo、為選定日期新增任務 |
| Action  | Upcoming milestones               | 接下來 30 天有哪些節點           | 開啟專案 Gantt                           |

- 四個數字沒有外框，用大字級與細分隔線呈現。圖表才有面板，所以視覺重心落在洞察層。
- 到期圖與任務清單合成一個面板，因為左邊的選擇會控制右邊的內容。
- 內容寬度達 864px 時為兩欄，較窄時依閱讀順序改為單欄。

## 2　新舊比較

| 舊版                                                | 新版（1280px）                                    |
| --------------------------------------------------- | ------------------------------------------------- |
| ![舊版](overview-dashboard-assets/before-light.png) | ![新版](overview-dashboard-assets/after-1280.png) |

| 項目     | 舊版（正式站）                 | Astra 原型         | 新版                                          |
| -------- | ------------------------------ | ------------------ | --------------------------------------------- |
| 定位     | 清單摘要                       | 以任務清單為中心   | 以圖表為中心，清單承接圖表的選擇              |
| 數字     | 四張外框卡片                   | 一行小字           | 28px 大字，附統計範圍說明                     |
| 狀態分布 | 無                             | 無                 | 環形圖與圖例                                  |
| 到期分布 | 無                             | 32px 高的小長條    | 132px 高，有刻度、件數、專案圖例與 tooltip    |
| 任務清單 | 逾期、今天、未來 7 天混列 8 筆 | 同左，可篩選與換頁 | 預設只列逾期與今天，每頁 6 筆，選日期看其他天 |
| 時間軸   | 細線條                         | 加上專案色         | 分辨設定日期與推算日期，附日期欄與圖例        |

## 3　資料視覺化與配色決策

- **品牌色只用在進度條、選取狀態與 Today 線。** 所有專案用同一種進度條顏色，長度才容易比較；專案身分由色點表示。
- **狀態色與 List、Board、Task Modal 相同。** To Do、In Progress、Done 在紅綠色盲模擬下偏接近，所以環形圖有間隙，圖例有既有的狀態圖示、件數與比例。
- **同一專案在到期圖、時間軸與清單中顏色一致。** 專案同色時，靠圖例文字、tooltip，以及指到圖例時淡化其他專案來分辨（[同色專案截圖](overview-dashboard-assets/same-colour-projects.png)）。
- **紅色只給逾期。** 今天到期的文字沿用既有的警示色，其他近期任務保持中性。
- **深色主題使用既有的深色 token**，不是把淺色直接反轉。

## 4　資料來源與統計口徑

| 區塊                | 來源                             | 範圍                                                               |
| ------------------- | -------------------------------- | ------------------------------------------------------------------ |
| Active projects     | `overviewMetrics`                | 狀態為 Active 的專案                                               |
| Open tasks          | `overviewMetrics`                | 未封存專案中未完成的任務，含父任務與子任務                         |
| Due soon            | `overviewMetrics`                | 今天與接下來七天到期，共八個日期                                   |
| Overdue             | `overviewMetrics`                | 今天以前到期且未完成                                               |
| Project progress    | `progressByProject`              | 已完成葉節點 ÷ 全部葉節點，**不含父任務**；沒有任務時顯示 No tasks |
| 進度列的 open 件數  | `taskCountsByProject`            | 該專案未完成任務，**含父任務**，與 Projects 頁相同                 |
| Task status         | `myTasks().all`                  | 未封存專案的全部任務，**含父任務與子任務**，也含已完成專案         |
| Upcoming deadlines  | `myTasks().today` 與 `.upcoming` | 只在到期日計一次；跨日任務不重複計算。八根長條加總等於 Due soon    |
| Needs attention     | `myTasks().overdue` 與 `.today`  | 與側欄 My Tasks 徽章相同                                           |
| Project timeline    | `miniTimeline`、`projectTimings` | 本週起 42 天；沒有設定日期的一端由任務與里程碑推算，並標示出來     |
| Upcoming milestones | `upcomingMilestones`             | 今天至 30 天後，未封存專案                                         |

Project progress 與 Task status 的分母不同，不能互相換算。兩個標題旁分別寫明 _Parent tasks not counted_ 與 _Parent tasks included_。

## 5　沿用與重新設計

- **沿用 Astra**：逐日到期的資料聚合、分頁與最後一頁的修正、日期篩選的鍵盤操作、零件數日期可直接新增任務、「另有幾件今天進行中」的提示、時間軸使用專案色，以及對應測試的構想。
- **重新設計**：整體版面、四個數字、進度比較、到期圖的尺寸與刻度、任務清單的預設內容與標題、時間軸的日期辨識。
- **新增**：環形圖、圖例連動、設定日期與推算日期的區分。
- **沒有採用**：All 篩選。完整清單由 My Tasks 承接，避免 Overview 變成第二個任務管理頁。
- Astra 的探索分支與未提交檔案保持原狀，沒有合併。

## 6　修改範圍

- `src/features/overview/`：新增 `ProjectProgress`、`TaskStatus`、`DeadlineChart`、`DueTasks`，取代 `ActiveProjects`、`UpcomingTasks`；其餘元件與 `overviewModel` 更新。
- `src/styles/tokens.css`、`src/index.css`、`src/lib/utils.ts`：只新增大數字字級 `text-figure`。
- 測試：Overview 的單元與元件測試，以及引用 Overview 區塊名稱的 E2E。
- 沒有改動：`src/domain/`、`src/data/`、`supabase/`、路由、`vercel.json`。

## 7　深色主題與互動狀態

![新版深色主題](overview-dashboard-assets/after-dark.png)

| 選取日期                                                      | 深色主題的 tooltip                                     |
| ------------------------------------------------------------- | ------------------------------------------------------ |
| ![選取日期](overview-dashboard-assets/day-selected-light.png) | ![tooltip](overview-dashboard-assets/tooltip-dark.png) |

## 8　測試結果與已知限制

| 檢查                                                                                                              | 結果                                    |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 格式、lint、型別、建置（`npm run verify` 的各步驟）                                                               | 通過；lint 有一個既有警告，不在本次檔案 |
| Vitest                                                                                                            | 2141 項全過                             |
| E2E：Overview、My Tasks、跨頁、旅程、時區、smoke、design、timeline、task modal、nav、core、搜尋與設定、resilience | 297 項中 296 項通過                     |
| E2E：security、中文輸入、owner profile                                                                            | 31 項全過                               |
| 視覺檢查：700 至 1920px、淺色與深色、側欄收合、同色專案、420 筆任務、全零、極端比例、空專案                       | 沒有水平捲動，沒有 console 錯誤         |

**未通過與不穩定的測試**

- `task-modal.spec.ts:582`（日期選擇器）：本分支與未修改的 `master@beb7d3e` 都是連跑 5 次失敗 5 次。測試用「今天 + 9 天」當到期日，12 月 22 日執行時剛好落在月底，下一個月的按鈕依設計停用。這是測試對日期的依賴，不是本次造成，也沒有放寬它。
- `store.fuzz.test.ts` 的覆蓋率檢查（已登記為 issue #20）：與建置同時執行時失敗一次。單獨執行完整 Vitest 通過，該檔案另外連跑 3 次也通過。

**沒有執行**：Gantt、Board、List 專屬的 E2E，以及雲端模擬、Staging 和正式建置測試，因為本次沒有改動這些部分。

**測試中發現並修正**：深色主題下，選取日期與 Overdue 時有三處文字對比低於 4.5:1，已修正並加入自動檢查。

**已知限制**

- 六週內沒有任何排程的專案，在 Overview 看不到日期，只計入時間軸下方的說明。日期仍在 Projects 頁。
- 進度與時間軸各最多八個專案，圖例最多五個，里程碑最多五筆，其餘有數量與連結。
- 九個專案色無法全部靠顏色分辨，需搭配文字。
- 環形圖中極小的比例會放大到 2% 弧長才看得到，數字仍是真實值。
- 本次以桌面為主。700px 寬的視窗沒有水平捲動，但沒有針對手機設計。

## 9　Preview 與人工驗收

- PR：<https://github.com/MrchenTB/cairn/pull/28>
- Preview：<https://cairn-git-feat-overview-dashbo-d99abd-zhao-xuan-chen-s-projects.vercel.app>
- 需要先登入 Vercel，再用 Preview 驗收帳號登入 Lenva。建置紀錄顯示它連接 Staging，驗收時的修改不會影響正式資料。

| #   | 操作                                       | 預期結果                                              |
| --- | ------------------------------------------ | ----------------------------------------------------- |
| 1   | 打開 Overview，先不點任何東西              | 幾秒內看得出整體進度、哪天最集中、哪些已逾期          |
| 2   | 依序點四個數字                             | 前往的清單筆數與數字相同                              |
| 3   | 加總 Task status 的三個狀態                | 等於環形圖中央的總數                                  |
| 4   | 點到期圖上有任務的一天，再按 Clear         | 清單換成當天的任務，再回到 Needs attention            |
| 5   | 點件數為 0 的一天，按 Add task for …       | 新任務的到期日就是那一天                              |
| 6   | 把清單中一筆任務標為 Done，再按 Undo       | 數字、環形圖、進度與長條一起更新，再全部還原          |
| 7   | 指到到期圖的專案圖例                       | 其他專案變淡，顏色與時間軸、清單一致                  |
| 8   | 比較時間軸上有設定與沒設定到期日的專案     | 前者的端點有色塊；日期由任務推算的一端標示 from tasks |
| 9   | 切換深色主題、收合側欄、縮窄視窗，再看一次 | 文字清楚，沒有水平捲動或重疊                          |
| 10  | 快速看一眼 My Tasks、Projects、專案頁面    | 與正式站相同                                          |
