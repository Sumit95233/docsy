import pandas as pd

from .theme_data import VERDICT_META, risk_level_info


def risk_gauge_spec(score: int, is_dark: bool) -> dict:
    """ECharts radial gauge for the 0-100 risk score."""
    level, color = risk_level_info(score, is_dark)
    track = "rgba(255,255,255,0.10)" if is_dark else "rgba(17,19,34,0.08)"
    sub_color = "#9499B8" if is_dark else "#5B6078"
    return {
        "tooltip": {"formatter": "{b}: {c}/100"},
        "series": [
            {
                "type": "gauge",
                "startAngle": 215,
                "endAngle": -35,
                "min": 0,
                "max": 100,
                "radius": "94%",
                "center": ["50%", "56%"],
                "progress": {"show": True, "width": 16, "roundCap": True, "itemStyle": {"color": color}},
                "axisLine": {"roundCap": True, "lineStyle": {"width": 16, "color": [[1, track]]}},
                "pointer": {"show": False},
                "axisTick": {"show": False},
                "splitLine": {"show": False},
                "axisLabel": {"show": False},
                "title": {
                    "show": True,
                    "offsetCenter": [0, "26%"],
                    "fontSize": 13,
                    "fontWeight": 600,
                    "color": sub_color,
                },
                "detail": {
                    "valueAnimation": True,
                    "fontSize": 42,
                    "fontWeight": 800,
                    "offsetCenter": [0, "-6%"],
                    "color": color,
                    "formatter": "{value}",
                },
                "data": [{"value": int(score), "name": level}],
            }
        ],
    }


def verdict_donut_spec(counts: dict[str, int], is_dark: bool) -> dict:
    """ECharts donut showing Risky / Caution / Safe / Not present distribution."""
    color_key = "color_dark" if is_dark else "color_light"
    data = [
        {
            "name": VERDICT_META[k]["label"],
            "value": int(counts.get(k, 0)),
            "itemStyle": {"color": VERDICT_META[k][color_key]},
        }
        for k in ("risky", "caution", "safe", "not_present")
        if counts.get(k, 0) > 0
    ]
    border_col = "#131524" if is_dark else "#FCFCFD"
    return {
        "tooltip": {"trigger": "item", "formatter": "{b}: {c} ({d}%)"},
        "legend": {"bottom": 0, "icon": "circle", "itemWidth": 10, "itemHeight": 10},
        "series": [
            {
                "name": "Verdicts",
                "type": "pie",
                "radius": ["52%", "76%"],
                "center": ["50%", "44%"],
                "padAngle": 3,
                "itemStyle": {"borderRadius": 6, "borderColor": border_col, "borderWidth": 2},
                "label": {"show": False},
                "emphasis": {
                    "label": {"show": True, "fontSize": 14, "fontWeight": 700, "formatter": "{c}\n{b}"}
                },
                "data": data,
            }
        ],
    }


def severity_stack_spec(items: list, is_dark: bool) -> dict:
    """ECharts horizontal stacked bar: how High / Medium / Low topics scored."""
    color_key = "color_dark" if is_dark else "color_light"
    rows = []
    for sev in ("low", "medium", "high"):
        subset = [i for i in items if i.severity == sev]
        rows.append(
            {
                "Severity": sev.capitalize(),
                "Risky": sum(1 for i in subset if i.verdict == "risky"),
                "Caution": sum(1 for i in subset if i.verdict == "caution"),
                "Safe": sum(1 for i in subset if i.verdict == "safe"),
                "Not present": sum(1 for i in subset if i.verdict == "not_present"),
            }
        )
    df = pd.DataFrame(rows)
    return {
        "tooltip": {"trigger": "axis", "axisPointer": {"type": "shadow"}},
        "legend": {"bottom": 0, "icon": "roundRect", "itemWidth": 10, "itemHeight": 10},
        "grid": {"left": 12, "right": 18, "top": 12, "bottom": 36, "containLabel": True},
        "dataset": {"source": df},
        "xAxis": {"type": "value", "minInterval": 1, "splitLine": {"lineStyle": {"type": "dashed", "opacity": 0.25}}},
        "yAxis": {"type": "category"},
        "series": [
            {
                "type": "bar",
                "stack": "total",
                "name": VERDICT_META[k]["label"],
                "encode": {"x": VERDICT_META[k]["label"], "y": "Severity"},
                "itemStyle": {"color": VERDICT_META[k][color_key], "borderRadius": 0},
                "barMaxWidth": 26,
            }
            for k in ("risky", "caution", "safe", "not_present")
        ],
    }


