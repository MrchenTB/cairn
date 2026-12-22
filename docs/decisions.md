# 決策紀錄（Decision Log）

每筆決策：背景 → 決定 → 理由／取捨。技術細節以 `docs/architecture.md` 為準。

## D1 — 產品名稱：Cairn

> 2026-11 更名為 Lenva，見 D43。以下保留當時的紀錄。

- **決定**：產品命名為 **Cairn**（石堆路標：沿路標記里程碑、指出方向），標語沿用 PRD 的 _Plan clearly. Work simply._；Logo 為自繪的幾何石堆圖形。
- **理由**：PRD 要求使用自己的名稱與圖示、不得使用 Linear 商標。名稱集中在少數常數與 `Logo` 元件，日後可輕易更換。

## D2 — 前端技術棧沿用 PRD 推薦，但採用 2026-11 的現行版本

- **決定**：Vite 8、React 19、TypeScript 7（原生編譯器）、Tailwind CSS 4、Radix（`radix-ui`）＋自有 shadcn 風格元件、lucide-react、dnd-kit、zustand＋immer、react-router 8、Supabase。
- **理由**：完全符合 PRD 的推薦起點，沒有引入額外後端。官方樣板（create-vite 9）預設即為 TS 7＋oxlint，因此 lint 改用 oxlint（ESLint 尚未支援 TS 7 的 API）。
- **取捨**：多個套件是很新的大版本（react-router 8、react-day-picker 10、zod 4…），開發時一律以 `node_modules` 內的型別定義為準，而不是憑記憶。

## D3 — 本機 Node 23 與測試工具版本

- **背景**：本機 Node 為 v23.9（已 EOL 的奇數版），Vitest 5／jsdom 30 的 `engines` 排除了 Node 23。
- **決定**：使用 Vitest 5（與 Vite 8 對齊）＋ jsdom 27；npm 僅出現 EBADENGINE 警告，實際執行正常。`package.json` 宣告 `node >=22.22`。
- **建議**：使用者日後可升級到 Node 24 LTS；Cloudflare 建置環境使用其預設 LTS 版本即可。

## D4 — 資料存取：雲端（Supabase）＋「本機模式」

- **決定**：以 Repository 介面隔離資料存取。設定 `VITE_SUPABASE_URL` 與 publishable／anon key 時為**雲端模式**（登入＋RLS）；未設定時進入**本機模式**（資料存在此瀏覽器的 localStorage，免登入），介面永遠明確顯示「Local only — not synced」。
- **理由**：使用者尚未提供 Supabase 金鑰。PRD 要求「先把不依賴金鑰的內容做到可執行」；本機模式讓 App 可以立即試用，也讓 E2E 測試不需要雲端帳號。本機實作複製了資料庫的所有規則（階層、依賴、級聯刪除、原子性），避免兩種模式行為不一致。
- **注意**：本機模式**不是**雲端同步，也不會被包裝成雲端同步（PRD §9.2）。正式使用請完成 Supabase 設定。

## D5 — 樂觀更新＋精準回滾

- **決定**：所有寫入先更新畫面（List／Board／Gantt 立即一致），再寫入雲端；失敗時用 Immer inverse patches 只回滾那一筆變更，並跳出含「Retry」的錯誤提示，側邊欄同步狀態顯示「Couldn't save」。
- **理由**：拖曳類操作需要即時回饋，同時滿足「不得虛報儲存成功」與「失敗可重試或回復」。

## D6 — 里程碑為獨立資料表

- **決定**：`milestones` 與 `tasks` 分開（PRD §5 建議）。依賴關係只存在於任務之間。
- **理由**：里程碑永遠不會被算進進度分母，也不會出現在看板欄位中；模型簡單、不易出錯。
- **取捨**：V1 不支援「任務 → 里程碑」的依賴線。

## D7 — 子任務限制一層

- **決定**：Project →（可選 Phase）→ Task →（可選）Subtask，只允許一層子任務；資料庫 trigger 與前端驗證都會擋。子任務自動跟隨父任務的 Phase。
- **理由**：PRD §5.1 允許此限制，可大幅降低排序、甘特圖與進度計算的複雜度。介面會在相關位置說明。

## D8 — 手動排序：fractional index

- **決定**：`sort_order` 使用 fractional-indexing 字串鍵（資料庫欄位 `COLLATE "C"`）。專案內所有頂層任務共用一個排序空間（跨 Phase、跨狀態），子任務在同一父任務下排序。
- **理由**：每次拖曳只需更新一列；List 群組與 Board 欄位都是同一排序的子序列，所以「插入兩個相鄰項目之間」永遠合法。看板內同欄排序只改 `sort_order`，不會動到狀態或日期（PRD §4.6）。

## D9 — 日期語意與時區

- **決定**：所有專案／任務／里程碑日期以 `YYYY-MM-DD` 日曆日期儲存（Postgres `date`），計算完全使用日曆算術，不經過 `Date` 的時區轉換。「今天」依使用者設定的時區（預設為首次使用時的瀏覽器時區，例如 Asia/Taipei）計算，並同步到雲端，所以不同電腦看到的 Today／Overdue 一致。
- **理由**：PRD §5.3 明確要求避免跨時區跳一天。

## D10 — 依賴與自動排程語意（V1）

- **決定**：只支援 Finish-to-Start、同專案、不得循環、不得父子互相依賴。日期為包含式、連續日曆日（不排除週末）。衝突判斷只標示「確定違反」的情況（只有截止日或只有開始日的任務用上下界判斷）。Manual（預設）只提示；Auto 先預覽受影響任務的舊→新日期，使用者確認後以單一 RPC 原子寫入。自動排程只會把後續任務往後推、保留工期，不會把任務往前拉。
- **理由**：符合 PRD §4.7 建議，避免不完整的工作日邏輯。

## D11 — 刪除父任務

- **決定**：刪除有子任務的父任務時，確認對話框讓使用者選擇「一起刪除子任務」或「保留子任務（提升為頂層任務，放在原父任務的位置）」，兩者都是原子操作。
- **理由**：PRD §5.1 要求明確確認子層的處理方式。

## D12 — 匯入策略

- **決定**：匯入備份一律「新增為複本」（重新產生所有 id），永遠不覆寫或刪除現有資料；整份檔案驗證通過才會以單一交易寫入。
- **理由**：最安全、不會意外破壞資料；要「還原」到空帳號時效果等同完整還原。

## D13 — 重試成功的回饋：統一顯示「Saved」，不重發各動作的確認

- **背景**：按下失敗提示的 Retry 後，失敗提示會消失、畫面也會更新，但沒有任何訊息說已存好；原動作的確認提示（例如「Project marked completed」＋Undo）不會再出現。
- **決定**：Store 在 Retry 真的重送並全部成功後，顯示一則通用的「Saved」提示。不新增各動作自己的確認回呼，重試後的變更也不提供 Undo。
- **理由**：PRD §5.4 要求明確的成功回饋，只需在 `retryInOrder` 加幾行就能做到。逐動作回呼要改動所有寫入路徑，對這種少見的情況不划算。
- **取捨**：重試成功後要撤銷，必須手動改回去。

## D14 — 雲端寫入尚未完成時離開頁面要提示

