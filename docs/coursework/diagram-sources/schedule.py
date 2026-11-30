#!/usr/bin/env python3
"""
Lenva 專題時程的唯一資料來源（作業二）。

執行：python3 docs/coursework/diagram-sources/schedule.py
產出：
  diagram-sources/pert-cpm.dot   PERT/CPM（AON）圖的 Graphviz 原始檔
  diagram-sources/gantt.mmd      甘特圖的 Mermaid 原始檔
  diagram-sources/cpm-result.md  活動表與 CPM 計算表（README 引用的數字）

工期單位：日曆天（經過時間）。第 0 天 = 2026-11-01 的開始。
  EF = ES + Duration，LS = LF - Duration，Total Float = LS - ES
  活動佔用 [ES, EF) 的半開區間，因此日曆開始日 = 第 0 天 + ES，
  日曆結束日（含當天）= 第 0 天 + EF - 1，避免差一天。
"""
from __future__ import annotations

import datetime as dt
from pathlib import Path

HERE = Path(__file__).resolve().parent
DAY0 = dt.date(2026, 11, 1)

# id, 名稱, 圖上短名, 工期(天), 前置活動, 實際開始日, 日期依據, 佐證, 階段
ACTIVITIES = [
    ("A", "需求分析與產品規劃", "需求分析與產品規劃", 1, [], "2026-11-01", "估計",
     "PRD 早於 repository，沒有日期紀錄", "規劃與設計"),
    ("B", "系統架構與技術選型", "系統架構與技術選型", 1, ["A"], "2026-11-02", "紀錄",
     "f68615b（architecture.md、contracts）", "規劃與設計"),
    ("C", "UI/UX 研究與 Design System", "UI/UX 與設計系統", 1, ["A"], "2026-11-02", "推估",
     "design-research.md、tokens 於 11-03 10:22 提交（532b5c4）", "規劃與設計"),
    ("D", "資料庫與資料層設計", "資料庫與資料層設計", 1, ["B"], "2026-11-03", "紀錄",
     "532b5c4（schema、RLS、repository、store）", "規劃與設計"),
    ("E", "部署平台調查與部署文件", "部署平台調查", 1, ["B"], "2026-11-03", "紀錄",
     "532b5c4 platform-notes.md、eb99138 deployment.md", "規劃與設計"),
    ("F", "核心專案與任務功能", "核心專案與任務功能", 2, ["C", "D"], "2026-11-04", "推估",
     "11-03 起 WIP commit，11-06 9709fd5 完成；11-04、11-05 無 commit", "系統開發"),
    ("G", "Gantt 與排程功能", "Gantt 與排程功能", 2, ["C", "D"], "2026-11-04", "推估",
     "同上（Gantt、相依性、Manual/Auto 排程）", "系統開發"),
    ("H", "整合測試與介面迭代", "整合測試與介面迭代", 1, ["F", "G"], "2026-11-06", "紀錄",
     "9709fd5 1.0.0 QA、UX iteration 1–3、自動儲存（至 11-07 01:02）", "系統開發"),
    ("I", "雲端驗收與正式部署", "雲端驗收與正式部署", 1, ["E", "H"], "2026-11-07", "紀錄",
     "Staging 驗收、Vercel、PR #1（11-07 18:44 上線）", "上線與驗收"),
    ("J", "可靠性修正 F1–F5", "可靠性修正 F1–F5", 1, ["I"], "2026-11-09", "紀錄",
     "PR #4–#9", "維護與改善"),
    ("K", "UI/UX 改善第一、二階段", "UI/UX 改善 1–2", 1, ["I"], "2026-11-09", "紀錄",
     "PR #10–#15（UX-01/04/08/09）", "維護與改善"),
    ("L", "E2E 測試穩定性修正", "E2E 測試穩定性", 1, ["J"], "2026-11-10", "紀錄",
     "PR #17（Issue #16）", "維護與改善"),
    ("M", "UI/UX 改善第三階段", "UI/UX 改善 3", 2, ["K"], "2026-11-10", "紀錄",
     "PR #19、#21、#24（UX-02/05/03）", "維護與改善"),
    ("N", "品牌更新為 Lenva", "品牌更新 Lenva", 1, ["L", "M"], "2026-11-29", "紀錄",
     "PR #25（D43）", "品牌與成果"),
    ("O", "系統分析與設計文件", "系統分析與設計文件", 1, ["N"], "2026-11-30", "紀錄",
     "本作業（HW1–HW4）", "品牌與成果"),
]

MILESTONES = [
    # 名稱, 發生日（含當天，標在該日結束處）
    ("v1.0.0 功能完成", "2026-11-06"),
    ("正式上線", "2026-11-07"),
    ("Lenva 品牌上線", "2026-11-29"),
    ("作業文件完成", "2026-11-30"),
]


def day(n: int) -> dt.date:
    return DAY0 + dt.timedelta(days=n)


def fmt(d: dt.date) -> str:
    return f"{d.month:02d}-{d.day:02d}"