def section_density_spec(chunks: list) -> dict:
    """ECharts bar chart showing number of indexed clauses starting on each page."""
    counts: dict[int, int] = {}
    for c in chunks:
        counts[c.page_start] = counts.get(c.page_start, 0) + 1
    if not counts:
        return {}
    pages = list(range(1, max(counts) + 1))
    df = pd.DataFrame({"Page": [f"p.{p}" for p in pages], "Clauses": [counts.get(p, 0) for p in pages]})
    spec: dict = {
        "tooltip": {"trigger": "axis", "axisPointer": {"type": "shadow"}},
        "grid": {"left": 12, "right": 14, "top": 18, "bottom": 42 if len(pages) > 20 else 28, "containLabel": True},
        "dataset": {"source": df},
        "xAxis": {"type": "category", "axisLabel": {"interval": 0 if len(pages) <= 16 else "auto"}},
        "yAxis": {"type": "value", "minInterval": 1, "splitLine": {"lineStyle": {"type": "dashed", "opacity": 0.25}}},
        "series": [
            {
                "type": "bar",
                "name": "Clauses",
                "encode": {"x": "Page", "y": "Clauses"},
                "barMaxWidth": 34,
            }
        ],
    }
    if len(pages) > 20:
        spec["dataZoom"] = [{"type": "inside"}, {"type": "slider", "height": 18, "bottom": 6}]
    return spec


def benchmark_ablation_spec() -> dict:
    """ECharts grouped bar chart of DocSy's README retrieval ablation (n=38)."""
    df = pd.DataFrame(
        {
            "Method": ["Vector only", "BM25 only", "Hybrid (RRF)"],
            "hit@5": [0.92, 0.97, 1.00],
            "recall@5": [0.92, 0.97, 0.99],
            "MRR": [0.86, 0.90, 0.93],
        }
    )
    return {
        "tooltip": {"trigger": "axis", "axisPointer": {"type": "shadow"}, "valueFormatter": "%.2f"},
        "legend": {"bottom": 0, "icon": "circle", "itemWidth": 9, "itemHeight": 9},
        "grid": {"left": 10, "right": 12, "top": 16, "bottom": 36, "containLabel": True},
        "dataset": {"source": df},
        "xAxis": {"type": "category"},
        "yAxis": {
            "type": "value",
            "min": 0.80,
            "max": 1.02,
            "splitLine": {"lineStyle": {"type": "dashed", "opacity": 0.25}},
        },
        "series": [
            {"type": "bar", "name": metric, "encode": {"x": "Method", "y": metric}, "barMaxWidth": 26}
            for metric in ("hit@5", "recall@5", "MRR")
        ],
    }


def retrieval_scores_spec(trace: list[dict], is_dark: bool) -> dict:
    """ECharts bar chart comparing cosine similarity across top retrieved clauses."""
    rows = []
    for d in reversed(trace):
        c = d["chunk"]
        cid = c.clause_id or f"p{c.page_start}"
        rows.append(
            {
                "Clause": f"[{cid}] p.{c.page_start}",
                "Cosine": round(d["vector_score"] or 0.0, 3),
                "RRF (×100)": round((d["rrf_score"] or 0.0) * 100, 2),
            }
        )
    df = pd.DataFrame(rows)
    accent = "#6366F1" if is_dark else "#4F46E5"
    return {
        "tooltip": {"trigger": "axis", "axisPointer": {"type": "shadow"}},
        "grid": {"left": 8, "right": 20, "top": 10, "bottom": 24, "containLabel": True},
        "dataset": {"source": df},
        "xAxis": {"type": "value", "min": 0, "max": 1, "splitLine": {"lineStyle": {"type": "dashed", "opacity": 0.25}}},
        "yAxis": {"type": "category"},
        "series": [
            {
                "type": "bar",
                "name": "Cosine similarity",
                "encode": {"x": "Cosine", "y": "Clause"},
                "itemStyle": {"color": accent},
                "barMaxWidth": 22,
                "label": {"show": True, "position": "right", "formatter": "{@Cosine}"},
            }
        ],
    }
