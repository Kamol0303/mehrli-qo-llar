import json
import os
import sqlite3
from typing import Any, Dict, List, Optional


def get_db_path() -> str:
    return os.environ.get("SQLITE_DB_PATH") or os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "data", "mehrli_qollar.db")
    )


def connect_db(db_path: Optional[str] = None) -> sqlite3.Connection:
    path = db_path or get_db_path()
    conn = sqlite3.connect(path, timeout=10.0)
    conn.row_factory = sqlite3.Row
    return conn


def fetch_workers_with_state(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = connect_db(db_path)
    try:
        rows = conn.execute(
            """
            SELECT
                u.id, u.full_name, u.role, u.district, u.region,
                u.is_verified, u.is_blocked, u.rating, u.review_count,
                u.completed_jobs, u.profile_json, u.created_at,
                ih.is_online, ih.service_types, ih.radius_km,
                ih.lat, ih.lng, ih.acceptance_rate,
                ih.total_offers, ih.accepted_offers, ih.rejected_offers,
                ih.active_order_id
            FROM users u
            LEFT JOIN ishchi_holati ih ON ih.worker_id = u.id
            WHERE u.role = 'worker'
            """
        ).fetchall()

        brigade_counts: Dict[str, int] = {}
        try:
            for br in conn.execute(
                "SELECT leader_id, member_count FROM ishchi_brigadalar WHERE is_active = 1 AND leader_id IS NOT NULL"
            ).fetchall():
                lid = str(br["leader_id"])
                brigade_counts[lid] = max(brigade_counts.get(lid, 0), int(br["member_count"] or 0))
        except sqlite3.Error:
            pass

        result: List[Dict[str, Any]] = []
        for r in rows:
            prof: Dict[str, Any] = {}
            try:
                prof = json.loads(r["profile_json"] or "{}")
            except Exception:
                prof = {}

            services: List[str] = []
            try:
                raw_s = json.loads(r["service_types"] or "[]")
                if isinstance(raw_s, list):
                    services = [str(x) for x in raw_s]
            except Exception:
                services = []
            if not services:
                if prof.get("profession"):
                    services.append(str(prof["profession"]))
                if isinstance(prof.get("skills"), list):
                    services.extend([str(x) for x in prof["skills"]])

            lat = r["lat"] if r["lat"] is not None else prof.get("latitude")
            lng = r["lng"] if r["lng"] is not None else prof.get("longitude")
            uid = str(r["id"])
            result.append(
                {
                    "id": uid,
                    "full_name": str(r["full_name"] or ""),
                    "district": str(r["district"] or "Samarqand shahar"),
                    "region": str(r["region"] or "Samarqand viloyati"),
                    "is_verified": int(r["is_verified"] or 0),
                    "is_blocked": int(r["is_blocked"] or 0),
                    "rating": float(r["rating"] if r["rating"] is not None else 4.8),
                    "review_count": int(r["review_count"] or 0),
                    "completed_jobs": int(r["completed_jobs"] or 0),
                    "is_online": int(r["is_online"] or 0),
                    "service_types": list(dict.fromkeys(services)),
                    "lat": float(lat) if lat is not None else 39.6542,
                    "lng": float(lng) if lng is not None else 66.9597,
                    "acceptance_rate": float(
                        r["acceptance_rate"] if r["acceptance_rate"] is not None else 0.9
                    ),
                    "total_offers": int(r["total_offers"] or 0),
                    "accepted_offers": int(r["accepted_offers"] or 0),
                    "rejected_offers": int(r["rejected_offers"] or 0),
                    "active_order_id": str(r["active_order_id"]) if r["active_order_id"] else None,
                    "experience_years": _parse_experience_years(prof.get("experienceLevel")),
                    "brigade_size": brigade_counts.get(uid, 0),
                }
            )
        return result
    finally:
        conn.close()


def _parse_experience_years(exp: Any) -> float:
    if exp is None:
        return 1.5
    s = str(exp).lower()
    for token in s.replace("+", " ").replace("-", " ").split():
        try:
            v = float(token)
            if 0 <= v <= 40:
                return v
        except ValueError:
            continue
    if "senior" in s or "expert" in s or "tajriba" in s:
        return 4.0
    if "mid" in s:
        return 2.0
    return 1.0


def fetch_historical_offers(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = connect_db(db_path)
    try:
        rows = conn.execute(
            """
            SELECT
                o.id, o.order_id, o.worker_id, o.status, o.distance_km,
                o.score, o.created_at,
                b.service_type, b.district, b.status AS order_status,
                b.order_mode, b.worker_count, b.lat AS order_lat, b.lng AS order_lng
            FROM buyurtma_takliflari o
            JOIN ish_buyurtmasi b ON b.id = o.order_id
            """
        ).fetchall()
        return [dict(r) for r in rows]
    except sqlite3.Error:
        return []
    finally:
        conn.close()


def fetch_orders(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = connect_db(db_path)
    try:
        rows = conn.execute(
            """
            SELECT
                id, employer_id, worker_id, service_type, duration_type,
                recommended_rate, agreed_rate, lat, lng, district, note,
                status, order_mode, worker_count, brigade_id, brigade_name,
                created_at, accepted_at, completed_at, cancel_reason
            FROM ish_buyurtmasi
            ORDER BY created_at ASC
            """
        ).fetchall()
        return [dict(r) for r in rows]
    except sqlite3.Error:
        return []
    finally:
        conn.close()


def fetch_safety_sources(db_path: Optional[str] = None) -> Dict[str, List[Dict[str, Any]]]:
    conn = connect_db(db_path)
    try:
        sos_rows: List[Dict[str, Any]] = []
        try:
            sos_rows = [
                dict(r)
                for r in conn.execute(
                    """
                    SELECT id, order_id, user_id, user_name, user_role, lat, lng,
                           message, status, created_at
                    FROM sos_hodisalari
                    ORDER BY created_at DESC LIMIT 100
                    """
                ).fetchall()
            ]
        except sqlite3.Error:
            pass

        order_notes: List[Dict[str, Any]] = []
        try:
            order_notes = [
                dict(r)
                for r in conn.execute(
                    """
                    SELECT id, employer_id, employer_name, worker_id, service_type,
                           district, note, status, cancel_reason, created_at
                    FROM ish_buyurtmasi
                    WHERE (note IS NOT NULL AND TRIM(note) != '')
                       OR (cancel_reason IS NOT NULL AND TRIM(cancel_reason) != '')
                    ORDER BY created_at DESC LIMIT 120
                    """
                ).fetchall()
            ]
        except sqlite3.Error:
            pass

        messages: List[Dict[str, Any]] = []
        try:
            messages = [
                dict(r)
                for r in conn.execute(
                    """
                    SELECT id, sender_id, receiver_id, content, created_at
                    FROM messages
                    WHERE content IS NOT NULL AND TRIM(content) != ''
                    ORDER BY created_at DESC LIMIT 120
                    """
                ).fetchall()
            ]
        except sqlite3.Error:
            pass

        return {"sos": sos_rows, "orders": order_notes, "messages": messages}
    finally:
        conn.close()


def fetch_platform_context(
    db_path: Optional[str] = None, user_id: Optional[str] = None
) -> Dict[str, Any]:
    conn = connect_db(db_path)
    try:
        workers_cnt = int(
            conn.execute("SELECT COUNT(*) FROM users WHERE role = 'worker'").fetchone()[0]
        )
        verified_cnt = int(
            conn.execute(
                "SELECT COUNT(*) FROM users WHERE role = 'worker' AND is_verified = 1"
            ).fetchone()[0]
        )
        orders_cnt = 0
        try:
            orders_cnt = int(conn.execute("SELECT COUNT(*) FROM ish_buyurtmasi").fetchone()[0])
        except sqlite3.Error:
            pass

        brigades: List[Dict[str, Any]] = []
        try:
            brigades = [
                dict(r)
                for r in conn.execute(
                    """
                    SELECT name, district, service_type, member_count, rating
                    FROM ishchi_brigadalar
                    WHERE is_active = 1
                    ORDER BY member_count DESC LIMIT 8
                    """
                ).fetchall()
            ]
        except sqlite3.Error:
            pass

        tariffs: List[Dict[str, Any]] = []
        try:
            tariffs = [
                dict(r)
                for r in conn.execute(
                    "SELECT service_type, duration_type, rate_som FROM tarif_stavkalari ORDER BY service_type, duration_type"
                ).fetchall()
            ]
        except sqlite3.Error:
            pass

        user_info: Optional[Dict[str, Any]] = None
        if user_id:
            u = conn.execute(
                "SELECT id, full_name, role, district, is_verified, verification_status FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
            if u:
                user_info = dict(u)

        return {
            "workers_count": workers_cnt,
            "verified_workers_count": verified_cnt,
            "orders_count": orders_cnt,
            "brigades": brigades,
            "tariffs": tariffs,
            "user": user_info,
        }
    finally:
        conn.close()