- **背景**：雲端模式下，寫入還在進行就關閉或重新整理分頁時，這筆寫入可能遺失，而且使用者沒有任何機會知道。
- **決定**：雲端模式且 `sync.pending > 0` 時，由 App Shell 掛上瀏覽器的 `beforeunload` 提示。本機模式的寫入是同步完成的，不掛。
- **理由**：這是 PRD §5.4「不得 silent failure」在關閉分頁時的缺口；可沿用 Task Modal 既有的 `useUnloadPrompt`，改動很小。
- **取捨**：請求卡住時，離開頁面會一直被提示；這個提示是真實的，因為那筆寫入確實還沒確認。此提示不等於離線佇列，已遺失的寫入不會自動補送。

## D15 — 自動排程預覽開啟時，切回分頁就立即重新讀取

- **背景**：焦點刷新有約 30 秒的節流。使用者在另一分頁改了日期，節流期間內切回來按 Apply，會用過期的計畫蓋掉剛才的修改。
- **決定**：`RescheduleDialog` 開啟且尚未送出時，視窗取得焦點或分頁重新可見就立即 silent refresh，跳過節流。預覽本來就依 store 即時重算，資料更新後清單會跟著變。不在 `apply_task_schedule` 做版本檢查。
- **理由**：這幾行就能處理實際會發生的情況。版本檢查要改 RPC 與資料合約，還要多一個衝突畫面，對單人使用的 V1 太重。
- **取捨**：其餘情況仍是後寫者勝，例如另一台裝置在預覽開啟期間修改、且這個分頁沒有失去過焦點，或刷新還沒回來就按下 Apply。

## D16 — 依賴約束不穿透沒有日期的任務

- **決定**：維持現行規則：只檢查直接相連、且確定違反的依賴。沒有自身日期的任務（包括只有子任務彙總範圍的父任務）不會把約束傳下去；連到它們的依賴線不畫、也不強制。Task Modal 的 Dependencies 區塊會在這種任務上用一行字說明。
- **理由**：這符合 D10「只標示確定違反」的原則，也符合 PRD §4.7「不能任意推測工期」。改成遞移式會改變衝突定義與預覽；把彙總範圍當成日期，則 Auto 必須移動子任務。
- **取捨**：A → 無日期 → C 可能排出先後錯亂的結果而不會警告，直到中間那個任務有日期為止。

## D17 — 甘特圖不支援在圖上把依賴拖到沒有日期的任務

- **決定**：圖上會說明「Schedule this task first to link it on the chart.」，這類連結由 Task Modal 建立。
- **理由**：連結存下後圖上既畫不出來，也不會有衝突提示，使用者得不到回饋。PRD §4.7 也沒有要求。

## D18 — 日期範圍維持完整的 0001–9999，不在輸入端加上限

- **背景**：同一專案的日期相距超過約 2,550 年（Day）或 5,700 年（Week，由計算推得）時，圖表會碰到 Chromium 的版面上限，超出的長條會被夾在邊界位置。
- **決定**：不加上限，列為已知限制。
- **理由**：日期只能從日曆選取，沒有打字輸入，也沒有年份下拉選單，打錯年份不會發生；實際上只有手改備份檔才到得了。崩潰已經修掉。加上限要同時改驗證、匯入規則與資料庫 check，也得處理既有資料，相對這個機率太重。

## D19 — 排序鍵允許相同

- **決定**：不加唯一索引，也不預留回滾可能用到的鍵。下列情況可能產生相同的 `sort_order`：回滾競態、遺失的回應、兩個分頁同時選到同一個鍵。相同時順序仍然穩定，匯入時會重新編鍵。
- **理由**：沒有資料風險，後果只是拖放落在兩個相同鍵之間時位置差一格。唯一索引要加 migration 與重新編鍵，還要處理跨裝置衝突；預留鍵只解決其中一種情況。

## D20 — 父任務狀態與子任務各自獨立

- **決定**：把有未完成子任務的父任務設為 Done 時，不詢問也不連動；子任務全部完成時，父任務也不會自動完成。進度只算 leaf task（PRD §5.2），未完成的子任務仍會出現在 My Tasks。
- **理由**：PRD 沒有規定連動，§11 要求次要互動採最簡單的預設，不要自行加功能。詢問對話框得放進 Task Modal、List、Board 拖曳與 My Tasks 所有改狀態的入口；完全由子任務推導則要改資料模型。
- **取捨**：可能出現 Done 的父任務底下還有未完成的子任務，或子任務都完成了父任務仍顯示 Overdue。這不影響進度數字。

## D21 — List／Board 不做虛擬捲動

- **決定**：不加 windowing，也不加「顯示更多」。實測（正式版、單一專案 900 個頂層任務）：List 首次繪製約 930 ms、Board 約 570 ms，互動都低於 300 ms。
- **理由**：這遠超過單人專案的實際規模。虛擬捲動會動到 dnd-kit 排序量測、鍵盤導覽與捲動定位，風險遠大於收益。
- **取捨**：單一專案任務數遠超這個規模時會明顯變慢；屆時先做「顯示更多」，仍不夠才做虛擬捲動。

## D22 — 事件時間戳沿用裝置時區

- **決定**：Settings 的備份／同步時間與 SyncIndicator 使用裝置時區，文案已標明；Task Modal 的建立／更新時間使用 `preferences.timezone`。兩者不統一。
- **理由**：這些時間要對得上眼前的裝置時鐘。PRD §5.3 談的是任務日期，任務日期不受影響。

## D23 — supabase-js 不改成動態載入

- **決定**：維持靜態 import，雖然本機模式也會載入這個約 165 KB（gzip）的 chunk。
- **理由**：正式使用都是雲端模式，一定用得到，動態載入省不到實際使用時的流量，反而要改 `src/data` 的模組載入方式。

## D24 — 已完成任務的日期是歷史：不自動改寫；successor 已完成的衝突為「歷史不一致」

- **決定**：（1）Auto 排程與「Resolve all」**不移動**狀態為 Done 的任務；使用者自己明確編輯的任務不受影響。被略過的 Done 任務會在預覽裡列出（「Completed — kept as they are」）。（2）successor 已完成的依賴違反，稱為「歷史不一致」，不計入衝突提示（紅框、衝突數、Resolve all），改在 Task Modal 以低調文字保留資訊。其餘（successor 未完成，包含 predecessor 已完成）仍是一般衝突，行為不變。
- **理由**：Done 任務的日期是已發生的事實，改寫會竄改歷史；而這類違反無法靠移動 successor 解決，列為紅色警示只會稀釋真正需要處理的訊號。
- **取捨**：D10 的「只標示確定違反」不變，只是把「已經無法補救」的那一類分開。更完整的分類（例如為歷史不一致提供「接受」操作、在甘特圖上以灰色虛線標示）列為後續建議，本次不做。
- **相依**：Done 任務的 successor 以它實際的完成日期為準，因此「被略過」不會讓後面的任務被推到不合理的位置。

## D25 — 階段顏色：以專案色票名稱儲存，null 表示沿用專案色

