from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import numpy as np
import xgboost as xgb
from sklearn.ensemble import IsolationForest

from db_reader import fetch_safety_sources

HIGH_RISK_KEYWORDS = {
    # Uzbek
    "sos", "yordam", "xavfli", "xavf", "tahdid", "zo'ravonlik", "zoravonlik",
    "o'g'irlik", "ogirlik", "urdi", "qo'rqit", "qorqit", "militsiya", "politsiya",
    "shoshilinch", "hujum", "qoch", "qulflab", "aldamchi", "firibgar",
    # Russian
    "помощь", "помогите", "опасно", "угроза", "насилие", "кража", "украл",
    "полиция", "срочно", "нападение", "запер", "мошенник",
    # English
    "help", "danger", "emergency", "threat", "assault", "theft", "stolen",
    "police", "trapped", "violence", "scam", "fraud",
}

SUSPICIOUS_KEYWORDS = {
    "naqd oldindan", "karta raqam", "parol", "kod ayt", "shartnomasiz", "kechasi",
    "yolg'iz", "boshqa manzil", "bekor", "shikoyat", "pul bermadi", "tortishuv",
    "предоплата", "код", "без договора", "жалоба", "не заплатил", "конфликт",
    "prepay", "password", "otp", "dispute", "unpaid", "cancel",
}


def _extract_text_features(text: str, is_sos: bool, has_cancel: bool) -> TupleList:
    lower = (text or "").lower()
    words = [w.strip(".,!?;:\"'()[]{}") for w in lower.split() if w.strip()]
    word_cnt = max(1, len(words))

    high_hits = [kw for kw in HIGH_RISK_KEYWORDS if kw in lower]
    susp_hits = [kw for kw in SUSPICIOUS_KEYWORDS if kw in lower]
    excl_cnt = lower.count("!")
    upper_chars = sum(1 for c in (text or "") if c.isupper())
    alpha_chars = max(1, sum(1 for c in (text or "") if c.isalpha()))
    upper_ratio = upper_chars / alpha_chars

    feats = [
        float(len(high_hits)),
        float(len(susp_hits)),
        1.0 if is_sos else 0.0,
        1.0 if has_cancel else 0.0,
        min(10.0, float(excl_cnt)),
        round(upper_ratio, 3),
        min(500.0, float(len(lower))) / 100.0,
        float(len(high_hits) + 0.5 * len(susp_hits)) / word_cnt,
    ]
    return feats, high_hits, susp_hits


TupleList = tuple[List[float], List[str], List[str]]


def _train_xgb_risk_scorer() -> xgb.XGBClassifier:
    # Deterministic calibration matrix mapping feature vectors to 3 risk classes:
    # 0 = normal, 1 = shubhali (suspicious), 2 = xavfli (dangerous)
    X_cal = np.array(
        [
            # Normal examples
            [0, 0, 0, 0, 0, 0.05, 0.4, 0.0],
            [0, 0, 0, 0, 0, 0.08, 0.8, 0.0],
            [0, 0, 0, 0, 1, 0.10, 0.6, 0.0],
            [0, 0, 0, 0, 0, 0.02, 1.2, 0.0],
            [0, 0, 0, 0, 0, 0.15, 0.5, 0.0],
            [0, 0, 0, 0, 0, 0.04, 0.9, 0.0],
            # Suspicious examples
            [0, 1, 0, 0, 0, 0.10, 0.7, 0.08],
            [0, 2, 0, 0, 1, 0.15, 0.9, 0.15],
            [0, 1, 0, 1, 1, 0.20, 0.8, 0.10],
            [0, 0, 0, 1, 2, 0.35, 0.6, 0.05],
            [0, 2, 0, 1, 0, 0.12, 1.1, 0.12],
            [0, 1, 0, 1, 0, 0.08, 0.5, 0.09],
            # Dangerous examples
            [1, 0, 1, 0, 2, 0.30, 0.5, 0.25],
            [2, 1, 1, 0, 3, 0.45, 0.8, 0.40],
            [1, 1, 0, 0, 2, 0.25, 0.6, 0.20],
            [2, 0, 0, 0, 1, 0.20, 0.7, 0.30],
            [0, 0, 1, 0, 1, 0.10, 0.4, 0.10],
            [3, 1, 1, 1, 4, 0.60, 0.9, 0.50],
        ],
        dtype=np.float32,
    )
    y_cal = np.array([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2], dtype=np.int32)
    clf = xgb.XGBClassifier(
        n_estimators=40,
        max_depth=3,
        learning_rate=0.15,
        objective="multi:softprob",
        num_class=3,
        random_state=42,
        eval_metric="mlogloss",
    )
    clf.fit(X_cal, y_cal)
    return clf


_xgb_safety_model = _train_xgb_risk_scorer()