def cpm():
    acts = {a[0]: a for a in ACTIVITIES}
    order = [a[0] for a in ACTIVITIES]  # 已依前置關係排序
    es, ef = {}, {}
    for i in order:
        dur, preds = acts[i][3], acts[i][4]
        for p in preds:
            assert order.index(p) < order.index(i), f"{p} 必須排在 {i} 之前"
        es[i] = max((ef[p] for p in preds), default=0)
        ef[i] = es[i] + dur
    total = max(ef.values())
    succs = {i: [j for j in order if i in acts[j][4]] for i in order}
    ls, lf = {}, {}
    for i in reversed(order):
        lf[i] = min((ls[s] for s in succs[i]), default=total)
        ls[i] = lf[i] - acts[i][3]
    tf = {i: ls[i] - es[i] for i in order}
    return acts, order, es, ef, ls, lf, tf, succs, total


def critical_paths(order, acts, succs, tf):
    starts = [i for i in order if not acts[i][4] and tf[i] == 0]
    paths = []

    def walk(node, path):
        nxt = [s for s in succs[node] if tf[s] == 0]
        # 只沿著「零浮時且時間相接」的邊走
        if not nxt:
            paths.append(path)
            return
        for s in nxt:
            walk(s, path + [s])

    for s in starts:
        walk(s, [s])
    return paths


def check_actual(acts, order):
    """實際（重建）日期必須符合前置關係：開始日 >= 每個前置活動的結束日 + 1。"""
    problems = []
    for i in order:
        start = dt.date.fromisoformat(acts[i][5])
        for p in acts[i][4]:
            p_end = dt.date.fromisoformat(acts[p][5]) + dt.timedelta(days=acts[p][3] - 1)
            if start <= p_end:
                problems.append(f"{i} 開始於 {start}，但前置 {p} 到 {p_end} 才結束")
    return problems


def write_dot(acts, order, es, ef, ls, lf, tf, total):
    red, slate, ink = "#B5524E", "#56627A", "#2D3340"
    head_crit, head = "#F6E9E8", "#ECEEF5"
    lines = [
        "// 由 schedule.py 產生，請勿手動修改。",
        "digraph PERT {",
        '  graph [rankdir=TB, bgcolor="white", nodesep=0.55, ranksep=0.32, pad=0.3,',
        '         fontname="PingFang TC", splines=spline, newrank=true];',
        '  node  [shape=plain, fontname="PingFang TC", fontsize=11, fontcolor="%s"];' % ink,
        '  edge  [color="%s", penwidth=1.1, arrowsize=0.7];' % slate,
        f'  Start [shape=box, style="rounded,filled", fillcolor="{head}", color="{slate}",'
        f' width=1.7, height=0.5, fixedsize=true, label="開始 Start（第 0 天）"];',
        f'  Finish [shape=box, style="rounded,filled", fillcolor="{head}", color="{slate}",'
        f' width=1.9, height=0.5, fixedsize=true, label="結束 Finish（第 {total} 天）"];',
        # 圖例：說明節點各格的意義
        f'  Legend [label=<<TABLE BORDER="1" CELLBORDER="1" CELLSPACING="0" CELLPADDING="4" COLOR="{slate}">'
        f'<TR><TD WIDTH="62" FIXEDSIZE="TRUE" HEIGHT="22">ES</TD><TD WIDTH="62" FIXEDSIZE="TRUE" HEIGHT="22">工期</TD>'
        f'<TD WIDTH="62" FIXEDSIZE="TRUE" HEIGHT="22">EF</TD></TR>'
        f'<TR><TD COLSPAN="3" BGCOLOR="{head}" WIDTH="186" HEIGHT="30" FIXEDSIZE="TRUE"><B>ID</B>  活動名稱</TD></TR>'
        f'<TR><TD HEIGHT="22">LS</TD><TD>TF</TD><TD>LF</TD></TR>'
        f'<TR><TD COLSPAN="3" HEIGHT="26" WIDTH="186" FIXEDSIZE="TRUE">'
        f'<FONT COLOR="{red}">紅框、紅線 = 關鍵路徑</FONT></TD></TR>'
        f'<TR><TD COLSPAN="3" HEIGHT="34" WIDTH="186" FIXEDSIZE="TRUE">'
        f'<FONT POINT-SIZE="10">TF = 0 的活動；單位：天<BR/>第 0 天 = 11/01</FONT></TD></TR>'
        f'</TABLE>>];',
        '  { rank=same; Legend; Start; }',
        '  Legend -> Start [style=invis];',
    ]
    for i in order:
        a = acts[i]
        crit = tf[i] == 0
        border = red if crit else slate
        fill = head_crit if crit else head
        w = 62
        tf_cell = f'<B>{tf[i]}</B>' if crit else str(tf[i])
        label = (
            f'<<TABLE BORDER="1" CELLBORDER="1" CELLSPACING="0" CELLPADDING="4" COLOR="{border}">'
            f'<TR><TD WIDTH="{w}" HEIGHT="22" FIXEDSIZE="TRUE">ES {es[i]}</TD>'
            f'<TD WIDTH="{w}" HEIGHT="22" FIXEDSIZE="TRUE">{a[3]} 天</TD>'
            f'<TD WIDTH="{w}" HEIGHT="22" FIXEDSIZE="TRUE">EF {ef[i]}</TD></TR>'
            f'<TR><TD COLSPAN="3" BGCOLOR="{fill}" WIDTH="{3 * w}" HEIGHT="30" FIXEDSIZE="TRUE">'
            f'<B>{i}</B>  {a[2]}</TD></TR>'
            f'<TR><TD HEIGHT="22">LS {ls[i]}</TD><TD>TF {tf_cell}</TD><TD>LF {lf[i]}</TD></TR>'
            f'</TABLE>>'
        )
        lines.append(f"  {i} [label={label}];")

    def edge(u, v, crit):
        style = f' [color="{red}", penwidth=2.0]' if crit else ""
        lines.append(f"  {u} -> {v}{style};")

    for i in order:
        if not acts[i][4]:
            edge("Start", i, tf[i] == 0)
        for p in acts[i][4]:
            # 關鍵邊：兩端都零浮時，且前一個的 EF 等於後一個的 ES
            edge(p, i, tf[p] == 0 and tf[i] == 0 and ef[p] == es[i])
    ends = [i for i in order if not any(i in acts[j][4] for j in order)]
    for i in ends:
        edge(i, "Finish", tf[i] == 0)
    lines.append("}")
    (HERE / "pert-cpm.dot").write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_mermaid(acts, order, tf):
    out = [
        "%% 由 schedule.py 產生，請勿手動修改。",
        "%% 實際（依開發紀錄重建）的日期；crit = CPM 關鍵活動。",
        "gantt",
        "    title Lenva 專題時程（依開發紀錄重建，2026-11）",
        "    dateFormat YYYY-MM-DD",
        "    axisFormat %m/%d",
        "    tickInterval 2day",
        "    todayMarker off",
    ]
    section = None
    for i in order:
        a = acts[i]
        if a[8] != section:
            section = a[8]
            out.append(f"    section {section}")
        tags = ["crit"] if tf[i] == 0 else []
        if a[6] != "紀錄":
            tags.append("active")  # 以淺色區分「估計／推估」日期
        tag = (", ".join(tags) + ", ") if tags else ""
        out.append(f"    {i} {a[1]} :{tag}{i}, {a[5]}, {a[3]}d")
    out.append("    section 里程碑")
    for k, (name, date) in enumerate(MILESTONES, 1):
        at = dt.date.fromisoformat(date) + dt.timedelta(days=1)  # 標在當天結束處
        out.append(f"    {name}（{date[5:]}） :milestone, m{k}, {at.isoformat()}, 0d")
    (HERE / "gantt.mmd").write_text("\n".join(out) + "\n", encoding="utf-8")