- **決定**：`phases.color` 為 `null | 色票名稱`（gray、blue、violet、pink、orange、yellow、green、teal；不含 red），不存 HEX。任務與子任務不另設顏色，一律繼承階段（無階段或未設定時用專案色）。Timeline 維持專案色，不使用階段色。
- **理由**：色票名稱對應 `--project-*` token，深淺主題自動正確；不含紅色是為了讓紅色只代表衝突、逾期與錯誤。`null` 讓既有資料零變動。
- **相容性**：本機儲存與備份缺少 `color`、或遇到未知色名時，一律讀成 `null`，不會把整份資料判為無法讀取。雲端寫入只在有顏色時才送出 `color` 欄位，所以尚未套用 migration 的資料庫仍能正常新增階段，只有「選顏色」需要先套用 migration。

## D26 — Task Modal 編輯模式改為自動儲存：逐欄位寫入，沒有 Save／Cancel

- **決定**：Status、Priority、Phase 選了就存；日期成對經 planner 寫入；Title 在 Enter、失焦、關閉時存；Description 停止輸入 2 秒後存（連續輸入最長 10 秒），失焦、關閉、分頁隱藏時立即存。Footer 只留 Done 與儲存狀態。建立模式不變，仍有 Create。實作在 `src/features/task-modal/autosave/`，寫入一律走 store 既有的 `updateTask` 與 `planScheduleChange`。
- **理由**：全站只有 Modal 要按 Save（`docs/task-autosave-design.md` §2.1）。store 的 FIFO 佇列、欄位層級回滾與 Retry 撤回，本來就是為逐欄位寫入設計的，不需要第二套儲存系統。
- **取捨**：沒有「取消這次編輯」。文字可以再改回來；日期有 Undo；Status、Priority、Phase 重選即可。

## D27 — 關閉就是保留；只有存不了的文字才會擋下關閉

- **決定**：Esc、X、Done、遮罩、⌘↵ 都是「把有效草稿交給 store，然後關閉」，不等網路、不詢問。例外兩種：文字無效（超長）時用對話框問「Keep editing／Discard text」；輸入法組字未結束時，等最多 300 ms，仍未結束就留在 Modal 並提示；組字被點擊或失焦打斷時，瀏覽器會把 pre-edit 字串定案成文字，那段文字不寫入，留在欄位由使用者選 Save 或 Discard，處理前也不能關閉。空標題不算例外：退回已存標題並提示。瀏覽器上一頁、點連結等不經過關閉流程的離開，有效文字一樣送出，存不了的留在草稿登記表並提示。
- **理由**：意外丟失打好的字，比意外存到更糟，存錯可以再改。阻擋關閉去等 30 秒的網路期限，會讓 Esc 看起來壞掉。
- **取捨**：「提交不等於存好」。關閉後才失敗要有地方找回，見 D28。

## D28 — 文字草稿活得比 Modal 久；重新整理可找回，但不會自動寫入

- **決定**：`DraftManager` 以任務與欄位為 key 保存草稿，Modal 關閉後仍在。`sessionStorage` 保留一份副本（`cairn:task-drafts:v1`），組字中的文字不寫入。重新整理後草稿一律是「待決定」，不會自動送出，並與目前的值比對：相同就丟棄（其實已存好，只是回應遺失）；目前值等於它當初的基準（或最後送出的值）就顯示在欄位並提供 Save／Discard；目前值已被改過就列為衝突，**不蓋在新值上**，由使用者選擇。側邊欄同步狀態列出所有未解決的草稿。
- **理由**：Retry 只存在記憶體，重新整理就消失（`store.ts` `failedWrites`）。自動重送舊草稿可能蓋掉別處的新資料，所以恢復後必須由人決定。
- **取捨**：`sessionStorage` 不是備份：關閉分頁就消失，也不跨裝置。屬性與日期的失敗不保存（只是一個選擇，重選即可），失敗的「Add subtask」也只靠 store 的 Retry。

## D29 — 草稿依帳號隔離，同時只保留一個帳號

- **決定**：儲存的副本記錄帳號（scope），讀取時比對。不同帳號登入時直接刪除、不讀取。主動登出前先送出能送的，把會遺失的數量寫在確認對話框，登出成功後刪除。Session 過期（非主動登出）保留副本，同一帳號重新登入可找回。
- **理由**：同一分頁可能換人使用，別人的文字不該留在儲存空間裡等著被讀到；但 session 過期不該讓使用者失去正在寫的東西。
- **取捨**：A 過期後換 B 登入，A 的未存文字就沒了。隱私優先。

## D30 — 離線時文字保留、屬性照常嘗試

- **決定**：雲端模式離線時，文字欄位不送出，保留草稿並顯示 Offline，恢復連線後自動送出（連同因斷線失敗的文字）。Status、Priority、Phase、日期維持全站現有行為：照常嘗試、失敗回滾、toast 與 Retry。設計文件 Q9 建議離線時停用屬性晶片，這次沒有採用。
- **理由**：文字是使用者的勞動成果，值得保留；屬性重選只要一下，而且 List、Board 也是同樣行為，只在 Modal 停用反而不一致。全站離線佇列仍然不做（D14）。

## D31 — Modal 的日期：Manual 衝突改由橫幅提示，日期變更提供 Undo

- **決定**：`source: 'modal'` 時 planner 不再出 Manual 衝突 toast，改由 Modal 內即時的 ConflictBanner 告知；Auto 預覽與已完成任務略過的提示不變。每次日期寫入出一個可 Undo 的 toast（沿用 `dateUndo`，含 stale 檢查與同任務連續修改合併）。開始日不能選在截止日之後（與 List 相同），設計文件 Q8 的「自動平移截止日」沒有做。
- **理由**：每選一次日期就存，先改開始再改截止時，中間狀態會閃出一則馬上過時的衝突警告。沒有 Cancel 之後，日期又可能連帶移動其他任務，需要可靠的撤銷。
- **取捨**：要把兩個日期都往後移，得先改截止日。

## D32 — 從子任務離開時回到父任務

- **決定**：子任務是從父任務的 Modal 開啟時（history state 記錄來源），Esc、X、Done、遮罩、⌘↵ 都回到父任務；再關一次才離開 Modal。直接開啟的子任務（列表、深層連結）沒有父任務可回，照常關閉。從依賴晶片等其他路徑開啟的任務也照常關閉。
- **理由**：ux-audit X-9。使用者是從父任務走進來的，應該走回去；但不該把使用者帶去一個從沒看過的父任務。

## D33 — 網站平台改用 Vercel，以 Preview 驗收每次修改

- **決定**：正式部署從 Cloudflare 改為 Vercel，程式碼放 GitHub Private。每個 PR 有 Preview（連 Staging），合併到 `master` 才部署正式站（連 Production）。安全標頭從 `public/_headers` 移到 `vercel.json`，移除 `wrangler.jsonc`，不部署獨立的 Staging 網站。
- **理由**：使用者要能用預覽網址驗收每次修改，再決定是否發布。Vercel 的 PR Preview 不用額外設定就符合這個流程。前端是靜態 SPA，只換設定，不需重構。
- **防護**：`src/data/supabaseProjects.ts` 在每次建置與啟動時檢查專案：Preview 只能連 Staging，Production 不能連 Staging 也不能沒有設定（否則會靜默變成本機模式），本機不能連 Production。私有 repo 在免費 GitHub 方案沒有分支保護，所以合併的關卡是 `CLAUDE.md` 的規則與 `.claude/settings.json` 的確認提示。
- **取捨**：`/assets/` 不走 SPA fallback，缺少的檔案回 404 而不是 HTML，避免把 HTML 當成永久快取的腳本。舊分頁載入已不存在的 chunk 時，由 `RouteErrorBoundary` 處理。Hobby 的 Instant Rollback 只能回到上一個部署。

