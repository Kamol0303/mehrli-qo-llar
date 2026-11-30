import os
import secrets
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from models.local_llama import chat_with_local_llama, get_llama_status
from models.prophet_lstm_forecast import run_demand_forecast
from models.safety_detector import analyze_safety
from models.tesseract_ocr import get_tesseract_status, run_tesseract_ocr
from models.xgboost_matching import (
    get_xgboost_status,
    predict_xgboost_matches,
    train_xgboost_matching,
)

INTERNAL_TOKEN = os.environ.get("AI_INTERNAL_TOKEN", "").strip()

app = FastAPI(title="Mehrli Qo'llar Real AI/ML Service", version="1.0.0")


def verify_internal_token(x_ai_internal_token: Optional[str] = Header(default=None)) -> None:
    if not INTERNAL_TOKEN:
        return
    if not x_ai_internal_token or not secrets.compare_digest(x_ai_internal_token, INTERNAL_TOKEN):
        raise HTTPException(status_code=403, detail="Forbidden internal AI token")


class TrainMatchingRequest(BaseModel):
    db_path: Optional[str] = None


class PredictMatchingRequest(BaseModel):
    service_type: str = Field(default="house_cleaning")
    lat: float = Field(default=39.6542)
    lng: float = Field(default=66.9597)
    order_mode: str = Field(default="single")
    limit: int = Field(default=10, ge=1, le=50)
    db_path: Optional[str] = None


class ForecastDemandRequest(BaseModel):
    horizon_days: int = Field(default=14, ge=3, le=30)
    service_type: Optional[str] = None
    district: Optional[str] = None
    db_path: Optional[str] = None


class KycOcrRequest(BaseModel):
    image_base64: str
    expected_name: Optional[str] = None
    expected_passport: Optional[str] = None
    expected_pinfl: Optional[str] = None


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    lang: str = Field(default="uz")
    history: Optional[List[Dict[str, str]]] = None
    user_id: Optional[str] = None
    db_path: Optional[str] = None


class SafetyAnalyzeRequest(BaseModel):
    custom_text: Optional[str] = None
    source_type: str = Field(default="manual")
    db_path: Optional[str] = None


@app.get("/health")
def health() -> Dict[str, Any]:
    import prophet
    import torch

    return {
        "ok": True,
        "engines": {
            "xgboost": get_xgboost_status(),
            "prophet": {
                "engine": "Prophet",
                "version": getattr(prophet, "__version__", "installed"),
                "available": True,
            },
            "lstm": {
                "engine": "PyTorch LSTM",
                "version": getattr(torch, "__version__", "installed"),
                "available": True,
            },
            "tesseract": get_tesseract_status(),
            "local_llama": get_llama_status(),
        },
    }


@app.post("/matching/train", dependencies=[Depends(verify_internal_token)])
def api_train_matching(req: TrainMatchingRequest) -> Dict[str, Any]:
    try:
        return train_xgboost_matching(db_path=req.db_path)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/matching/predict", dependencies=[Depends(verify_internal_token)])
def api_predict_matching(req: PredictMatchingRequest) -> Dict[str, Any]:
    try:
        return predict_xgboost_matches(
            service_type=req.service_type,
            lat=req.lat,
            lng=req.lng,
            order_mode=req.order_mode,
            limit=req.limit,
            db_path=req.db_path,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/forecast/demand", dependencies=[Depends(verify_internal_token)])
def api_forecast_demand(req: ForecastDemandRequest) -> Dict[str, Any]:
    try:
        return run_demand_forecast(
            horizon_days=req.horizon_days,
            service_type=req.service_type,
            district=req.district,
            db_path=req.db_path,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/kyc/ocr", dependencies=[Depends(verify_internal_token)])
def api_kyc_ocr(req: KycOcrRequest) -> Dict[str, Any]:
    try:
        return run_tesseract_ocr(
            image_base64=req.image_base64,
            expected_name=req.expected_name,
            expected_passport=req.expected_passport,
            expected_pinfl=req.expected_pinfl,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/assistant/chat", dependencies=[Depends(verify_internal_token)])
def api_assistant_chat(req: AssistantChatRequest) -> Dict[str, Any]:
    try:
        return chat_with_local_llama(
            message=req.message,
            lang=req.lang,
            history=req.history,
            user_id=req.user_id,
            db_path=req.db_path,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/safety/analyze", dependencies=[Depends(verify_internal_token)])
def api_safety_analyze(req: SafetyAnalyzeRequest) -> Dict[str, Any]:
    try:
        return analyze_safety(
            custom_text=req.custom_text,
            source_type=req.source_type,
            db_path=req.db_path,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
