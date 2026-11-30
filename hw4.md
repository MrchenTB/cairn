# 作業四｜Lenva UML 系統設計

> [← 作業三：系統需求分析](hw3.md)　｜　[回到 README（作業一、二）](README.md)
>
> 本文件與 [hw3.md](hw3.md) 使用相同的需求編號（FR）與使用案例編號（UC-01～UC-03）。
> 類別圖與循序圖中的類別、方法與參與者名稱都取自實際程式碼；檔案位置列在各圖的說明中。

## 目錄

- [4.1 設計概觀](#41-設計概觀)
- [4.2 UML 類別圖](#42-uml-類別圖class-diagram)
- [4.3 UC-01 建立專案：循序圖與活動圖](#43-uc-01-建立專案)
- [4.4 UC-02 建立任務：循序圖與活動圖](#44-uc-02-建立任務)
- [4.5 UC-03 調整任務時程：循序圖與活動圖](#45-uc-03-調整任務時程)
- [4.6 需求追溯矩陣](#46-需求追溯矩陣requirements-traceability-matrix)
- [4.7 一致性檢查](#47-一致性檢查)

> 圖片在 GitHub 上會縮小顯示，點擊圖片可開啟原尺寸 SVG；`docs/coursework/diagrams/png/` 另有 2 倍解析度的 PNG。

---

## 4.1 設計概觀

Lenva 沒有自建的後端伺服器。瀏覽器中的前端負責畫面、狀態管理與業務規則（包含排程計算），Supabase 負責身分驗證、資料儲存、RLS 權限與原子性寫入。

| 層級     | 主要元件（檔案）                                                                        | 在圖中的名稱                                          |
| -------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 介面層   | `ProjectDialogHost.tsx`、`CreateTaskForm.tsx`、`GanttChart.tsx`、`RescheduleDialog.tsx` | ProjectDialog、Task Modal、Gantt UI、RescheduleDialog |
| 排程協調 | `src/features/gantt/planner.ts`                                                         | Planner                                               |
| 狀態層   | `src/data/store.ts`（zustand ＋ immer）                                                 | WorkspaceStore／WorkspaceActions                      |
| 領域規則 | `src/domain/scheduling.ts`、`validation.ts`                                             | scheduling、validation «utility»                      |
| 資料存取 | `src/data/contracts.ts`、`supabaseRepository.ts`、`localRepository.ts`                  | Repository、SupabaseRepository、LocalRepository       |
| 後端服務 | Supabase PostgREST、Postgres（RLS、trigger、RPC）                                       | Supabase                                              |

由於 Lenva 以 TypeScript interface、函式元件與模組化函式實作，類別圖採用以下標示，而不是為了作業改寫程式架構：

- **«entity»**：`src/domain/types.ts` 中的資料型別（TypeScript interface），各自對應一張 Postgres 資料表。
- **UML interface**：真正以 `interface` 宣告、且有實作者的合約，例如 `Repository`（由 `SupabaseRepository`、`LocalRepository` 以 `implements` 實作）。
- **«utility»**：只匯出函式的模組（`scheduling`、`validation`），不是可實例化的類別。

---

## 4.2 UML 類別圖（Class Diagram）

### D04　類別圖（一）領域模型

![D04 類別圖（一）領域模型](docs/coursework/diagrams/class-diagram.svg)

**實體與資料表對應**

| 類別        | 資料表                        | 說明                                                                     |
| ----------- | ----------------------------- | ------------------------------------------------------------------------ |
| AuthUser    | `auth.users`（Supabase Auth） | 系統唯一的使用者角色；所有資料表的 `user_id` 參照它                      |
| Preferences | `user_preferences`            | 每位使用者一筆：主題、側邊欄、時區、每週起始日                           |
| Project     | `projects`                    | `scheduleMode` 決定排程方式（manual／auto）                              |
| Phase       | `phases`                      | 選擇性的分組；`color` 為 null 時沿用專案顏色                             |
| Task        | `tasks`                       | `parentTaskId` 不為 null 即為子任務；`completedAt` 由資料庫 trigger 設定 |
| Milestone   | `milestones`                  | 單日標記，`date` 必填                                                    |
| Dependency  | `task_dependencies`           | 前置任務 → 後續任務，`type` 目前只有 `'FS'`                              |

**關聯與多重性**

| 關聯                                          | 多重性                                           | 類型     | 依據                                                           |
| --------------------------------------------- | ------------------------------------------------ | -------- | -------------------------------------------------------------- |
| AuthUser — Project                            | 1 對 0..*                                        | 關聯     | `projects.user_id` ＋ RLS `user_id = auth.uid()`               |
| AuthUser — Preferences                        | 1 對 0..1                                        | 關聯     | `user_preferences.user_id` 為主鍵；尚未儲存過設定時沒有資料列  |
| Project ◆— Phase／Task／Milestone／Dependency | 1 對 0..*                                        | 組合     | 外鍵 `on delete cascade`：刪除專案時一併刪除                   |
| Phase ◇— Task／Milestone                      | 0..1 對 0..*                                     | 聚合     | `phase_id` 可為 null，`on delete set null`：刪除階段時任務保留 |
| Task — Task（parent／subtasks）               | 0..1 對 0..*                                     | 自關聯   | `parent_task_id`；trigger 限制只有一層                         |
| Dependency → Task                             | 0..* 對 1（predecessor）、0..* 對 1（successor） | 有向關聯 | 兩個外鍵都參照同專案的 `tasks(id, project_id)`                 |

**設計重點**

1. **子任務不是獨立實體**，而是 Task 的自關聯。只允許一層：資料庫 trigger 拒絕「子任務再有子任務」，也拒絕「已有子任務的任務變成子任務」；子任務的 `phaseId` 永遠等於父任務的。
2. **Phase 是選擇性的**：沒有階段的專案照常使用，任務的 `phaseId` 可為 null。
3. **相依只在同一專案內**：`task_dependencies` 以複合外鍵 `(predecessor_id, project_id)`、`(successor_id, project_id)` 參照任務，跨專案的相依在資料庫層就無法成立；循環與父子間的相依由 trigger 與前端 `validateNewDependency` 雙重阻擋。
4. **Milestone 與 Task 分開**：里程碑不計入進度、不出現在 Board，也不參與相依，因此不是 Task 的子類別，兩者之間沒有繼承關係。
5. 列舉型別在 TypeScript 中是 union type（例如 `'todo' | 'in_progress' | 'done'`），在資料庫中以 `check` 約束限制。

### D04b　類別圖（二）資料層與排程設計元件

![D04b 類別圖（二）資料層與排程設計元件](docs/coursework/diagrams/class-diagram-design.svg)

**設計重點**

1. **Repository Pattern**：畫面與 store 只依賴 `Repository` 介面。設定 Supabase 環境變數時使用 `SupabaseRepository`（雲端模式），未設定時使用 `LocalRepository`（本機模式，localStorage）。兩者的方法完全相同，因此切換模式不需修改畫面。
2. **WorkspaceState／WorkspaceActions** 由 `createWorkspaceStore()` 以 zustand ＋ immer 實作。所有視圖透過 hooks 讀取同一份 `WorkspaceData`，這就是「One Data Model, Multiple Views」的實作方式。
3. **寫入流程**（所有 create／update／delete 動作共用）：驗證 → 以 Immer patches 樂觀更新 → 放入 FIFO 佇列交給 Repository → 成功時以伺服器資料校正；失敗時以 inverse patches 只回滾該筆變更，更新 `SyncState`（`lastError`、`canRetry`）並提示 Retry。
4. **Planner** 是所有視圖修改任務日期的唯一入口（Gantt、Task Modal、List）。它使用 `scheduling` 的純函式計算衝突與位移，再呼叫 `WorkspaceActions.applySchedule()`；排程邏輯完全在前端執行。
5. 圖中的方法為節錄：`WorkspaceActions` 共 27 個動作、`Repository` 共 18 個方法，只列出與三個使用案例相關者。

---

## 4.3 UC-01 建立專案

### D05　UC-01 循序圖

![D05 UC-01 循序圖](docs/coursework/diagrams/uc01-sequence.svg)

| 圖中步驟                | 對應 UC-01（hw3）   | 說明                                                                          |
| ----------------------- | ------------------- | ----------------------------------------------------------------------------- |
| 1～4                    | 主要流程 1～4       | 開啟對話框、輸入資料、送出                                                    |
| 5～7（alt：資料不合法） | 主要流程 5、例外 E1 | 對話框先以 `validation` 檢查；不合法時不呼叫 store                            |
| 8～11                   | 主要流程 6          | `createProject()` 再驗證一次，建立 Project 物件並樂觀更新                     |
| 12～19（alt：儲存成功） | 主要流程 7～9       | `insertProject()` → PostgREST INSERT，RLS 檢查後回傳資料列                    |
| 20～27（alt：儲存失敗） | 例外 E2             | 回滾；此對話框自己負責重試，因此收起 store 的 Retry 提示，改顯示「Try again」 |

### D06　UC-01 活動圖

![D06 UC-01 活動圖](docs/coursework/diagrams/uc01-activity.svg)

活動圖以三條泳道區分使用者、Lenva 前端與 Supabase。第一個迴圈對應 E1（驗證失敗回到輸入），第二個迴圈對應 E2（儲存失敗後 Try again）；最後的 Decision 區分「已儲存」與「使用者放棄」（A3）兩種結束方式。

---

## 4.4 UC-02 建立任務

### D07　UC-02 循序圖

![D07 UC-02 循序圖](docs/coursework/diagrams/uc02-sequence.svg)

| 圖中步驟 | 對應 UC-02（hw3）      | 說明                                                                         |
| -------- | ---------------------- | ---------------------------------------------------------------------------- |
| 1～6     | 主要流程 1～7、例外 E1 | 表單以 `validateTaskForm()` 檢查標題、描述與日期                             |
| 7～10    | 主要流程 7、例外 E2    | `createTask()` 檢查專案存在、階段屬於該專案、子任務層級                      |
| 11～14   | 主要流程 8             | 樂觀更新後，訂閱同一份 `WorkspaceData` 的 List／Board／Gantt 立即顯示新任務  |
| 15～22   | 主要流程 9～10         | INSERT 時資料庫 trigger 檢查階層、同步子任務階段、設定 `completed_at`        |
| 23～37   | 例外 E3                | 回滾讓任務從各視圖消失；Retry 以相同 id 重送，表單偵測到任務已建立後自動關閉 |

**與 UC-01 錯誤處理的差異**：兩者都經過同一條 store 寫入流程，但介面處理不同。建立專案的對話框收起 store 的 Retry 提示，改用對話框內的「Try again」；建立任務則保留 store 的「Retry」提示，同時讓表單保持開啟，並在 Retry 成功後自動關閉，避免使用者重複建立。這是依實際程式行為繪製，並非所有寫入都有相同的介面回饋。

### D08　UC-02 活動圖

![D08 UC-02 活動圖](docs/coursework/diagrams/uc02-activity.svg)

第一個 Decision 對應 A3（沒有專案時轉往 UC-01）；兩個迴圈分別對應 E1（驗證失敗）與 E3（儲存失敗後重試）。樂觀更新的動作明確寫出「List／Board／Gantt 立即顯示新任務」，對應 FR-04。

---

## 4.5 UC-03 調整任務時程

### D09　UC-03 循序圖

![D09 UC-03 循序圖](docs/coursework/diagrams/uc03-sequence.svg)

| 圖中步驟 | 對應 UC-03（hw3）          | 說明                                                                                                                                       |
| -------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1～4     | 主要流程 1～3              | Gantt 換算新日期，交給 `planScheduleChangeDetailed()`；Planner 先驗證日期                                                                  |
| 5～7     | 例外 E1、E2                | 日期不合法或未改變時不寫入                                                                                                                 |
| 8～12    | 主要流程 4～5、A1          | `findConflicts()` 記錄既有衝突（include UC-04）；Auto 模式以 `computeAutoScheduleDetailed()` 計算 shifts 與 blocked                        |
| 13～22   | A1、A2、A3（extend UC-05） | `RescheduleDialog` 顯示預覽；使用者選擇後，對話框呼叫 Planner 提供的 execute，決定寫入清單；Cancel 不寫入                                  |
| 23       | 主要流程 5                 | Manual 模式（或 Auto 但沒有需要移動的任務）直接寫入此任務                                                                                  |
| 24～38   | 主要流程 6～9、A4          | `applySchedule()` 樂觀更新後呼叫 RPC `apply_task_schedule`，單一交易全有或全無；成功後再次檢查衝突，必要時警告並提供 Review，最後提示 Undo |
| 39～45   | 例外 E3                    | 整批失敗，回滾所有日期，提示 Retry                                                                                                         |

需要注意的是，**排程計算全部在前端**（`scheduling.ts`），資料庫的 `apply_task_schedule` 只檢查格式、日期與擁有權並原子寫入，不會自己重新排程。

### D10　UC-03 活動圖

![D10 UC-03 活動圖](docs/coursework/diagrams/uc03-activity.svg)

活動圖依序呈現：選擇與調整長條 → 驗證日期（不合法、未改變兩個提早結束的 Final Node）→ 檢查相依 → 依排程模式分支 → Auto 模式的預覽與三種使用者選擇（Apply、Only move this task、Cancel）→ 合併後樂觀更新 → Supabase 原子寫入 → 成功（含新衝突的警告分支）或失敗回滾。所有 Decision 都標示 Guard 條件，分支以 Merge Node 匯合。

---

## 4.6 需求追溯矩陣（Requirements Traceability Matrix）

| Functional Requirement   | Use Case                             | Class / Component                                                                                                                                        | Sequence Diagram                | Activity Diagram         |
| ------------------------ | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------ |
| FR-02 專案管理           | UC-01 建立專案                       | Project、validation、WorkspaceActions.createProject()、Repository.insertProject()、SupabaseRepository                                                    | D05                             | D06                      |
| FR-03 任務與子任務管理   | UC-02 建立任務                       | Task（parent／subtasks 自關聯）、Phase、Project、WorkspaceActions.createTask()、Repository.insertTask()                                                  | D07                             | D08                      |
| FR-04 多視圖呈現         | UC-02、UC-03                         | WorkspaceState、WorkspaceData（List／Board／Gantt 共用）                                                                                                 | D07 步驟 13～14、D09 步驟 26    | D08、D10「樂觀更新」動作 |
| FR-05 時程與相依性管理   | UC-03（include UC-04、extend UC-05） | Task、Dependency、Project.scheduleMode、Planner、scheduling、ScheduleChange、ScheduleShift、WorkspaceActions.applySchedule()、Repository.applySchedule() | D09                             | D10                      |
| FR-07 雲端資料儲存與載入 | UC-01、UC-02、UC-03                  | WorkspaceActions（樂觀更新、回滾、Retry）、SyncState、Repository、SupabaseRepository                                                                     | D05、D07、D09 的「儲存失敗」alt | D06、D08、D10 的失敗分支 |
| FR-01 使用者身分驗證     | 三個案例的前置條件（UC-06）          | AuthUser、RLS（`user_id = auth.uid()`）                                                                                                                  | D05、D07 的 RLS 檢查            | —                        |

---

## 4.7 一致性檢查

| 檢查項目          | 結果                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Use Case ID       | hw3 與 hw4 都使用 UC-01 建立專案、UC-02 建立任務、UC-03 調整任務時程；三者都出現在 D03 使用案例圖                                                                                                            |
| 循序圖 ↔ 使用案例 | D05、D07、D09 的步驟與 hw3 主要流程、替代流程、例外流程逐一對應（見 4.3～4.5 的對照表）                                                                                                                      |
| 活動圖 ↔ 使用案例 | D06、D08、D10 涵蓋主要流程與所有會改變結果的替代、例外流程                                                                                                                                                   |
| 類別圖 ↔ 資料模型 | D04 的屬性與 `src/domain/types.ts` 一致；多重性與 `supabase/migrations/` 的外鍵、`on delete` 規則一致                                                                                                        |
| 類別圖 ↔ 循序圖   | 循序圖呼叫的方法（`createProject`、`createTask`、`applySchedule`、`insertProject`、`insertTask`、`planScheduleChangeDetailed`、`findConflicts`、`computeAutoScheduleDetailed`）都存在於程式碼，並出現在 D04b |
| 技術描述          | 未描述自建後端、多人即時協作或離線同步；排程在前端計算、資料庫負責原子寫入；本機模式明確標示不同步                                                                                                           |
