import logging
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from prophet import Prophet

from db_reader import fetch_orders

logging.getLogger("cmdstanpy").setLevel(logging.WARNING)
logging.getLogger("prophet").setLevel(logging.WARNING)


class DemandLSTM(nn.Module):
    """Real PyTorch LSTM sequence model for daily order demand forecasting."""

    def __init__(self, input_size: int = 1, hidden_size: int = 24, num_layers: int = 1):
        super().__init__()
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
        )
        self.fc = nn.Linear(hidden_size, 1)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        out, _ = self.lstm(x)
        return self.fc(out[:, -1, :])


def _build_daily_series_from_orders(
    orders: List[Dict[str, Any]],
    service_type: Optional[str] = None,
    district: Optional[str] = None,
) -> Tuple[pd.DataFrame, List[Dict[str, Any]]]:
    filtered: List[Dict[str, Any]] = []
    for o in orders:
        if service_type and service_type != "all" and str(o.get("service_type") or "") != service_type:
            continue
        if district and district != "all":
            d_val = str(o.get("district") or "").lower()
            if district.lower() not in d_val:
                continue
        filtered.append(o)

    day_counts: Counter = Counter()
    for o in filtered:
        raw_dt = str(o.get("created_at") or "")
        try:
            dt = datetime.fromisoformat(raw_dt.replace("Z", "+00:00"))
            day_key = dt.date()
        except Exception:
            day_key = datetime.now(timezone.utc).date()
        day_counts[day_key] += max(1, int(o.get("worker_count") or 1) if o.get("order_mode") == "brigada" else 1)

    today = datetime.now(timezone.utc).date()
    if day_counts:
        min_day = min(day_counts.keys())
        max_day = max(max(day_counts.keys()), today)
        # Ensure at least a 21-day window ending at max_day so Prophet & LSTM have real temporal context
        start_day = min(min_day, max_day - timedelta(days=20))
    else:
        max_day = today
        start_day = today - timedelta(days=20)

    dates: List[pd.Timestamp] = []
    values: List[float] = []
    cur = start_day
    while cur <= max_day:
        dates.append(pd.Timestamp(cur))
        values.append(float(day_counts.get(cur, 0)))
        cur += timedelta(days=1)

    df = pd.DataFrame({"ds": dates, "y": values})
    return df, filtered


def _run_prophet_forecast(df: pd.DataFrame, horizon_days: int) -> List[Dict[str, Any]]:
    model = Prophet(
        daily_seasonality=False,
        weekly_seasonality=True,
        yearly_seasonality=False,
        changepoint_prior_scale=0.15,
        interval_width=0.80,
    )
    model.fit(df)
    future = model.make_future_dataframe(periods=horizon_days, freq="D", include_history=False)
    fcst = model.predict(future)

    out: List[Dict[str, Any]] = []
    for _, row in fcst.iterrows():
        yhat = max(0.0, float(row["yhat"]))
        lower = max(0.0, float(row["yhat_lower"]))
        upper = max(yhat, float(row["yhat_upper"]))
        out.append(
            {
                "date": pd.Timestamp(row["ds"]).strftime("%Y-%m-%d"),
                "prophet_yhat": round(yhat, 2),
                "prophet_lower": round(lower, 2),
                "prophet_upper": round(upper, 2),
            }
        )
    return out


