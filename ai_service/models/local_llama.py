import os
import threading
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from llama_cpp import Llama

from db_reader import fetch_platform_context

DEFAULT_MODEL_PATH = "/opt/ai-models/Llama-3.2-1B-Instruct-Q4_K_M.gguf"

_lock = threading.Lock()
_llm: Optional[Llama] = None
_loaded_path: Optional[str] = None
_call_count = 0


def resolve_model_path() -> str:
    env_path = os.environ.get("LLAMA_MODEL_PATH", "").strip()
    if env_path and os.path.isfile(env_path):
        return env_path
    if os.path.isfile(DEFAULT_MODEL_PATH):
        return DEFAULT_MODEL_PATH
    local_alt = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "models", "Llama-3.2-1B-Instruct-Q4_K_M.gguf")
    )
    return local_alt


def _get_llm() -> Llama:
    global _llm, _loaded_path
    model_path = resolve_model_path()
    if not os.path.isfile(model_path):
        raise FileNotFoundError(f"Local LLaMA GGUF model topilmadi: {model_path}")

    with _lock:
        if _llm is None or _loaded_path != model_path:
            threads = max(2, min(4, os.cpu_count() or 2))
            _llm = Llama(
                model_path=model_path,
                n_ctx=2048,
                n_threads=threads,
                n_batch=256,
                verbose=False,
            )
            _loaded_path = model_path
        return _llm


def _build_system_prompt(lang: str, ctx: Dict[str, Any]) -> str:
    lang_instruction = {
        "uz": "Faqat O'zbek tilida (lotin yozuvida), qisqa, aniq va samimiy javob ber.",
        "ru": "Отвечай только на русском языке, кратко, точно и вежливо.",
        "en": "Reply only in English, concisely, accurately, and politely.",
    }.get(lang, "Faqat O'zbek tilida, qisqa va aniq javob ber.")

    brigade_summary = ", ".join(
        f"{b['name']} ({b['member_count']} kishi, {b['district']})"
        for b in ctx.get("brigades", [])[:5]
    ) or "Samarqand viloyati brigadalari faol"

    tariff_lines = ", ".join(
        f"{t['service_type']}/{t['duration_type']}={int(t['rate_som']):,} so'm"
        for t in ctx.get("tariffs", [])[:9]
    )

    user_line = ""
    if ctx.get("user"):
        u = ctx["user"]
        user_line = (
            f"Joriy foydalanuvchi: {u.get('full_name')} (rol: {u.get('role')}, "
            f"tuman: {u.get('district')}, KYC: {'tasdiqlangan' if u.get('is_verified') else u.get('verification_status')})."
        )

    return (
        "Sen 'Mehrli Qo'llar' (Samarqand ayollar xavfsiz xizmat platformasi) rasmiy 24/7 local LLaMA yordamchisisan.\n"
        f"{lang_instruction}\n"
        "Platforma faktlari (real bazadan):\n"
        f"- Jami ishchilar: {ctx.get('workers_count', 0)}, KYC tasdiqlangan: {ctx.get('verified_workers_count', 0)}.\n"
        f"- Jami buyurtmalar: {ctx.get('orders_count', 0)}.\n"
        f"- Faol brigadalar (15-20 kishilik guruhlar): {brigade_summary}.\n"
        f"- Asosiy tariflar: {tariff_lines}.\n"
        "- Xizmat turlari: Bola parvarishi, Uy tozalash, Mehmonxona tozalash, Chilla parvarishi, Keksalar parvarishi, Boshqa uy xizmatlari (izoh majburiy).\n"
        "- Buyurtma rejimlari: Yakka ishchi yoki Brigada (2-100 kishi, tayyor brigada tanlash mumkin).\n"
        "- KYC: pasport va selfi yuklab tasdiqlash; Super Admin Tesseract OCR orqali tekshiradi.\n"
        "- Xavfsizlik: SOS tugmasi, aniq koordinatalar qabul qilinmaguncha yashiriladi.\n"
        f"{user_line}\n"
        "Qisqa (2-5 jumla), aniq amaliy yo'riqnoma ber."
    )


def chat_with_local_llama(
    message: str,
    lang: str = "uz",
    history: Optional[List[Dict[str, str]]] = None,
    user_id: Optional[str] = None,
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    global _call_count
    clean_msg = (message or "").strip()
    if not clean_msg:
        raise ValueError("Savol matni bo'sh bo'lishi mumkin emas")

    norm_lang = (lang or "uz").strip().lower()[:2]
    if norm_lang not in ("uz", "ru", "en"):
        norm_lang = "uz"

    ctx = fetch_platform_context(db_path=db_path, user_id=user_id)
    system_prompt = _build_system_prompt(norm_lang, ctx)

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    if history:
        for turn in history[-4:]:
            role = "assistant" if turn.get("role") == "assistant" else "user"
            content = str(turn.get("content") or "").strip()[:500]
            if content:
                messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": clean_msg[:800]})

    llm = _get_llm()
    t0 = time.perf_counter()
    with _lock:
        completion = llm.create_chat_completion(
            messages=messages,
            max_tokens=220,
            temperature=0.35,
            top_p=0.9,
            repeat_penalty=1.12,
        )
        _call_count += 1
    latency_ms = round((time.perf_counter() - t0) * 1000.0, 1)

    reply = (
        completion["choices"][0]["message"]["content"].strip()
        if completion and completion.get("choices")
        else ""
    )
    usage = completion.get("usage", {}) if isinstance(completion, dict) else {}

    return {
        "engine": "local LLaMA (llama.cpp)",
        "model": os.path.basename(resolve_model_path()),
        "lang": norm_lang,
        "reply": reply,
        "latency_ms": latency_ms,
        "usage": {
            "prompt_tokens": int(usage.get("prompt_tokens", 0)),
            "completion_tokens": int(usage.get("completion_tokens", 0)),
            "total_tokens": int(usage.get("total_tokens", 0)),
        },
        "grounded_stats": {
            "workers_count": ctx["workers_count"],
            "brigades_count": len(ctx["brigades"]),
            "orders_count": ctx["orders_count"],
        },
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


def get_llama_status() -> Dict[str, Any]:
    path = resolve_model_path()
    exists = os.path.isfile(path)
    size_mb = round(os.path.getsize(path) / (1024 * 1024), 1) if exists else 0.0
    fname = os.path.basename(path)
    return {
        "engine": "local LLaMA (llama.cpp)",
        "model": fname,
        "model_name": fname,
        "model_exists": exists,
        "model_size_mb": size_mb,
        "loaded": _llm is not None,
        "loaded_in_memory": _llm is not None,
        "total_calls": _call_count,
        "calls_served": _call_count,
    }