def analyze_safety(
    custom_text: Optional[str] = None,
    source_type: str = "manual",
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    sources = fetch_safety_sources(db_path)

    records: List[Dict[str, Any]] = []
    if custom_text and custom_text.strip():
        records.append(
            {
                "id": "custom_input",
                "source": source_type or "manual",
                "author": "Manual tekshiruv",
                "text": custom_text.strip(),
                "is_sos": source_type == "sos",
                "has_cancel": False,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )

    for s in sources["sos"]:
        records.append(
            {
                "id": str(s["id"]),
                "source": "sos",
                "author": str(s.get("user_name") or s.get("user_id") or "Foydalanuvchi"),
                "text": str(s.get("message") or "SOS signal yuborildi"),
                "is_sos": True,
                "has_cancel": False,
                "created_at": str(s.get("created_at") or ""),
            }
        )

    for o in sources["orders"]:
        txt_parts = [p for p in (o.get("note"), o.get("cancel_reason")) if p]
        records.append(
            {
                "id": str(o["id"]),
                "source": "order_note",
                "author": str(o.get("employer_name") or o.get("employer_id") or "Buyurtmachi"),
                "text": " | ".join(str(p) for p in txt_parts),
                "is_sos": False,
                "has_cancel": bool(o.get("cancel_reason")),
                "created_at": str(o.get("created_at") or ""),
            }
        )

    for m in sources["messages"]:
        records.append(
            {
                "id": str(m["id"]),
                "source": "chat_message",
                "author": str(m.get("sender_id") or "Foydalanuvchi"),
                "text": str(m.get("content") or ""),
                "is_sos": False,
                "has_cancel": False,
                "created_at": str(m.get("created_at") or ""),
            }
        )

    if not records:
        return {
            "engines": ["IsolationForest", "XGBoost Risk Classifier"],
            "analyzed_at": datetime.now(timezone.utc).isoformat(),
            "summary": {"total": 0, "xavfli": 0, "shubhali": 0, "normal": 0},
            "items": [],
        }

    feat_rows: List[List[float]] = []
    meta_hits: List[tuple[List[str], List[str]]] = []
    for rec in records:
        feats, high_hits, susp_hits = _extract_text_features(
            rec["text"], rec["is_sos"], rec["has_cancel"]
        )
        feat_rows.append(feats)
        meta_hits.append((high_hits, susp_hits))

    X = np.asarray(feat_rows, dtype=np.float32)

    # Real IsolationForest anomaly detection over observed records
    iso_scores = np.zeros(len(X), dtype=np.float32)
    iso_anomalies = np.zeros(len(X), dtype=bool)
    if len(X) >= 5:
        iso = IsolationForest(
            n_estimators=80,
            contamination=min(0.25, max(0.05, 2.0 / len(X))),
            random_state=42,
        )
        preds_iso = iso.fit_predict(X)
        raw_dec = iso.decision_function(X)
        iso_anomalies = preds_iso == -1
        # Map decision_function to [0..100] anomaly score (higher = more anomalous)
        iso_scores = np.clip((0.5 - raw_dec) * 100.0, 0.0, 100.0)

    # Real XGBoost risk classification probabilities
    probs = _xgb_safety_model.predict_proba(X)

    label_names = ["normal", "shubhali", "xavfli"]
    analyzed_items: List[Dict[str, Any]] = []
    counts = {"xavfli": 0, "shubhali": 0, "normal": 0}

    for i, rec in enumerate(records):
        high_hits, susp_hits = meta_hits[i]
        cls_idx = int(np.argmax(probs[i]))
        # Escalate to shubhali if IsolationForest flags strong anomaly on non-trivial text
        if cls_idx == 0 and bool(iso_anomalies[i]) and (rec["has_cancel"] or len(susp_hits) > 0):
            cls_idx = 1

        level = label_names[cls_idx]
        counts[level] += 1
        risk_score = round(float(probs[i][2] * 100.0 + probs[i][1] * 45.0), 1)
        risk_score = min(100.0, risk_score)

        reasons: List[str] = []
        if rec["is_sos"]:
            reasons.append("SOS favqulodda signali")
        if high_hits:
            reasons.append(f"Xavfli kalit so‘zlar: {', '.join(high_hits[:4])}")
        if susp_hits:
            reasons.append(f"Shubhali iboralar: {', '.join(susp_hits[:4])}")
        if bool(iso_anomalies[i]):
            reasons.append("IsolationForest anomaliya aniqladi")
        if not reasons:
            reasons.append("Xavf belgilari aniqlanmadi")

        analyzed_items.append(
            {
                "id": rec["id"],
                "record_id": rec["id"],
                "source": rec["source"],
                "source_type": rec["source"],
                "author": rec["author"],
                "actor": rec["author"],
                "text": rec["text"][:280],
                "level": level,
                "risk_level": level,
                "risk_score": risk_score,
                "xgb_probabilities": {
                    "normal": round(float(probs[i][0]), 4),
                    "shubhali": round(float(probs[i][1]), 4),
                    "xavfli": round(float(probs[i][2]), 4),
                },
                "anomaly_score": round(float(iso_scores[i]), 1),
                "is_anomaly": bool(iso_anomalies[i]),
                "isolation_anomaly": bool(iso_anomalies[i]),
                "matched_keywords": list(dict.fromkeys(high_hits + susp_hits)),
                "reasons": reasons,
                "created_at": rec["created_at"],
            }
        )

    severity_rank = {"xavfli": 0, "shubhali": 1, "normal": 2}
    analyzed_items.sort(key=lambda it: (severity_rank[it["level"]], -it["risk_score"]))

    return {
        "engines": ["IsolationForest", "XGBoost Risk Classifier"],
        "analyzed_at": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "total": len(analyzed_items),
            "xavfli": counts["xavfli"],
            "shubhali": counts["shubhali"],
            "normal": counts["normal"],
        },
        "items": analyzed_items[:60],
    }