def _run_lstm_forecast(
    series_values: np.ndarray,
    last_date: pd.Timestamp,
    horizon_days: int,
    seq_len: int = 7,
    epochs: int = 80,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    torch.manual_seed(42)
    vals = np.asarray(series_values, dtype=np.float32)
    max_val = float(np.max(vals)) if len(vals) > 0 else 1.0
    scale = max(1.0, max_val)
    norm = vals / scale

    effective_seq = min(seq_len, max(3, len(norm) - 2))
    X_list: List[np.ndarray] = []
    y_list: List[float] = []
    for i in range(len(norm) - effective_seq):
        X_list.append(norm[i : i + effective_seq])
        y_list.append(float(norm[i + effective_seq]))

    X_tensor = torch.tensor(np.array(X_list), dtype=torch.float32).unsqueeze(-1)
    y_tensor = torch.tensor(np.array(y_list), dtype=torch.float32).unsqueeze(-1)

    model = DemandLSTM(input_size=1, hidden_size=24, num_layers=1)
    optimizer = torch.optim.Adam(model.parameters(), lr=0.02)
    criterion = nn.MSELoss()

    initial_loss = 0.0
    final_loss = 0.0
    model.train()
    for ep in range(epochs):
        optimizer.zero_grad()
        out = model(X_tensor)
        loss = criterion(out, y_tensor)
        if ep == 0:
            initial_loss = float(loss.item())
        loss.backward()
        optimizer.step()
        final_loss = float(loss.item())

    model.eval()
    window = list(norm[-effective_seq:])
    preds: List[Dict[str, Any]] = []
    with torch.no_grad():
        for step in range(1, horizon_days + 1):
            inp = torch.tensor([window[-effective_seq:]], dtype=torch.float32).unsqueeze(-1)
            pred_norm = float(model(inp).item())
            pred_norm = max(0.0, min(2.0, pred_norm))
            window.append(pred_norm)
            pred_val = max(0.0, pred_norm * scale)
            d_str = (last_date + pd.Timedelta(days=step)).strftime("%Y-%m-%d")
            preds.append(
                {
                    "date": d_str,
                    "lstm_yhat": round(pred_val, 2),
                }
            )

    meta = {
        "engine": "PyTorch LSTM",
        "torch_version": torch.__version__,
        "architecture": "LSTM(1->24) + Linear(24->1)",
        "sequence_length": effective_seq,
        "epochs": epochs,
        "training_windows": len(X_list),
        "initial_mse_loss": round(initial_loss, 6),
        "final_mse_loss": round(final_loss, 6),
    }
    return preds, meta


def run_demand_forecast(
    horizon_days: int = 14,
    service_type: Optional[str] = None,
    district: Optional[str] = None,
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    horizon = max(3, min(30, int(horizon_days or 14)))
    orders = fetch_orders(db_path)
    df, filtered = _build_daily_series_from_orders(orders, service_type=service_type, district=district)

    prophet_points = _run_prophet_forecast(df, horizon)
    lstm_points, lstm_meta = _run_lstm_forecast(
        df["y"].to_numpy(dtype=np.float32),
        pd.Timestamp(df["ds"].iloc[-1]),
        horizon,
    )

    combined_forecast: List[Dict[str, Any]] = []
    for i in range(horizon):
        p = prophet_points[i]
        l = lstm_points[i]
        ensemble = round((p["prophet_yhat"] + l["lstm_yhat"]) / 2.0, 2)
        combined_forecast.append(
            {
                "date": p["date"],
                "prophet": p["prophet_yhat"],
                "prophet_lower": p["prophet_lower"],
                "prophet_upper": p["prophet_upper"],
                "lstm": l["lstm_yhat"],
                "ensemble": ensemble,
            }
        )

    history = [
        {"date": pd.Timestamp(r["ds"]).strftime("%Y-%m-%d"), "actual": round(float(r["y"]), 2)}
        for _, r in df.tail(21).iterrows()
    ]

    # Service-level and District-level demand shares scaled by combined horizon total
    total_horizon_demand = sum(pt["ensemble"] for pt in combined_forecast)
    by_service_counts = Counter(str(o.get("service_type") or "other") for o in orders)
    by_district_counts = Counter(str(o.get("district") or "Samarqand shahar") for o in orders)
    total_orders = max(1, len(orders))

    by_service_forecast = [
        {
            "service_type": srv,
            "historical_orders": cnt,
            "historical_count": cnt,
            "share_percent": round((cnt / total_orders) * 100.0, 1),
            "projected_demand": round((cnt / total_orders) * total_horizon_demand, 1),
            "forecast_next_period": round((cnt / total_orders) * total_horizon_demand, 1),
        }
        for srv, cnt in by_service_counts.most_common(10)
    ]

    by_district_forecast = [
        {
            "district": dist,
            "historical_orders": cnt,
            "historical_count": cnt,
            "share_percent": round((cnt / total_orders) * 100.0, 1),
            "projected_demand": round((cnt / total_orders) * total_horizon_demand, 1),
            "forecast_next_period": round((cnt / total_orders) * total_horizon_demand, 1),
        }
        for dist, cnt in by_district_counts.most_common(12)
    ]

    peak_entry = max(combined_forecast, key=lambda x: x["ensemble"]) if combined_forecast else None

    return {
        "engines": ["Prophet", "PyTorch LSTM"],
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "filters": {
            "horizon_days": horizon,
            "service_type": service_type or "all",
            "district": district or "all",
        },
        "source_orders_count": len(filtered),
        "total_database_orders": len(orders),
        "history": history,
        "forecast": combined_forecast,
        "summary": {
            "prophet_total": round(sum(p["prophet_yhat"] for p in prophet_points), 1),
            "lstm_total": round(sum(l["lstm_yhat"] for l in lstm_points), 1),
            "ensemble_total": round(total_horizon_demand, 1),
            "peak_date": peak_entry["date"] if peak_entry else None,
            "peak_day": (
                {
                    "date": peak_entry["date"],
                    "ensemble": peak_entry["ensemble"],
                    "prophet": peak_entry["prophet"],
                    "lstm": peak_entry["lstm"],
                }
                if peak_entry
                else None
            ),
            "avg_daily_forecast": round(total_horizon_demand / max(1, horizon), 2),
        },
        "by_service": by_service_forecast,
        "by_district": by_district_forecast,
        "lstm_meta": lstm_meta,
    }
