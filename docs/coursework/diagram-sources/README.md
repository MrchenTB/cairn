# 課程作業圖表原始檔

系統分析與設計課程作業（[README](../../../README.md) 作業一、二，[hw3.md](../../../hw3.md)、[hw4.md](../../../hw4.md)）使用的圖表原始檔。

| 檔案                                              | 圖表                                                                | 工具     |
| ------------------------------------------------- | ------------------------------------------------------------------- | -------- |
| `schedule.py`                                     | 時程資料（活動、工期、前置、實際日期）與 CPM 計算；產生下面三個檔案 | Python 3 |
| `gantt.mmd`                                       | D01 甘特圖（由 `schedule.py` 產生）                                 | Mermaid  |
| `pert-cpm.dot`                                    | D02 PERT/CPM 網路圖（由 `schedule.py` 產生）                        | Graphviz |
| `cpm-result.md`                                   | 活動表與 CPM 計算結果（由 `schedule.py` 產生）                      | —        |
| `style.iuml`                                      | 所有 PlantUML 圖共用的樣式                                          | PlantUML |
| `use-case.puml`                                   | D03 使用案例圖                                                      | PlantUML |
| `class-diagram.puml`、`class-diagram-design.puml` | D04、D04b 類別圖                                                    | PlantUML |
| `uc0N-sequence.puml`、`uc0N-activity.puml`        | D05～D10 循序圖與活動圖                                             | PlantUML |

## 重新產生

修改時程時只改 `schedule.py` 的 `ACTIVITIES`，再執行：

```bash
python3 docs/coursework/diagram-sources/schedule.py      # 重算 CPM，更新 gantt.mmd、pert-cpm.dot、cpm-result.md
```

渲染（任選可用的工具）：

```bash
# PlantUML（需要 Java；類別圖與使用案例圖使用內建的 smetana 排版，不需要另外安裝 Graphviz）
java -jar plantuml.jar -charset UTF-8 -tsvg -o ../diagrams docs/coursework/diagram-sources/*.puml

# Mermaid
npx @mermaid-js/mermaid-cli -i docs/coursework/diagram-sources/gantt.mmd -o docs/coursework/diagrams/gantt.svg

# Graphviz
dot -Tsvg docs/coursework/diagram-sources/pert-cpm.dot -o docs/coursework/diagrams/pert-cpm.svg
```

本次輸出使用 PlantUML 1.2026.10、Mermaid 11（在 Chromium 中渲染）與 Graphviz（@hpcc-js/wasm-graphviz）。SVG 中的字型依序為 PingFang TC、Noto Sans TC、Microsoft JhengHei，在 macOS 與 Windows 都能顯示中文。`diagrams/png/` 的 PNG 是由 SVG 以 2 倍解析度轉出的。