## D34 — 失敗的寫入只在存好、被取代或證實已存時結束；無關的成功不再清除它

- **背景**：production-readiness §8 的 F2。`onWriteSucceeded()` 把序號較早的失敗全部移出 Retry 清單並清掉 `lastError`：A 存失敗後，B 的無關修改一成功，側邊欄就顯示 Saved，關閉分頁也不再提醒，但 A 從未存進資料庫（只剩 toast 上的 Retry）。另外 refresh 證實「部分」失敗其實已存時，若被撤回的剛好是最新那筆，`lastError` 會變成 null 而 `canRetry` 仍是 true，側邊欄同樣落到 Saved；載入失敗再成功後，`canRetry` 也被直接設成 false。
- **決定**：一筆可重試的失敗只在三種情況結束：Retry 存好；被較新的修改取代（同一欄位、整個實體，或使用者繼續編輯一個刪除失敗、已被復原的實體）；refresh 顯示伺服器其實已存（回應遺失）。其他寫入成功不影響它。`lastError` 永遠是尚待 Retry 的最新失敗；伺服器拒絕的寫入（重送也會失敗）與載入錯誤，仍由下一次成功或 refresh 清除。側邊欄只要 `canRetry` 為真就顯示 Couldn't save，不再同時依賴 `lastError`。
- **理由**：Saved 只能代表「沒有已知未存的變更」。舊規則原本是為了避免 Retry 用舊值覆蓋新修改，但這件事已由「較新的修改取代舊失敗」處理，不需要靠清除所有失敗。新增的「編輯刪除失敗的實體會撤回刪除」補上舊規則順帶擋掉的情況：重送刪除會丟掉使用者之後的修改。
- **取捨**：失敗的提示會一直留到使用者 Retry 或改掉那個欄位，不會因為之後做了別的事就自己消失。側邊欄的 Retry 會依原順序重送所有尚未解決的失敗，遇到再次失敗就停下，其餘保留。Retry 仍只存在記憶體（D28），重新整理就消失；關閉分頁前的提示（D14）現在也涵蓋這些失敗。

## D35 — 啟動時連不到伺服器不等於登出：新增 `unreachable` 狀態

- **背景**：production-readiness §8 的 F3。access token 過期（例如筆電睡了一晚）且離線、逾時或遇到 502/503/504 時，supabase-js（auth-js 2.118）會保留 storage 裡的 session，但 `getSession()` 回傳「沒有 session＋錯誤」，`INITIAL_SESSION` 事件也以 null 發出。Auth store 把任何讀取失敗都當成登出，所以使用者被帶到登入頁，而且離線時也無法登入。
- **決定**：只有伺服器明確拒絕（refresh token 失效等，此時 supabase-js 也會刪除 session 並發出 `SIGNED_OUT`）才算登出。連不到伺服器時 auth 狀態為 `unreachable`：不載入、不清除任何資料，`AuthGate` 與 `/login` 顯示「Can't reach Cairn」與 Try again；瀏覽器回到線上時自動再試一次，沒有計時重試。supabase-js 自己續期成功（`TOKEN_REFRESHED`）就直接進入。已登入後的網路失敗維持原樣（不改狀態）。使用者主動登出時，即使連不到伺服器，這台裝置仍登出。
- **理由**：網路問題不該被當成帳號問題；顯示登入頁會讓人以為 session 沒了，離線時也登入不了。只多一個狀態，不做離線編輯，資料仍要等 session 確認後才載入，所以不會讓未驗證的 session 讀到資料（anon 對資料表沒有權限，RLS 照常）。
- **取捨**：supabase-js 會先以退避重試約 30 秒（期間是載入畫面），之後才顯示這個畫面；失敗後有 60 秒冷卻，冷卻內按 Try again 會直接得到同樣的失敗。連線恢復後，App 最多約 60–90 秒會由 supabase-js 的自動續期接回，不需重新整理（不用重新整理當作 Try again，因為離線時重新整理會讓整個頁面載入失敗）。伺服器長時間不回應時，使用者會停在這個畫面，必須等連線恢復；畫面上不提供「改用別的帳號登入」，因為那同樣需要伺服器。草稿副本（D29）在這段期間保留，同一帳號恢復後找回。

## D36 — JSON 備份從伺服器確認的資料產生

- **背景**：Settings → Data → Export JSON backup 原本直接從畫面上的 store 狀態產生檔案。寫入進行中時，檔案可能含尚未確認的樂觀更新；有失敗寫入等待 Retry、或有未存的任務文字時，使用者會以為最新修改已在備份裡（失敗的修改其實已回滾、不在檔案中），卻沒有任何提示；另一台裝置的更新還沒刷新到此頁時，檔案也不是雲端最新狀態。備份是 Supabase Free 沒有自動備份下唯一的保險，不該有這種落差。
- **決定**：新增 `exportSavedBackup()`：先等 `sync.pending` 歸零（最多 15 秒，逾時回傳失敗），再經由 store 既有的 FIFO 佇列重新讀取 `loadWorkspace()` 並用該快照產生檔案，所以包含已送出的寫入，也包含其他裝置的新資料。讀取失敗，或讀取途中 session 改變（登出、換帳號），都回傳失敗、不下載任何檔案；這個 action 不修改 store 資料、不動同步狀態、不出 toast。檔案組裝抽成純函式 `backupFrom`，與原本的 `exportBackup()` 共用，JSON 格式與排序不變。Settings 的按鈕改用它；讀取完成後（此時進行中的寫入都已有結果，包括按下按鈕時剛送出的文字），若有失敗寫入等待 Retry 或有未存文字，先詢問「Some changes aren't saved」，確認後才下載。正常情況不多一步。Local mode 走同一條路（讀 localStorage 的真實內容）。
- **時間點**：檔案的 `exportedAt` 是伺服器讀取**開始**的時刻。在那之前、在此分頁做的修改都在檔案中（排在讀取之前）；之後做的修改排在讀取後面，照常存好，但不在這個檔案中。成功提示會寫明「saved data as of 時間」，若在那之後此分頁又有修改，加註「Changes made after that aren’t included.」；確認對話框也寫明時間。其他裝置在讀取之後的修改同樣不在檔案中，以時間點為準。
- **理由**：備份應該是「已經存好的資料」，而不是「畫面上看到的資料」。沿用寫入佇列的讀取順序（與 `load()` 相同），不需要新的資料層介面或資料庫變更。
- **取捨**：匯出多一次網路讀取，離線時無法匯出（以錯誤說明，不產生可能不完整的檔案）。若寫入在 15 秒內沒完成就失敗，使用者需稍後再試。`exportBackup()` 保留給測試與其他同步用途，不再用於下載。失敗的寫入不會出現在備份中，這是刻意的：對話框只負責讓使用者知道，不會把未確認的資料寫進檔案。

