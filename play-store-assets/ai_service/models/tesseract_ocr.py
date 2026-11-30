import base64
import io
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import pytesseract
from PIL import Image, ImageEnhance, ImageOps

PASSPORT_RE = re.compile(r"\b([A-Z]{2})\s*[-#]?\s*(\d{7})\b")
PINFL_RE = re.compile(r"\b(\d{14})\b")
DATE_RE = re.compile(r"\b(\d{2}[./-]\d{2}[./-]\d{4}|\d{4}[./-]\d{2}[./-]\d{2})\b")
NAME_LABEL_RE = re.compile(
    r"(?:F\.?I\.?SH|ISM|FAMILIYA|SURNAME|GIVEN\s*NAME|NAME|ФИО|ИМЯ|ФАМИЛИЯ)\s*[:\-]?\s*([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'\s\-]{3,60})",
    re.IGNORECASE,
)


def _preprocess_image(img: Image.Image) -> Image.Image:
    rgb = img.convert("RGB")
    # Upscale small images so Tesseract reads crisp glyphs
    w, h = rgb.size
    if max(w, h) < 1000:
        scale = min(2.5, 1200.0 / max(1, max(w, h)))
        rgb = rgb.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
    gray = ImageOps.grayscale(rgb)
    gray = ImageOps.autocontrast(gray)
    gray = ImageEnhance.Contrast(gray).enhance(1.6)
    gray = ImageEnhance.Sharpness(gray).enhance(1.4)
    return gray


def _available_ocr_langs() -> str:
    try:
        installed = set(pytesseract.get_languages(config=""))
        wanted = [lang for lang in ("uzb", "rus", "eng") if lang in installed]
        if wanted:
            return "+".join(wanted)
    except Exception:
        pass
    return "eng"


def _extract_fields(raw_text: str) -> Dict[str, Any]:
    normalized = re.sub(r"[ \t]+", " ", raw_text or "").strip()
    lines = [ln.strip() for ln in normalized.splitlines() if ln.strip()]

    passport_match = PASSPORT_RE.search(normalized.upper())
    passport_series = passport_match.group(1) if passport_match else None
    passport_number = passport_match.group(2) if passport_match else None

    pinfl_match = PINFL_RE.search(normalized)
    pinfl = pinfl_match.group(1) if pinfl_match else None

    dates = list(dict.fromkeys(DATE_RE.findall(normalized)))

    full_name: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None

    surname_re = re.compile(r"(?:SURNAME|FAMILIYA|ФАМИЛИЯ)\s*[:\-]\s*([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'\-]+)", re.IGNORECASE)
    given_re = re.compile(r"(?:GIVEN\s*NAME|FIRST\s*NAME|\bNAME\b|\bISM\b|ИМЯ)\s*[:\-]\s*([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'\-]+)", re.IGNORECASE)
    fullname_re = re.compile(
        r"(?:F\.?I\.?SH\.?|FULL\s*NAME|Ф\.И\.О\.?)\s*[:\-]\s*([A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'\-]+(?:\s+[A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'\-]+){1,3})",
        re.IGNORECASE,
    )

    for ln in lines:
        if not full_name:
            m_full = fullname_re.search(ln)
            if m_full:
                full_name = " ".join(m_full.group(1).split())
        if not last_name:
            m_sur = surname_re.search(ln)
            if m_sur:
                last_name = m_sur.group(1).strip()
        if not first_name:
            m_giv = given_re.search(ln)
            if m_giv:
                first_name = m_giv.group(1).strip()

    if not full_name and (last_name or first_name):
        full_name = " ".join(p for p in (last_name, first_name) if p)

    if not full_name:
        # Look for uppercase name-like line (typical on Uzbekistan ID / Passport / Certificate)
        skip_kw = ("REPUBLIC", "UZBEKISTAN", "PASSPORT", "CERTIFICATE", "SERTIFIKAT", "RESPUBLIKASI", "PINFL", "DATE")
        for ln in lines:
            cleaned = re.sub(r"[^A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'\s-]", "", ln).strip()
            parts = [p for p in cleaned.split() if len(p) >= 2]
            if 2 <= len(parts) <= 4 and not any(kw in cleaned.upper() for kw in skip_kw):
                full_name = " ".join(parts)
                break

    if full_name and (not last_name or not first_name):
        tokens = full_name.split()
        if not last_name and len(tokens) >= 1:
            last_name = tokens[0]
        if not first_name and len(tokens) >= 2:
            first_name = tokens[1]

    upper_all = normalized.upper()
    if "SERTIFIKAT" in upper_all or "CERTIFICATE" in upper_all or "СЕРТИФИКАТ" in upper_all:
        doc_type = "certificate"
    elif "PASSPORT" in upper_all or passport_series or pinfl:
        doc_type = "passport_or_id"
    else:
        doc_type = "document"

    return {
        "document_type": doc_type,
        "full_name": full_name,
        "first_name": first_name,
        "last_name": last_name,
        "passport_series": passport_series,
        "passport_number": passport_number,
        "pinfl": pinfl,
        "dates": dates[:6],
        "issue_date": dates[0] if len(dates) >= 1 else None,
        "expiry_date": dates[1] if len(dates) >= 2 else None,
    }