def write_markdown(acts, order, es, ef, ls, lf, tf, total, paths):
    rows = ["### 活動資料表", "",
            "| 活動 ID | 工作名稱 | 工期（天） | 前置活動 |",
            "|---|---|---:|---|"]
    for i in order:
        a = acts[i]
        rows.append(f"| {i} | {a[1]} | {a[3]} | {'、'.join(a[4]) or '—'} |")
    rows += ["", "### CPM 計算結果", "",
             "| 活動 | 工期 | ES | EF | LS | LF | Total Float | 關鍵 | 理論日期（最早排程） | 實際日期（重建） | 日期依據 |",
             "|---|---:|---:|---:|---:|---:|---:|:---:|---|---|---|"]
    for i in order:
        a = acts[i]
        theo = f"{fmt(day(es[i]))}～{fmt(day(ef[i] - 1))}" if a[3] > 1 else fmt(day(es[i]))
        s = dt.date.fromisoformat(a[5])
        e = s + dt.timedelta(days=a[3] - 1)
        act = f"{fmt(s)}～{fmt(e)}" if a[3] > 1 else fmt(s)
        rows.append(
            f"| {i} | {a[3]} | {es[i]} | {ef[i]} | {ls[i]} | {lf[i]} | {tf[i]} | "
            f"{'●' if tf[i] == 0 else ''} | {theo} | {act} | {a[6]} |")
    rows += ["", f"專案總工期（理論）：{total} 天", ""]
    for p in paths:
        rows.append("關鍵路徑：" + " → ".join(p))
    (HERE / "cpm-result.md").write_text("\n".join(rows) + "\n", encoding="utf-8")


def main():
    acts, order, es, ef, ls, lf, tf, succs, total = cpm()
    problems = check_actual(acts, order)
    assert not problems, problems
    paths = critical_paths(order, acts, succs, tf)
    write_dot(acts, order, es, ef, ls, lf, tf, total)
    write_mermaid(acts, order, tf)
    write_markdown(acts, order, es, ef, ls, lf, tf, total, paths)
    print(f"total = {total} days")
    for i in order:
        print(f"{i}: ES={es[i]:2} EF={ef[i]:2} LS={ls[i]:2} LF={lf[i]:2} TF={tf[i]}")
    for p in paths:
        print("critical:", " -> ".join(p),
              "(length", sum(acts[x][3] for x in p), ")")
    print("actual dates respect dependencies: OK")


if __name__ == "__main__":
    main()