## D37 — 新階段預設用不同顏色：由畫面建議，資料層語意不變

- **決定**：新增階段的兩個入口（Add phase 對話框、List 的 inline Add phase）會以 `suggestPhaseColor(phases, projectColor)`（`src/domain/phaseColors.ts`）算出顏色，明確傳給 `createPhase`。規則：以「實際顯示的顏色」計數（`null` 算專案色，專案色是 red 時不佔用任何階段色）；排除最後一個階段（`sortOrder` 最大）顯示的顏色，使相鄰階段不同色；在其餘顏色中取用得最少的，同數量依 blue、violet、pink、orange、yellow、green、teal、gray 的順序。沒有隨機；空專案為 blue。對話框在開啟時算一次作為預選，使用者可改選，或選 "Use project color" 存成 `null`。
- **資料層不變**：`NewPhaseInput.color` 省略或 `null` 仍是沿用專案色（備份匯入、測試與 `createPhase` 的其他呼叫端不受影響）；既有階段不改，沒有 migration。失敗重試重送同一份 input，顏色不變。
- **取捨**：階段色不隨之後的刪除、搬移或改色重新分配，只在新增當下決定；刪掉中間的階段後，之後新增的顏色可能與較早的階段相同，屬於預期。新階段一律帶顏色，所以雲端寫入會送出 `color` 欄位（D25 的「無顏色時不送」只對 `null` 成立），資料庫需要已套用階段顏色的 migration。

## D38 — My Tasks 的 Today 也列出「今天正在進行」的任務，但到期日分類不變

- **決定**：My Tasks → Today 顯示兩組（皆為未完成、未封存專案，子任務依自己的日期判斷）。**Due today**：`dueDate === today`（開始日不影響）。**Scheduled today**：同時有開始日與到期日，且 `startDate <= today < dueDate`（兩端含，到期日當天已屬第一組，所以用 `<`）。只有開始日、沒有日期、開始日在未來、已逾期（即使開始日已過）的任務都不列入。判斷放在 `src/domain/buckets.ts` 的 `isScheduledToday()`，`myTasks()` 多回傳 `scheduledToday`（排序同其他清單：到期日、優先度、專案與位置）。Today 分頁的數字 = 兩組相加（兩組互斥，所以等於畫面上的列數）。
- **為什麼不動 `dueBucket()`**：`dueBucket` / `bucketOf` 仍是「只看到期日」的分類，Upcoming、Overdue、Overview 的 Due soon、側邊欄徽章與 All 分頁的分組都用它，所以這些數字的意義不變。`buckets.today` 仍是「今天到期」，Overview 與 `overviewMetrics` 因此不受影響。
- **Due soon 計數修正**：`?due=soon` 篩選列原本用 `counts.today + counts.upcoming`；Today 數字變成聯集後這會多算只在進行中的任務。改用 `counts.dueSoon`（= `buckets.today + buckets.upcoming`），與 Overview 的 Due soon 一致。
- **取捨**：一個任務可以同時出現在 Today（Scheduled today）與 Upcoming（它的到期日在 7 天內）。這是刻意的：兩個分頁回答不同問題（今天要做什麼／什麼快到期），各自的數字只算自己的清單。側邊欄徽章仍是「今天到期 + 逾期」，不包含進行中的任務。

## D39 — Gantt 任務留在自己的階段；Unscheduled 改為篩選

- **決定**：Gantt 的列順序完全依專案大綱（階段 → 任務 → 子任務 → 該群組的里程碑）。沒有日期的任務不再被搬到底部的 Unscheduled 群組，留在原階段（或 No phase），保留可拖曳的空白列（拖過去或雙擊即排程）。不改任何任務的 phaseId、sortOrder 或日期。群組標題的數字是該群組所有任務（含子任務）。
- **篩選**：工具列的 `Unscheduled N` 是切換鈕（`aria-pressed`），預設關閉。「未排程」只指 `taskSpan(task).kind === 'unscheduled'`（開始與到期都空）；只有開始或只有到期的任務不算。N 是整個專案這類任務的數量（頂層與子任務分開計，不含里程碑），不受收合與篩選影響；N 為 0 時只有在篩選開啟時才顯示按鈕，確保一定關得掉。
- **篩選時的列**：頂層任務本身未排程，顯示它與它「未排程」的子任務（已排程的子任務隱藏）；任務本身已排程但有未排程子任務，顯示為 context 列（`TaskRow.context`，字色較淡，附 "has dates, shown for its subtasks" 的提示），不計入數字，仍可開啟與拖曳。沒有符合項目的階段不顯示標題；里程碑不顯示；群組標題的數字只算符合的任務。括號（rollup / subtaskRollup）仍由真實的子任務計算，所以畫面與資料一致。
- **暫時狀態**：篩選是 `GanttView` 的 `useState`，不存偏好、不進資料庫，換專案就重置。篩選期間用另一組暫時的收合集合（一開始是空的，所有符合項目都看得到），展開收合只改這一組，關掉篩選就丟掉；已儲存的收合偏好完全不動。開啟時記住捲動位置並回到最上方（水平位置不變），關閉時還原。篩選中任務被排程而消失時，焦點移到切換鈕，不會落在 `<body>`。`revealTask`（例如衝突的後繼任務）找不到列時先關閉篩選再定位。
- **取捨**：所有顯示都來自同一個列模型（`buildGanttRows(outline, collapsed, { unscheduledOnly })`），索引、虛擬捲動、連線與拖曳都用篩選後的模型，不用 CSS 隱藏。「本身沒有日期、但子任務有日期」的父任務也算未排程（它的括號仍畫出）。Timeline 另有自己的「Unscheduled」概念（整個專案都沒日期），不受影響。

## D40 — Gantt 的任務清單（outline 窗格）可以隱藏，狀態只存在本機