def run_tesseract_ocr(
    image_base64: str,
    expected_name: Optional[str] = None,
    expected_passport: Optional[str] = None,
    expected_pinfl: Optional[str] = None,
) -> Dict[str, Any]:
    if not image_base64:
        raise ValueError("OCR uchun rasm ma'lumoti bo'sh")

    raw_b64 = image_base64.split(",", 1)[-1].strip()
    img_bytes = base64.b64decode(raw_b64)
    img = Image.open(io.BytesIO(img_bytes))
    processed = _preprocess_image(img)

    langs = _available_ocr_langs()
    config = "--oem 3 --psm 6"
    raw_text = pytesseract.image_to_string(processed, lang=langs, config=config)

    conf_values: List[float] = []
    try:
        data = pytesseract.image_to_data(
            processed, lang=langs, config=config, output_type=pytesseract.Output.DICT
        )
        for c in data.get("conf", []):
            try:
                val = float(c)
                if val >= 0:
                    conf_values.append(val)
            except (TypeError, ValueError):
                continue
    except Exception:
        pass

    mean_conf = round(sum(conf_values) / len(conf_values), 1) if conf_values else 0.0
    extracted = _extract_fields(raw_text)

    # Cross-check extracted OCR fields against declared KYC info
    checks: List[Dict[str, Any]] = []
    raw_upper = raw_text.upper()
    if expected_name:
        tokens = [t.upper() for t in expected_name.split() if len(t) >= 3]
        matched_tokens = [t for t in tokens if t in raw_upper]
        checks.append(
            {
                "field": "full_name",
                "matched": len(matched_tokens) > 0,
                "detail": f"{len(matched_tokens)}/{len(tokens)} ism qismi matnda topildi",
            }
        )
    if expected_passport:
        clean_exp = re.sub(r"\s+", "", expected_passport.upper())
        clean_raw = re.sub(r"\s+", "", raw_upper)
        checks.append(
            {
                "field": "passport",
                "matched": bool(clean_exp and clean_exp in clean_raw),
                "detail": "Pasport seriya/raqami tekshirildi",
            }
        )
    if expected_pinfl:
        clean_pinfl = re.sub(r"\D", "", expected_pinfl)
        checks.append(
            {
                "field": "pinfl",
                "matched": bool(clean_pinfl and clean_pinfl in re.sub(r"\D", "", raw_text)),
                "detail": "JSHSHIR tekshirildi",
            }
        )

    matched_checks = sum(1 for c in checks if c["matched"])
    verification_recommendation = (
        "verified_match"
        if (checks and matched_checks == len(checks))
        or (not checks and mean_conf >= 55 and bool(extracted["passport_number"] or extracted["full_name"]))
        else "manual_review"
    )

    return {
        "engine": "Tesseract OCR",
        "tesseract_version": str(pytesseract.get_tesseract_version()),
        "languages_used": langs,
        "processed_at": datetime.now(timezone.utc).isoformat(),
        "confidence": mean_conf,
        "word_count": len(conf_values),
        "extracted": extracted,
        "raw_text": raw_text.strip()[:4000],
        "cross_check": checks,
        "recommendation": verification_recommendation,
    }


def get_tesseract_status() -> Dict[str, Any]:
    try:
        ver = str(pytesseract.get_tesseract_version())
        langs = _available_ocr_langs()
        return {"engine": "Tesseract OCR", "available": True, "version": ver, "languages": langs}
    except Exception as exc:
        return {"engine": "Tesseract OCR", "available": False, "error": str(exc)}
