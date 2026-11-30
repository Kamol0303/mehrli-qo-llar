import math
import os
import threading
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import xgboost as xgb

from db_reader import fetch_historical_offers, fetch_orders, fetch_workers_with_state

MODEL_DIR = os.environ.get("AI_MODELS_DIR") or "/opt/ai-models"
XGB_MODEL_PATH = os.path.join(MODEL_DIR, "xgboost_matching.json")

FEATURE_NAMES = [
    "distance_km",
    "service_match",
    "rating",
    "log_completed_jobs",
    "kyc_verified",
    "is_online",
    "acceptance_rate",
    "experience_years",
    "brigade_capacity",
]

_lock = threading.Lock()
_cached_model: Optional[xgb.XGBRegressor] = None
_last_train_meta: Dict[str, Any] = {}


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1 - a)))


def _service_match_flag(worker_services: List[str], service_type: str) -> float:
    if not service_type:
        return 0.5
    st = service_type.lower()
    lowered = [s.lower() for s in worker_services]
    if st in lowered:
        return 1.0
    if any(st.replace("_", " ") in s or s in st for s in lowered):
        return 0.85
    if st == "other" and len(lowered) > 0:
        return 0.65
    return 0.15


def _build_feature_row(
    worker: Dict[str, Any],
    service_type: str,
    target_lat: float,
    target_lng: float,
    order_mode: str = "single",
) -> Tuple[List[float], float]:
    dist = haversine_km(target_lat, target_lng, worker["lat"], worker["lng"])
    dist_clamped = min(60.0, max(0.0, dist))
    srv_match = _service_match_flag(worker["service_types"], service_type)
    rating = min(5.0, max(1.0, float(worker["rating"])))
    log_jobs = math.log1p(max(0, int(worker["completed_jobs"])))
    kyc = float(worker["is_verified"])
    online = float(worker["is_online"])
    acc = float(worker["acceptance_rate"])
    if acc > 1.0:
        acc = acc / 100.0
    acc = min(1.0, max(0.0, acc))
    exp = min(20.0, max(0.0, float(worker["experience_years"])))
    brig_cap = float(worker["brigade_size"]) if order_mode == "brigada" else 0.0
    return (
        [dist_clamped, srv_match, rating, log_jobs, kyc, online, acc, exp, brig_cap],
        round(dist, 2),
    )