- **決定**：Gantt 圖表表頭上的圖示按鈕（`PanelLeftClose` / `PanelLeftOpen`，名稱與提示為 "Hide task list" / "Show task list"，沒有快捷鍵）隱藏或顯示整個 outline 窗格（階段、任務、子任務、里程碑欄），讓時間軸使用全部寬度。預設顯示。狀態是**全域**的（不分專案）、只存在這台裝置的 localStorage（`cairn:gantt-outline-collapsed`，只有 `true` 代表隱藏，其他任何值都當作顯示），不同步、不進資料庫、沒有 migration。只影響專案 Gantt：跨專案的 Timeline 共用 `usePaneWidth`、`PaneResizer` 與 `TimeHeader`，但不傳任何新的 props，畫面與行為完全不變。
- **按鈕位置**：開關跟著它控制的東西，不放在工具列（工具列的按鈕管的是整個圖表，不是其中一欄）。顯示時，按鈕在 outline 窗格表頭的**上層**（24px）右側，靠近分隔線；"Task" / "Due" 仍在下層，表頭總高 48px 不變。隱藏時，同樣大小與樣式的按鈕在時間軸表頭的**左上角**，永遠看得到（不是 hover 才出現）。它放在一塊 32px 寬、只佔上層的 sticky 角落（`left: 0`、表頭底色、與 `aria-hidden` 的時間軸分開，螢幕閱讀器讀得到），所以不蓋住月份標籤、日期標籤與 Today 標籤；下層與格線完全不動，時間軸其餘部分不被遮住。黏在左緣的月份標籤，`left` 改成 `max(窗格寬度, 角落寬度)`，隱藏時停在角落右邊。按鈕平常安靜（`text-fg-tertiary`、無邊框、無底色），hover 才有淡底（`hover:bg-hover`），焦點環用 `insetFocus`（表頭會裁切外擴的環）。切換後焦點移到另一顆按鈕（兩顆按鈕各自隨狀態被移除，不能讓焦點落到 `<body>`）；焦點原本在 outline 裡面時也一樣。
- **實作方式（有效寬度）**：`GanttChart` 只算一個 `paneWidth`，之後所有用到窗格寬度的地方（幾何與可視寬度、`latest.current`、捲動與 Today 的計算、拖曳取樣與自動捲動的左緣、`keepFocusVisible`、連線草稿座標、提示浮層位置、時間軸表頭、格線、今天線、連線層、`GanttRowView`）都用這個值，不加個別例外。靜止時 `paneWidth` 是目標寬度（隱藏為 0，顯示為儲存的寬度）；寬度 0 且沒有在動時，`LeftCell` 與窗格表頭直接不渲染（不是 0 寬的盒子），所以隱藏後 Tab 不會停在看不見的按鈕上；動畫中與隱藏時也不渲染 `PaneResizer`。儲存的窗格寬度完全不動（從不寫入 0），再顯示時回到原本的寬度。
- **動畫**：200ms（與 `--duration-slow` 同值），`cubic-bezier(0.2, 0, 0, 1)`（乾脆的 ease-out，沒有回彈、沒有透明度變化），不加任何相依套件。做法是**讓有效寬度本身變動**，而不是只對 outline 做 transform 讓時間軸跳一下：`paneWidth = animatedPaneWidth ?? 目標寬度`，`animatedPaneWidth` 由 `requestAnimationFrame` 逐格設定（`flushSync`，寬度與捲動位置在同一格提交）。格線、長條、表頭、今天線、連線與邊緣因此每一格都在同一個寬度上，不需要對每個元件做特例。列模型不依賴 `paneWidth`，不會每格重算。每格只重新渲染可視列（虛擬捲動把它控制在約 40 列）。純計算（貝茲曲線、`paneWidthAt`、`anchoredPaneScroll`）在 `model/paneAnimation.ts`。
- **窗格內容**：動畫期間，outline 的每個儲存格（`LeftCell`、表頭的窗格）是一個寬度等於目前 `paneWidth`、`overflow: hidden` 的外盒，內容維持完整的儲存寬度，以 `translateX(目前寬度 − 儲存寬度)` 滑動：隱藏時往左滑出、顯示時從左滑入，被外盒平順裁掉。標題不會每格重新截斷，Due 欄貼著窗格的邊緣滑動而不是慢慢爬。Gantt 永遠用這兩層（靜止時 `transform` 為空），所以動畫開始或結束時不會重新掛載按鈕。Timeline 不傳 `paneFullWidth`，仍是單層。動畫期間窗格儲存格是 `inert`（Tab 與滑鼠都略過）。
- **捲動錨定**：畫面上的日期與長條在整個動畫中位置不動。每一格用**絕對**公式 `scrollLeft = 起點 scrollLeft − (起點寬度 − 目前寬度)`（從動畫開始時的值算，不累加增量，所以四捨五入不會漂移），在寬度改變的同一個 layout effect 內套用（沒有閃動）；最後一格直接落在目標寬度與其精確的 `scrollLeft`。隱藏時若 `scrollLeft` 不夠（左邊還沒有那麼多天），開始前先用既有的 `grow('start')` 擴大範圍，不另建機制，擴大造成的原點位移會把起點 `scrollLeft` 一併平移（re-base），使用者在動畫中滾輪捲動、Today 的平滑捲動、切換 Day / Week / Month 也一樣（但瀏覽器因內容縮小而夾住 `scrollLeft` 不算使用者捲動）。時間範圍用 `min(目前寬度, 目標寬度)` 計算 `minDays`，動畫開始時只擴大一次，不會每格變動；`minDays` 只影響範圍的**終點**，原點不會因此移動。
- **連按與進行中的操作**：動畫中再按一次，從**目前**寬度與目前的 `scrollLeft` 反向（不從終點重新開始，不會卡在中間寬度），連按 5 次仍會精確落在 0 或儲存寬度。移動、調整、畫線或繪製日期進行中按下按鈕，先走 Esc 的取消路徑（`endInteraction(true)`），不會因此改到日期，再切換。動畫進行中，新的長條／畫線區／連線把手的 pointer-down、雙擊畫日期與鍵盤微調（Alt+方向鍵）都被忽略（天數還在滑動，座標不可靠），動畫結束後恢復；Enter 開啟任務不受影響。
- **減少動態（prefers-reduced-motion）**：直接切換，沒有中間狀態。全站的減少動態規則會給每個元素 0.01ms 的 transition，導致同一個工作階段內讀到的寬度仍是舊值（`scrollWidth`、捲動上限與「接近範圍終點」的判斷都會錯，甚至造成範圍無限擴大），所以 layout effect 開頭在此模式下先 `finish()` 圖表內執行中的 CSS transition。
- **測試用的狀態**：圖表區域帶有 `data-outline`（`shown` / `hiding` / `hidden` / `showing`）與 `data-pane-width`（目前寬度）。測試用 `data-outline` 等待完成，不用 sleep。
- **自動捲動（Issue #18）**：規則沒有改，只是邊緣由有效寬度算出：隱藏時左側的自動捲動區就是捲動容器的左緣。
- **取捨**：不做快捷鍵、不分專案記憶。移除工具列上的按鈕（第一版放在那裡），避免兩處重複；改放表頭，代價是表頭上層多一顆按鈕與一塊隱藏時的左上角。每格動畫都要重新排版整個圖表，所以成本與可視列數成正比而不是與任務總數成正比：在 650 個任務的專案以 GPU 繪製的 Chrome 量測，每格約 4–7ms（render、commit 與 layout effect），穩定 60fps；無 GPU 的 headless 軟體繪製會因光柵化而掉格，那是環境限制，不代表真實瀏覽器。窄視窗（860px）時按鈕在表頭內，與工具列分頁無關，不會擠壓。

## D41 — List 的 ↑ / ↓ 只移動焦點，用既有的按鈕當停點

- **決定**：List 裡焦點在「導航停點」上時，↑ / ↓ 依畫面順序移到上一個或下一個可見項目，可跨階段，到第一項或最後一項就停（不循環）。停點是既有的按鈕：階段標題的收合按鈕（含 No phase）、任務與子任務的標題、里程碑列，以 `data-list-nav` 標記，並帶 `data-focus-key`（`list:task:<id>` 等）。Enter 沿用按鈕原本的動作（收合／展開階段、開 Task Modal、開里程碑對話框），不新增 Delete、Space 或其他快捷操作。移動焦點不選取任務、不寫入任何資料。
- **順序來源**：按鍵當下從 DOM 依序取 `[data-list-nav]`。收合的階段、未展開的子任務本來就不渲染，所以自然被跳過，也不會自動展開；「Add task」「Add phase」等輸入列沒有標記，不算停點。不另建列模型、不對資料做計算，每次按鍵只讀一次 DOM。
- **事件**：只有一個 `onKeyDown`，掛在 List 的捲動容器上，不註冊全域快捷鍵，每列也不各自綁定。只在以下全部成立時處理（純函式 `navStep`）：按鍵是 ↑ / ↓、沒有修飾鍵、事件尚未被處理（Radix 的選單觸發器用 ↓ 開選單時會 `preventDefault`）、不在 IME 組字中（`isImeKeyEvent`：`isComposing` 或 keyCode 229）、**事件目標本身就是停點**（輸入框、選單項目、popover、拖曳手把、列內其他控制項都不是），不在可編輯元素或開啟中的 overlay 內，而且沒有任何拖曳在進行。Radix 的 portal 事件會沿 React 樹冒泡到容器，因為目標不是停點而被忽略。處理時一律 `preventDefault`（到頭尾時也是），避免容器自己捲動。
- **與 dnd-kit 鍵盤拖曳**：拖曳由拖曳手把開始，期間焦點留在手把上，目標不是停點；另外也檢查拖曳狀態（`dnd.drag !== null`，經 ref 讀取），所以不依賴事件監聽的先後順序。dnd-kit 的感應器、座標計算與排序規則都沒有修改。
- **自動捲動**：以 `focus({ preventScroll: true })` 加自訂的 `revealListItem`：只捲動剛好讓該列露出所需的距離，上緣扣掉 sticky 欄位標頭，列在階段內時再扣掉該階段的 sticky 標題（原生 `scrollIntoView` 不考慮這兩者）。不用平滑捲動，按住方向鍵也不會延遲累積。
- **焦點恢復**：記住目前的停點（焦點在列內其他控制項時，記住該列的停點），焦點進入從 List 打開的 dialog、選單或 popover 時保留記憶，焦點移到其他地方就忘掉。停點從 DOM 消失時（刪除、移到別的階段、收合、同步更新），在每次渲染後檢查：若焦點掉到 `<body>`，移到同一個 key 重新渲染的元素，否則移到補位的項目（原本的下一項），最後一項被刪就移到新的最後一項（`restoreIndex`）。Task Modal 關閉時若開啟它的任務已不存在，`returnFocusAfterClose` 會落到 `#main`，List 收到這個焦點時也照上述規則移回清單。從 ⋯ 選單的「Delete task…」刪除時，確認對話框關閉後原本的 ⋯ 按鈕已隨列消失，焦點會直接掉到 `<body>`、List 也不會再渲染；被移除的焦點元素會觸發沒有 `relatedTarget` 的 `focusout`，List 在下一個 animation frame 檢查焦點是否在 `<body>`，是的話照同樣規則移回。
- **取捨**：不做 roving tabindex 或 grid 鍵盤框架，Tab 停點與原本完全相同（每列的標題原本就是可 Tab 的按鈕），代價是 Tab 仍會經過每列的控制項。方向鍵只從停點本身生效，焦點在狀態、優先度、日期或 ⋯ 按鈕上時不換列，以免與這些控制項原有的鍵盤行為衝突。不新增偏好設定、不動資料庫、沒有 migration。

## D42 — Gantt 的 outline 每列底部加一條低對比分隔線，只在 Gantt

- **決定**：Gantt 左側 outline 的每一列（階段標題、No phase 標題、任務、子任務、里程碑）底部有一條 1px、顏色為 `--border-subtle` 的水平線，與 List 的 `rowDivider` 同一個 token，深色模式跟著 token 變。右側時間軸的列、長條、日期格線、跨專案的 Timeline 頁與 List 都不變。列高仍是 32px，不加任何 padding 或 margin，文字、圖示、狀態與 Due 的位置不變。
- **畫法**：outline 儲存格的外層裁切盒（sticky、寬度等於目前可見的 `paneWidth`、`overflow: hidden`）帶一個絕對定位的 `::after`（`bottom: 0`、`left/right: 0`、`height: 1px`、`pointer-events: none`），並標上 `data-outline-divider` 供測試使用。不用 `box-shadow`：選取狀態已經用 `inset` 陰影畫左側 2px 的 accent，兩個陰影 class 會互相覆蓋；也不能畫在外層盒本身，因為內層內容的背景不透明，會把它蓋住。`::after` 是外層盒的最後一個子層，所以畫在內容的背景之上（hover 與選取的底色都在背景層），但不接收滑鼠事件。列內的按鈕都比 32px 矮且垂直置中，碰不到底部的線，焦點環（`insetFocus`）不會被蓋到。
- **選取列**：線從 2px 開始（`left: 2px`），讓左側 accent 保持完整的 32px 高。
- **只在 Gantt**：只有外層裁切盒有這條線，它只存在於 `OutlineCell` 的 Gantt 分支（有 `paneFullWidth` 時）。Timeline 頁共用 `GanttRowView` 但不傳 `paneFullWidth`，所以完全不變，不需要新增 prop。
- **隱藏／顯示與調整寬度**：外層盒就是可見的窗格寬度，所以 200ms 動畫中線條每一格都跟著寬度收合或展開，不需要另外計算；隱藏後 `LeftCell` 不渲染，線條也一起消失。拖曳窗格分隔線改變寬度時同理。
- **階段標題**：階段標題本身有 `bg-muted` 底色，上一列的線與標題的底色交界在同一條邊上，看起來是一條邊，不是兩條。標題的線與其他列相同，不加粗也不加深。
- **取捨**：最後一列下方也有一條線（與 List 相同），之後的空白區不畫。不做斑馬紋，也不在時間軸上加列線，以免與日期格線和長條競爭。不動資料庫、沒有 migration。

## D43 — 對外品牌更名為 Lenva，內部識別保留 cairn