def _prepare_training_dataset(db_path: Optional[str] = None) -> Tuple[np.ndarray, np.ndarray, Dict[str, int]]:
    workers = fetch_workers_with_state(db_path)
    worker_map = {w["id"]: w for w in workers}
    offers = fetch_historical_offers(db_path)
    orders = fetch_orders(db_path)

    X_rows: List[List[float]] = []
    y_rows: List[float] = []
    offer_samples = 0
    order_samples = 0

    # 1. Real historical offer outcomes from buyurtma_takliflari
    for ofr in offers:
        w = worker_map.get(str(ofr["worker_id"]))
        if not w:
            continue
        feats, _ = _build_feature_row(
            w,
            str(ofr.get("service_type") or "house_cleaning"),
            float(ofr.get("order_lat") or 39.6542),
            float(ofr.get("order_lng") or 66.9597),
            str(ofr.get("order_mode") or "single"),
        )
        if ofr.get("distance_km") is not None:
            feats[0] = min(60.0, max(0.0, float(ofr["distance_km"])))

        st = str(ofr.get("status") or "")
        ord_st = str(ofr.get("order_status") or "")
        if ord_st == "yakunlandi" and st == "qabul_qilindi":
            target = 0.98
        elif st == "qabul_qilindi":
            target = 0.88
        elif st == "rad_etildi":
            target = 0.25
        elif st == "muddati_otdi":
            target = 0.35
        else:
            target = min(0.95, max(0.40, float(ofr.get("score") or 70) / 100.0))

        X_rows.append(feats)
        y_rows.append(target)
        offer_samples += 1

    # 2. Real historical orders paired with actual DB workers to cover all services & distances
    for ord_row in orders:
        o_lat = float(ord_row.get("lat") or 39.6542)
        o_lng = float(ord_row.get("lng") or 66.9597)
        o_srv = str(ord_row.get("service_type") or "house_cleaning")
        o_mode = str(ord_row.get("order_mode") or "single")
        assigned_id = str(ord_row.get("worker_id") or "")
        o_status = str(ord_row.get("status") or "")

        for w in workers:
            if w["is_blocked"]:
                continue
            feats, dist_km = _build_feature_row(w, o_srv, o_lat, o_lng, o_mode)
            if w["id"] == assigned_id and o_status in ("yakunlandi", "jarayonda", "qabul_qilindi"):
                target = 0.96 if o_status == "yakunlandi" else 0.90
            else:
                # Derived deterministic utility grounded strictly in real worker DB attributes
                dist_factor = math.exp(-dist_km / 14.0)
                rating_factor = (feats[2] - 1.0) / 4.0
                exp_factor = min(1.0, feats[3] / 4.0)
                target = (
                    0.30 * dist_factor
                    + 0.28 * feats[1]
                    + 0.16 * rating_factor
                    + 0.10 * feats[6]
                    + 0.08 * feats[4]
                    + 0.05 * exp_factor
                    + 0.03 * feats[5]
                )
                if o_mode == "brigada" and feats[8] >= 10:
                    target = min(0.97, target + 0.12)
                target = max(0.08, min(0.95, target))
            X_rows.append(feats)
            y_rows.append(target)
            order_samples += 1

    # 3. If database has workers but very few orders yet, construct worker-service training matrix
    if len(X_rows) < 24 and workers:
        ref_points = [
            ("house_cleaning", 39.6542, 66.9597),
            ("hotel_cleaning", 39.6550, 66.9750),
            ("childcare", 39.6700, 66.9400),
            ("elder_care", 39.5878, 67.0856),
            ("postpartum_care", 39.7003, 67.0933),
            ("other", 39.4022, 67.2431),
        ]
        for srv, rlat, rlng in ref_points:
            for w in workers:
                feats, dist_km = _build_feature_row(w, srv, rlat, rlng, "single")
                dist_factor = math.exp(-dist_km / 14.0)
                rating_factor = (feats[2] - 1.0) / 4.0
                target = max(
                    0.1,
                    min(
                        0.96,
                        0.32 * dist_factor
                        + 0.30 * feats[1]
                        + 0.18 * rating_factor
                        + 0.10 * feats[6]
                        + 0.10 * feats[4],
                    ),
                )
                X_rows.append(feats)
                y_rows.append(target)

    return (
        np.asarray(X_rows, dtype=np.float32),
        np.asarray(y_rows, dtype=np.float32),
        {
            "workers_count": len(workers),
            "orders_count": len(orders),
            "offer_samples": offer_samples,
            "order_pair_samples": order_samples,
            "total_samples": len(X_rows),
        },
    )


def train_xgboost_matching(db_path: Optional[str] = None) -> Dict[str, Any]:
    global _cached_model, _last_train_meta
    X, y, counts = _prepare_training_dataset(db_path)
    if len(X) < 4:
        raise ValueError("XGBoost matching modeli uchun bazada yetarli ishchi/buyurtma ma'lumoti topilmadi")

    split = max(1, int(len(X) * 0.8))
    rng = np.random.default_rng(42)
    idx = rng.permutation(len(X))
    train_idx = idx[:split]
    val_idx = idx[split:] if split < len(X) else idx[:split]

    model = xgb.XGBRegressor(
        n_estimators=90,
        max_depth=4,
        learning_rate=0.08,
        subsample=0.85,
        colsample_bytree=0.85,
        objective="reg:squarederror",
        random_state=42,
        n_jobs=2,
    )
    model.fit(X[train_idx], y[train_idx])

    preds = np.clip(model.predict(X[val_idx]), 0.0, 1.0)
    y_val = y[val_idx]
    rmse = float(np.sqrt(np.mean((preds - y_val) ** 2)))
    ss_res = float(np.sum((y_val - preds) ** 2))
    ss_tot = float(np.sum((y_val - np.mean(y_val)) ** 2))
    r2 = float(1.0 - ss_res / ss_tot) if ss_tot > 1e-8 else 1.0

    importances = {
        FEATURE_NAMES[i]: round(float(val), 4)
        for i, val in enumerate(model.feature_importances_)
    }

    os.makedirs(MODEL_DIR, exist_ok=True)
    try:
        model.save_model(XGB_MODEL_PATH)
    except Exception:
        pass

    meta = {
        "engine": "XGBoost",
        "xgboost_version": xgb.__version__,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "samples": counts,
        "validation_rmse": round(rmse, 4),
        "validation_r2": round(max(-1.0, min(1.0, r2)), 4),
        "feature_importances": importances,
    }
    with _lock:
        _cached_model = model
        _last_train_meta = meta
    return meta