- **背景**：擁有者決定把產品名稱從 Cairn 改為 **Lenva**（源自 Lean：去除不必要的複雜性），並選定新 Logo，原始圖檔放在專案根目錄 `logo/`。這是品牌識別更新，不是 UI 重新設計：功能、架構、design tokens、互動與資料相容性都不變。
- **名稱與文案**：一律寫作 **Lenva**。標語 **Less managing. More doing.** 取代 _Plan clearly. Work simply._，出現在原本放標語的位置（登入頁與 Can't reach 頁的副標、Overview 的歡迎空狀態、Settings → About）。產品描述 _Lenva is a lightweight, intuitive personal project manager designed to help you plan clearly and work with less friction._ 用於 `index.html` 的 meta description 與 README。文案集中在 `src/components/brand/brand.ts`（`BRAND_NAME`、`BRAND_TAGLINE`），`features/settings/about.ts` 從這裡取值；其他句子裡的名稱直接寫成文字。
- **Logo 素材**：`logo/` 有四張不透明背景的 PNG：深色底的完整版（`logo.png`）與只有圖形的版本（`logo3.png`），淺色底的完整版（`logo4.png`）與只有圖形的版本（`logo2.png`）。圖形只由直線與 45° 斜邊組成（一個底部右端斜切的「L」與右上的直角三角形），所以用原圖的抗鋸齒邊緣量出頂點後轉成 SVG，再點陣化與原圖逐像素比對（與 `logo3.png` 的 RMSE 約 5/255，差異只在邊緣抗鋸齒），沒有重新設計、拉伸或改比例。座標（高 80 單位）：L `M0 0H26.5V53.25H76L49.25 80H0Z`、三角形 `M38 0H76L38 38Z`。三角形右緣與 L 底部右端對齊、筆畫寬一致。原始 PNG 保留在 `logo/` 作為來源，不進入建置。
- **顏色**：L 用 `currentColor`；`tone="brand"` 時套 `text-fg`，因為原圖的 L 色（淺 `#25262C`／深 `#EEEEF3`）與 `--fg-primary`（`#242631`／`#e8e9f1`）幾乎相同。三角形用新增的 token `--brand-mark`，值取自原圖：淺色 `#7672c0`、深色 `#9894e2`。這是唯一新增的 token，既有的 accent 與其他 token 都沒改；原圖的紫色本來就與 accent（`#686ac3`／`#9093e8`）同一色系。`tone="mono"` 整個圖形都用 `currentColor`（只有載入畫面使用）。不使用 CSS filter 或 invert。
- **元件**：`LogoMark` 的 API（`size`、`tone`、`title`、`className`）不變，只換圖形；`viewBox` 為 `-2 0 80 80`，讓 76 × 80 的圖形置中在正方形內，`size` 仍是正方形邊長，圖形高度等於 `size`。品牌名稱用 UI 字型的即時文字，不用圖片字標，在任何尺寸都清晰。旁邊已有可見的「Lenva」時圖形 `aria-hidden`；單獨出現時（登入頁）`role="img"`、名稱 Lenva。
- **尺寸**：Sidebar 展開與收合都是 18px（原本 20／18；新圖形筆畫較粗，18px 與 15px 字標的比例較協調），Header 高度不變。登入頁 40px，不加底色方塊。Settings → About 18px。Overview 歡迎空狀態 24px（沿用空狀態的 tertiary 顏色，三角形保留品牌紫）。
- **Favicon**：`public/favicon.svg` 是 32 × 32、圓角 7 的深色底（`#18191d`，取自原圖深色版的背景），上面是淺色 L 與 `#9894e2` 三角形，約佔 69% 高度。深色底讓它在淺色與深色分頁列都清楚，16px 時仍能辨識 L 與三角形。只用 SVG，與之前相同；不加 PNG、apple-touch-icon 或 manifest（這次不引入 PWA）。
- **下載檔名**：新匯出的備份與 CSV 改為 `lenva-backup-YYYY-MM-DD.json`、`lenva-tasks-YYYY-MM-DD.csv`，本機資料無法讀取時的救援檔改為 `lenva-unreadable-data-…json`。匯入只看檔案內容，不看檔名，所以舊的 `cairn-backup-…json` 照樣可以匯入（Import 的說明寫「a Lenva or Cairn backup」）。
- **刻意保留的內部識別**：所有 `localStorage`／`sessionStorage` 鍵（`cairn:local:workspace:v1`、`cairn:ui-prefs`、`cairn:project-views`、`cairn:gantt-*`、`cairn:list:*`、`cairn:timeline-*`、`cairn:task-drafts:v1`、`cairn:last-backup`、`cairnTaskDepth` 等）、備份標頭 `app: 'cairn'` 與 `formatVersion`、`window.__cairnTest`、toast id、CSS keyframes 名稱、`[cairn]` console 前綴、`package.json` 的 `name`、`CAIRN_*` 環境變數、資料庫結構與 `verify.sql` 的檢查名稱、`index.html` 主題腳本（內容不變，CSP hash 不變）。理由：改名等於讓既有資料、偏好、草稿與備份失聯，或需要額外的搬遷程式，卻對使用者沒有任何好處。Supabase Auth 的 session 存在 supabase-js 預設的 `sb-<ref>-auth-token`，與品牌無關，所以更名不會登出。`src/test/brandCompat.test.ts` 列出這些鍵並確認 Cairn 時期的備份仍可讀取，之後若有人全域取代會先失敗。
- **沒有變更的基礎設施**：GitHub repository（`MrchenTB/cairn`）、正式站網址（`cairn-omega-blue.vercel.app`）、Vercel 專案、Supabase 專案與 ref、Auth redirect URL、環境變數、DNS、RLS、資料庫結構與 migration 都沒動。沒有新增 migration，也沒有新增服務或相依套件。
- **文件**：README、`docs/architecture.md`、`docs/deployment.md`、CLAUDE.md 改用 Lenva 並註明原名；`docs/design-research.md` 加一行說明後保留原文。歷史決策（D1 等）、稽核與報告維持當時的名稱，D1 加上指向本條的註記。
- **取捨**：品牌紫與介面 accent 並不完全相同（`#7672c0` vs `#686ac3`），差異很小、同一色系，這次不調整全站配色；要統一時另外決定。

## D44 — Overview 改為儀表板：摘要、洞察、行動三層，圖表用自製 SVG／CSS

- **決定**：Overview 分三層。摘要是四個數字；洞察是專案進度、任務狀態環形圖、逐日到期圖與專案時間軸；行動是到期任務清單與近期里程碑。完整報告與截圖見 [overview-dashboard-redesign.md](overview-dashboard-redesign.md)。
- **兩種分母並列，不混用**：專案進度沿用 `progressByProject`（只算葉節點），標示 _Parent tasks not counted_；環形圖用 `myTasks().all`（未封存專案的任何層級任務），標示 _Parent tasks included_。因此專案百分比無法由環形圖換算，這是刻意的。
- **到期圖只有單日共用刻度**：逾期跨越的期間長度不同，用數字按鈕呈現，不畫成長條。圖表計的是到期件數，不是工作量，介面不使用 Workload 一詞。
- **預設清單是 Needs attention（逾期＋今天到期）**：數量與側欄 My Tasks 徽章相同。沒有這類任務時改列未來 7 天（_Coming up_）。選日期或 Overdue 只改 Overview 內的清單，不寫入網址或偏好，換日後重設。
- **日期移到時間軸**：專案進度列不再顯示日期。時間軸的日期欄分辨使用者設定的到期日（_Due …_、實線與端點色塊）和推算範圍（_from tasks_、虛線）。六週內沒有排程的專案在 Overview 看不到日期，以一行數量說明，日期在 Projects 頁。
- **配色**：進度條一律用 `--accent`；狀態用 `--status-*`；專案色只用在色點、到期圖與時間軸，三處同一來源。To Do／In Progress／Done 在紅綠色盲模擬下相近（OKLab ΔE 約 6.5），九個專案色也無法全部兩兩分辨，所以每張圖都有間隙、圖示、文字圖例與 tooltip，不靠顏色單獨辨識。指到或聚焦圖例的專案時，其他專案淡化，可分辨同色專案。
- **新增 token**：只有 `--font-size-figure`／`--line-height-figure`（28／36px，`text-figure`），供大數字使用。沒有新增顏色，也沒有新增圖表套件。
- **小區段的畫法**：環形圖中不為零的狀態至少佔 2% 弧長才看得到，數字一律是真實值；不到 1% 顯示 `<1%`，未滿全部顯示 `>99%`。
- **不變**：domain 規則、資料層、路由、儲存鍵、資料庫。沒有 migration。