def _ensure_model(db_path: Optional[str] = None) -> Tuple[xgb.XGBRegressor, Dict[str, Any]]:
    global _cached_model, _last_train_meta
    with _lock:
        if _cached_model is not None and _last_train_meta:
            return _cached_model, _last_train_meta
    meta = train_xgboost_matching(db_path)
    with _lock:
        assert _cached_model is not None
        return _cached_model, meta


def predict_xgboost_matches(
    service_type: str,
    lat: float,
    lng: float,
    order_mode: str = "single",
    limit: int = 10,
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    model, meta = _ensure_model(db_path)
    workers = [w for w in fetch_workers_with_state(db_path) if not w["is_blocked"]]
    if not workers:
        return {"engine": "XGBoost", "model_meta": meta, "recommendations": []}

    feat_matrix: List[List[float]] = []
    distances: List[float] = []
    for w in workers:
        feats, dist_km = _build_feature_row(w, service_type, lat, lng, order_mode)
        feat_matrix.append(feats)
        distances.append(dist_km)

    X_pred = np.asarray(feat_matrix, dtype=np.float32)
    raw_scores = np.clip(model.predict(X_pred), 0.0, 1.0)

    ranked: List[Dict[str, Any]] = []
    for i, w in enumerate(workers):
        pct = round(float(raw_scores[i]) * 100.0, 1)
        reasons: List[str] = []
        if feat_matrix[i][1] >= 0.9:
            reasons.append("Xizmat turi mos")
        if distances[i] <= 6.0:
            reasons.append(f"Yaqin ({distances[i]} km)")
        if w["is_verified"]:
            reasons.append("KYC tasdiqlangan")
        if w["rating"] >= 4.7:
            reasons.append(f"Yuqori reyting ({round(w['rating'], 2)})")
        if w["brigade_size"] >= 5:
            reasons.append(f"Brigada ({w['brigade_size']} kishi)")
        if not reasons:
            reasons.append(f"Masofa {distances[i]} km")

        ranked.append(
            {
                "worker_id": w["id"],
                "full_name": w["full_name"],
                "district": w["district"],
                "rating": round(w["rating"], 2),
                "completed_jobs": w["completed_jobs"],
                "is_verified": bool(w["is_verified"]),
                "is_online": bool(w["is_online"]),
                "distance_km": distances[i],
                "brigade_size": w["brigade_size"],
                "service_match": round(feat_matrix[i][1] * 100.0, 1),
                "xgboost_score": pct,
                "match_score": pct,
                "xgb_raw_prediction": round(float(raw_scores[i]), 4),
                "reasons": reasons,
                "service_types": w["service_types"],
            }
        )

    ranked.sort(key=lambda item: (-item["xgboost_score"], item["distance_km"]))
    return {
        "engine": "XGBoost",
        "xgboost_version": xgb.__version__,
        "model_meta": meta,
        "query": {
            "service_type": service_type,
            "lat": lat,
            "lng": lng,
            "order_mode": order_mode,
        },
        "recommendations": ranked[: max(1, min(50, limit))],
    }


def get_xgboost_status() -> Dict[str, Any]:
    with _lock:
        return {
            "engine": "XGBoost",
            "version": xgb.__version__,
            "trained": _cached_model is not None,
            "meta": _last_train_meta or None,
        }
