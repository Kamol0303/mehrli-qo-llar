import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  FileScan,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/DashboardLayout';
import { api } from '../../lib/api';

type AiTab = 'forecast' | 'xgboost' | 'ocr' | 'safety' | 'llama';

const SERVICE_OPTIONS = [
  { value: 'all', label: 'Barcha xizmatlar' },
  { value: 'house_cleaning', label: 'Uy tozalash' },
  { value: 'hotel_cleaning', label: 'Mehmonxona tozalash' },
  { value: 'childcare', label: 'Bola parvarishi' },
  { value: 'postpartum_care', label: 'Chilla parvarishi' },
  { value: 'elder_care', label: 'Keksalar parvarishi' },
  { value: 'other', label: 'Boshqa uy xizmatlari' },
];

const DISTRICT_OPTIONS = [
  'all',
  'Samarqand shahar',
  'Urgut tumani',
  'Kattaqo‘rg‘on tumani',
  'Pastdarg‘om tumani',
  'Toyloq tumani',
  'Jomboy tumani',
  'Bulung‘ur tumani',
];

export default function SuperAdminAiHubPage() {
  const [tab, setTab] = useState<AiTab>('forecast');
  const [statusData, setStatusData] = useState<Awaited<ReturnType<typeof api.ai.status>> | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Prophet + LSTM state
  const [horizonDays, setHorizonDays] = useState(14);
  const [forecastService, setForecastService] = useState('all');
  const [forecastDistrict, setForecastDistrict] = useState('all');
  const [forecastData, setForecastData] = useState<Awaited<ReturnType<typeof api.ai.forecastDemand>> | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  // XGBoost state
  const [xgbTrainResult, setXgbTrainResult] = useState<Awaited<ReturnType<typeof api.ai.trainMatching>> | null>(null);
  const [xgbPredResult, setXgbPredResult] = useState<Awaited<ReturnType<typeof api.ai.predictMatching>> | null>(null);
  const [xgbService, setXgbService] = useState('house_cleaning');
  const [xgbMode, setXgbMode] = useState<'single' | 'brigade'>('single');
  const [xgbLoading, setXgbLoading] = useState(false);

  // Tesseract OCR state
  const [ocrExpectedName, setOcrExpectedName] = useState('');
  const [ocrExpectedPassport, setOcrExpectedPassport] = useState('');
  const [ocrExpectedPinfl, setOcrExpectedPinfl] = useState('');
  const [ocrFileBase64, setOcrFileBase64] = useState<string | null>(null);
  const [ocrFileName, setOcrFileName] = useState<string>('');
  const [ocrResult, setOcrResult] = useState<Awaited<ReturnType<typeof api.ai.runKycOcr>> | null>(null);
  const [ocrHistory, setOcrHistory] = useState<Awaited<ReturnType<typeof api.ai.listKycOcr>>['items']>([]);
  const [ocrLoading, setOcrLoading] = useState(false);

  // Safety IsolationForest + XGBoost state
  const [safetyData, setSafetyData] = useState<Awaited<ReturnType<typeof api.ai.analyzeSafety>> | null>(null);
  const [safetyCustomText, setSafetyCustomText] = useState('');
  const [safetyLoading, setSafetyLoading] = useState(false);

  // Local LLaMA state
  const [llamaLogs, setLlamaLogs] = useState<Awaited<ReturnType<typeof api.ai.listAssistantLogs>> | null>(null);
  const [llamaPrompt, setLlamaPrompt] = useState('');
  const [llamaLang, setLlamaLang] = useState<'uz' | 'ru' | 'en'>('uz');
  const [llamaTestReply, setLlamaTestReply] = useState<Awaited<ReturnType<typeof api.ai.chatAssistant>> | null>(null);
  const [llamaLoading, setLlamaLoading] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);

  const loadStatus = async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await api.ai.status();
      setStatusData(res);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Python AI xizmati bilan aloqa xatosi');
    } finally {
      setStatusLoading(false);
    }
  };

  const loadForecast = async (h = horizonDays, svc = forecastService, dist = forecastDistrict) => {
    setForecastLoading(true);
    setActionError(null);
    try {
      const res = await api.ai.forecastDemand({
        horizonDays: h,
        serviceType: svc,
        district: dist,
      });
      setForecastData(res);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Prophet + LSTM prognoz xatosi');
    } finally {
      setForecastLoading(false);
    }
  };

  const runXgbTrain = async () => {
    setXgbLoading(true);
    setActionError(null);
    try {
      const trained = await api.ai.trainMatching();
      setXgbTrainResult(trained);
      const pred = await api.ai.predictMatching({
        serviceType: xgbService,
        orderMode: xgbMode,
        limit: 10,
      });
      setXgbPredResult(pred);
      void loadStatus();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'XGBoost train xatosi');
    } finally {
      setXgbLoading(false);
    }
  };

  const runXgbPredict = async (svc = xgbService, mode = xgbMode) => {
    setXgbLoading(true);
    setActionError(null);
    try {
      const pred = await api.ai.predictMatching({
        serviceType: svc,
        orderMode: mode,
        limit: 10,
      });
      setXgbPredResult(pred);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'XGBoost predict xatosi');
    } finally {
      setXgbLoading(false);
    }
  };

  const loadOcrHistory = async () => {
    try {
      const res = await api.ai.listKycOcr({ limit: 15 });
      setOcrHistory(res.items);
    } catch {
      /* ignore */
    }
  };

  const handleOcrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setOcrFileBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const runOcrScan = async () => {
    if (!ocrFileBase64) return;
    setOcrLoading(true);
    setActionError(null);
    try {
      const res = await api.ai.runKycOcr({
        imageBase64: ocrFileBase64,
        expectedName: ocrExpectedName.trim() || undefined,
        expectedPassport: ocrExpectedPassport.trim() || undefined,
        expectedPinfl: ocrExpectedPinfl.trim() || undefined,
      });
      setOcrResult(res);
      void loadOcrHistory();
      void loadStatus();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Tesseract OCR xatosi');
    } finally {
      setOcrLoading(false);
    }
  };

  const runSafetyScan = async (customText?: string) => {
    setSafetyLoading(true);
    setActionError(null);
    try {
      const res = await api.ai.analyzeSafety({
        customText: customText?.trim() || undefined,
        sourceType: customText?.trim() ? 'manual_test' : 'db_scan',
      });
      setSafetyData(res);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Xavfsizlik AI tahlili xatosi');
    } finally {
      setSafetyLoading(false);
    }
  };

  const loadLlamaLogs = async () => {
    try {
      const res = await api.ai.listAssistantLogs(25);
      setLlamaLogs(res);
    } catch {
      /* ignore */
    }
  };

  const runLlamaPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!llamaPrompt.trim()) return;
    setLlamaLoading(true);
    setActionError(null);
    try {
      const res = await api.ai.chatAssistant({
        message: llamaPrompt.trim(),
        lang: llamaLang,
      });
      setLlamaTestReply(res);
      setLlamaPrompt('');
      void loadLlamaLogs();
      void loadStatus();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Local LLaMA xatosi');
    } finally {
      setLlamaLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
    void loadForecast(14, 'all', 'all');
  }, []);

  useEffect(() => {
    if (tab === 'xgboost' && !xgbPredResult) {
      void runXgbPredict();
    } else if (tab === 'ocr') {
      void loadOcrHistory();
    } else if (tab === 'safety' && !safetyData) {
      void runSafetyScan();
    } else if (tab === 'llama' && !llamaLogs) {
      void loadLlamaLogs();
    }
  }, [tab]);

  // Combine historical & forecasted series for Recharts ComposedChart
  const combinedChartData = React.useMemo(() => {
    if (!forecastData) return [];
    const hist = forecastData.history.slice(-21).map((h) => ({
      date: h.date.slice(5),
      actual: h.actual,
      prophet: null as number | null,
      prophet_upper: null as number | null,
      lstm: null as number | null,
      ensemble: null as number | null,
    }));
    const fut = forecastData.forecast.map((f) => ({
      date: f.date.slice(5),
      actual: null as number | null,
      prophet: f.prophet,
      prophet_upper: f.prophet_upper,
      lstm: f.lstm,
      ensemble: f.ensemble,
    }));
    return [...hist, ...fut];
  }, [forecastData]);

  const featureImportanceChart = React.useMemo(() => {
    const map =
      xgbTrainResult?.feature_importances ||
      ((xgbPredResult?.model_meta as { feature_importances?: Record<string, number> } | undefined)
        ?.feature_importances ??
        {});
    return Object.entries(map)
      .map(([name, value]) => ({ feature: name, importance: Math.round(Number(value) * 1000) / 10 }))
      .sort((a, b) => b.importance - a.importance);
  }, [xgbTrainResult, xgbPredResult]);

  return (
    <DashboardLayout title="AI / ML Markazi">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#102833] text-white shadow-lg">
              <BrainCircuit className="h-6 w-6 text-[#c6a15b]" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground tracking-tight">
                AI / ML Intellektual Markazi
              </h1>
              <p className="text-xs text-muted-foreground">
                Real XGBoost • Meta Prophet • PyTorch LSTM • Tesseract OCR • Local LLaMA
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadStatus()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-xs font-bold hover:bg-secondary"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
            Holatni yangilash
          </button>
        </div>

        {/* 5 Real Engine Status Cards */}
        {statusError ? (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
            {statusError}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" data-testid="ai-engines-status">
            {[
              {
                key: 'xgboost',
                name: 'XGBoost',
                ver: statusData?.engines.xgboost.version || '...',
                ready: Boolean(statusData?.ok),
                sub: statusData?.engines.xgboost.trained ? 'Model o‘qitilgan' : 'Tayyor (auto-train)',
              },
              {
                key: 'prophet',
                name: 'Meta Prophet',
                ver: statusData?.engines.prophet.version || '...',
                ready: Boolean(statusData?.engines.prophet.available),
                sub: 'Vaqt qatori prognozi',
              },
              {
                key: 'lstm',
                name: 'PyTorch LSTM',
                ver: statusData?.engines.lstm.version || '...',
                ready: Boolean(statusData?.engines.lstm.available),
                sub: 'Neyron tarmoq (sequence)',
              },
              {
                key: 'tesseract',
                name: 'Tesseract OCR',
                ver: statusData?.engines.tesseract.version || '...',
                ready: Boolean(statusData?.engines.tesseract.available),
                sub: `KYC skan: ${statusData?.dbStats?.ocrScans ?? 0}`,
              },
              {
                key: 'llama',
                name: 'Local LLaMA',
                ver: statusData?.engines.local_llama.model_name?.replace('.gguf', '') || 'GGUF',
                ready: Boolean(statusData?.engines.local_llama.model_exists),
                sub: `Suhbatlar: ${statusData?.dbStats?.assistantMessages ?? 0}`,
              },
            ].map((e) => (
              <div
                key={e.key}
                className="rounded-2xl border border-border bg-card p-4 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-foreground">{e.name}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      e.ready
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {e.ready ? 'LIVE' : '...'}
                  </span>
                </div>
                <p className="font-mono text-[11px] font-bold text-[#1a7c78] truncate">{e.ver}</p>
                <p className="text-[11px] text-muted-foreground">{e.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-1.5">
          {[
            { id: 'forecast' as const, label: 'Prophet + LSTM Prognoz', icon: TrendingUp },
            { id: 'xgboost' as const, label: 'XGBoost AI Matching', icon: Users },
            { id: 'ocr' as const, label: 'Tesseract OCR (KYC)', icon: FileScan },
            { id: 'safety' as const, label: 'Xavfsizlik va SOS AI', icon: ShieldAlert },
            { id: 'llama' as const, label: 'Local LLaMA Faoliyati', icon: Bot },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`ai-tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                tab === item.id
                  ? 'bg-[#102833] text-white shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        {actionError && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
            {actionError}
          </div>
        )}

        {/* TAB 1: PROPHET + PYTORCH LSTM FORECAST */}
        {tab === 'forecast' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4">
              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1">Prognoz muddati</label>
                <select
                  value={horizonDays}
                  onChange={(e) => setHorizonDays(Number(e.target.value))}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold"
                >
                  <option value={7}>7 kun</option>
                  <option value={14}>14 kun</option>
                  <option value={30}>30 kun</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1">Xizmat turi</label>
                <select
                  value={forecastService}
                  onChange={(e) => setForecastService(e.target.value)}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold"
                >
                  {SERVICE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-muted-foreground mb-1">Tuman / Hudud</label>
                <select
                  value={forecastDistrict}
                  onChange={(e) => setForecastDistrict(e.target.value)}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold"
                >
                  {DISTRICT_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d === 'all' ? 'Barcha tumanlar' : d}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={forecastLoading}
                onClick={() => void loadForecast(horizonDays, forecastService, forecastDistrict)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1a7c78] px-4 py-2 text-xs font-bold text-white hover:bg-[#156562] disabled:opacity-50"
              >
                {forecastLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TrendingUp className="h-3.5 w-3.5" />}
                Prophet + LSTM hisoblash
              </button>
            </div>

            {forecastLoading && !forecastData ? (
              <div className="flex items-center justify-center py-16 gap-3 text-sm font-bold text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin text-[#1a7c78]" />
                Meta Prophet va PyTorch LSTM real SQLite ma’lumotlarida o‘qitilmoqda...
              </div>
            ) : forecastData ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-border border-l-4 border-l-[#1a7c78] bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">Prophet jami ({horizonDays} kun)</p>
                    <p className="mt-1.5 text-2xl font-black text-foreground tabular-nums">
                      {forecastData.summary.prophet_total}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border border-l-4 border-l-[#c6a15b] bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">PyTorch LSTM jami ({horizonDays} kun)</p>
                    <p className="mt-1.5 text-2xl font-black text-foreground tabular-nums">
                      {forecastData.summary.lstm_total}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border border-l-4 border-l-[#102833] bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">Eng yuqori talab kuni</p>
                    <p className="mt-1.5 text-lg font-black text-foreground tabular-nums">
                      {forecastData.summary.peak_day
                        ? `${forecastData.summary.peak_day.date} (${forecastData.summary.peak_day.ensemble})`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border border-l-4 border-l-emerald-600 bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">PyTorch LSTM MSE Loss</p>
                    <p className="mt-1.5 text-sm font-black font-mono text-emerald-700">
                      {forecastData.lstm_meta.initial_mse_loss} → {forecastData.lstm_meta.final_mse_loss}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {forecastData.lstm_meta.architecture} • {forecastData.lstm_meta.epochs} epochs
                    </p>
                  </div>
                </div>

                {/* Main Prophet + LSTM Time Series Chart */}
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-black text-foreground">
                        Vaqt bo‘yicha talab prognozi (Tarix + Prophet + PyTorch LSTM)
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Baza buyurtmalari: {forecastData.source_orders_count} / {forecastData.total_database_orders}
                      </p>
                    </div>
                  </div>
                  <div className="h-[320px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={combinedChartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="prophet_upper"
                          name="Prophet yuqori chegara"
                          fill="#1a7c78"
                          fillOpacity={0.12}
                          stroke="none"
                        />
                        <Bar dataKey="actual" name="Real tarixiy buyurtmalar" fill="#102833" radius={[4, 4, 0, 0]} />
                        <Line
                          type="monotone"
                          dataKey="prophet"
                          name="Prophet prognoz"
                          stroke="#1a7c78"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="lstm"
                          name="PyTorch LSTM prognoz"
                          stroke="#c6a15b"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="ensemble"
                          name="Prophet+LSTM Ansambl"
                          stroke="#2563eb"
                          strokeDasharray="4 4"
                          strokeWidth={2}
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Service & District Breakdowns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                    <h3 className="text-sm font-black text-foreground">Xizmatlar bo‘yicha prognoz</h3>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={forecastData.by_service}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="service_type" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="forecast_next_period" name="Prognoz" fill="#1a7c78" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                    <h3 className="text-sm font-black text-foreground">Tumanlar bo‘yicha prognoz</h3>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={forecastData.by_district}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="district" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="forecast_next_period" name="Prognoz" fill="#c6a15b" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* TAB 2: XGBOOST AI MATCHING */}
        {tab === 'xgboost' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1">Xizmat turi</label>
                  <select
                    value={xgbService}
                    onChange={(e) => setXgbService(e.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold"
                  >
                    {SERVICE_OPTIONS.filter((s) => s.value !== 'all').map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-muted-foreground mb-1">Buyurtma rejimi</label>
                  <select
                    value={xgbMode}
                    onChange={(e) => setXgbMode(e.target.value as 'single' | 'brigade')}
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold"
                  >
                    <option value="single">Yakka ishchi</option>
                    <option value="brigade">Brigada (guruh)</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={xgbLoading}
                  onClick={() => void runXgbPredict(xgbService, xgbMode)}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold hover:bg-secondary disabled:opacity-50"
                >
                  {xgbLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[#1a7c78]" />}
                  XGBoost bilan saralash
                </button>
              </div>
              <button
                type="button"
                disabled={xgbLoading}
                onClick={() => void runXgbTrain()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#102833] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a7c78] disabled:opacity-50"
              >
                {xgbLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Cpu className="h-3.5 w-3.5 text-[#c6a15b]" />}
                XGBoost modelni qayta o‘qitish (Train)
              </button>
            </div>

            {xgbTrainResult && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground font-bold">XGBoost versiya</p>
                  <p className="mt-1 text-xl font-black text-[#1a7c78]">{xgbTrainResult.xgboost_version}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground font-bold">Validation RMSE</p>
                  <p className="mt-1 text-xl font-black font-mono">{xgbTrainResult.validation_rmse}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground font-bold">Validation R²</p>
                  <p className="mt-1 text-xl font-black font-mono text-emerald-700">{xgbTrainResult.validation_r2}</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground font-bold">O‘qitish namunalari</p>
                  <p className="mt-1 text-xl font-black tabular-nums">{xgbTrainResult.samples.total_samples}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <h3 className="text-sm font-black text-foreground">XGBoost Feature Importances (%)</h3>
                {featureImportanceChart.length > 0 ? (
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={featureImportanceChart} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis dataKey="feature" type="category" width={115} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="importance" name="Ulushi (%)" fill="#1a7c78" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Modelni o‘qiting yoki bashorat qiling.</p>
                )}
              </div>

              <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 space-y-3">
                <h3 className="text-sm font-black text-foreground">
                  Real XGBoost moslashtirish natijalari ({xgbPredResult?.recommendations.length ?? 0} ishchi)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="py-2 pr-3">Ishchi</th>
                        <th className="py-2 pr-3">Hudud</th>
                        <th className="py-2 pr-3">Masofa</th>
                        <th className="py-2 pr-3">Reyting</th>
                        <th className="py-2 pr-3">XGBoost Ball</th>
                        <th className="py-2">Sabablar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(xgbPredResult?.recommendations ?? []).map((w) => (
                        <tr key={w.worker_id}>
                          <td className="py-2.5 pr-3 font-bold text-foreground">
                            {w.full_name}
                            {w.brigade_size > 0 && (
                              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                Brigada: {w.brigade_size}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-muted-foreground">{w.district}</td>
                          <td className="py-2.5 pr-3 tabular-nums">{w.distance_km} km</td>
                          <td className="py-2.5 pr-3 tabular-nums">★ {w.rating}</td>
                          <td className="py-2.5 pr-3">
                            <span className="inline-flex rounded-lg bg-[#1a7c78]/15 px-2 py-0.5 font-black text-[#1a7c78] tabular-nums">
                              {w.match_score}%
                            </span>
                          </td>
                          <td className="py-2.5 text-[11px] text-muted-foreground">{w.reasons.join(' • ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TESSERACT OCR */}
        {tab === 'ocr' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-black text-foreground">Tesseract OCR hujjat / sertifikat skaneri</h2>
                <p className="text-xs text-muted-foreground">
                  Pasport, ID-karta yoki sertifikat rasmini yuklang — real Tesseract OCR (uzb+rus+eng) matn va maydonlarni ajratadi.
                </p>
              </div>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-background p-6 text-center hover:border-[#1a7c78]">
                <Upload className="h-6 w-6 text-[#1a7c78]" />
                <span className="text-xs font-bold text-foreground">
                  {ocrFileName || 'Hujjat rasmini tanlang (PNG / JPG / WebP)'}
                </span>
                <input type="file" accept="image/*" onChange={handleOcrFileChange} className="hidden" />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={ocrExpectedName}
                  onChange={(e) => setOcrExpectedName(e.target.value)}
                  placeholder="Kutilgan F.I.Sh. (ixtiyoriy)"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={ocrExpectedPassport}
                  onChange={(e) => setOcrExpectedPassport(e.target.value)}
                  placeholder="Pasport (masalan AA1234567)"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={ocrExpectedPinfl}
                  onChange={(e) => setOcrExpectedPinfl(e.target.value)}
                  placeholder="JSHSHIR (14 raqam)"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
              </div>

              <button
                type="button"
                disabled={!ocrFileBase64 || ocrLoading}
                onClick={() => void runOcrScan()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#102833] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1a7c78] disabled:opacity-40"
              >
                {ocrLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileScan className="h-4 w-4 text-[#c6a15b]" />}
                Tesseract OCR bilan o‘qish
              </button>

              {ocrResult && (
                <div className="rounded-2xl border border-[#1a7c78]/30 bg-[#1a7c78]/5 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-[#102833] dark:text-white">
                      {ocrResult.engine} v{ocrResult.tesseract_version}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                      Ishonchlilik: {ocrResult.confidence}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>F.I.Sh.: <strong>{ocrResult.extracted.full_name || '—'}</strong></div>
                    <div>Pasport: <strong className="font-mono">{ocrResult.extracted.passport_series || ''}{ocrResult.extracted.passport_number || '—'}</strong></div>
                    <div>JSHSHIR: <strong className="font-mono">{ocrResult.extracted.pinfl || '—'}</strong></div>
                    <div>Sanalar: <strong>{ocrResult.extracted.dates.join(', ') || '—'}</strong></div>
                  </div>
                  {ocrResult.cross_check.length > 0 && (
                    <div className="space-y-1">
                      {ocrResult.cross_check.map((c, idx) => (
                        <div
                          key={idx}
                          className={`rounded-lg px-2.5 py-1 font-semibold ${
                            c.matched ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {c.field}: {c.detail}
                        </div>
                      ))}
                    </div>
                  )}
                  <pre className="max-h-36 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-slate-200 whitespace-pre-wrap">
                    {ocrResult.raw_text || '(matn topilmadi)'}
                  </pre>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-foreground">Saqlangan KYC Tesseract OCR tarixi</h3>
                <button
                  type="button"
                  onClick={() => void loadOcrHistory()}
                  className="text-xs font-bold text-[#1a7c78] hover:underline"
                >
                  Yangilash
                </button>
              </div>
              {ocrHistory.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">
                  Hali OCR tekshiruvlari bajarilmagan. Hujjat yuklang yoki KYC navbatidan tekshiring.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
                  {ocrHistory.map((item) => (
                    <div key={item.id} className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">
                          {String((item.extracted as { full_name?: string })?.full_name || item.userId)}
                        </span>
                        <span className="font-mono text-[11px] text-[#1a7c78] font-bold">
                          {item.confidence}% • {item.recommendation}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        Pasport: {String((item.extracted as { passport_series?: string })?.passport_series || '')}
                        {String((item.extracted as { passport_number?: string })?.passport_number || '—')} • JSHSHIR:{' '}
                        {String((item.extracted as { pinfl?: string })?.pinfl || '—')}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-mono">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SAFETY & SOS AI */}
        {tab === 'safety' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={safetyCustomText}
                onChange={(e) => setSafetyCustomText(e.target.value)}
                placeholder="Ixtiyoriy xabar / izoh matnini tekshirish (masalan: 'SOS yordam bering xavfli holat')"
                className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-xs outline-none"
              />
              <button
                type="button"
                disabled={safetyLoading}
                onClick={() => void runSafetyScan(safetyCustomText)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#102833] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a7c78] disabled:opacity-50"
              >
                {safetyLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5 text-[#c6a15b]" />}
                IsolationForest + XGBoost tahlil
              </button>
            </div>

            {safetyData && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">Jami tekshirilgan</p>
                    <p className="mt-1 text-2xl font-black tabular-nums">{safetyData.summary.total}</p>
                  </div>
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                    <p className="text-xs font-bold text-rose-700">XAVFLI</p>
                    <p className="mt-1 text-2xl font-black text-rose-700 tabular-nums">{safetyData.summary.xavfli}</p>
                  </div>
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <p className="text-xs font-bold text-amber-700">SHUBHALI</p>
                    <p className="mt-1 text-2xl font-black text-amber-700 tabular-nums">{safetyData.summary.shubhali}</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <p className="text-xs font-bold text-emerald-700">NORMAL</p>
                    <p className="mt-1 text-2xl font-black text-emerald-700 tabular-nums">{safetyData.summary.normal}</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <h3 className="text-sm font-black text-foreground">
                    SOS, Buyurtma izohlari va Chat xabarlari AI risk tahlili
                  </h3>
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
                    {safetyData.items.map((item, idx) => (
                      <div
                        key={`${item.record_id}-${idx}`}
                        className="rounded-xl border border-border bg-background p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                                item.risk_level === 'xavfli'
                                  ? 'bg-rose-600 text-white'
                                  : item.risk_level === 'shubhali'
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {item.risk_level}
                            </span>
                            <span className="font-bold text-foreground">{item.actor}</span>
                            <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                              {item.source_type}
                            </span>
                            {item.isolation_anomaly && (
                              <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                <AlertTriangle className="h-3 w-3" /> IsolationForest Anomaliya
                              </span>
                            )}
                          </div>
                          <p className="text-foreground break-words">{item.text}</p>
                          {item.matched_keywords.length > 0 && (
                            <p className="text-[11px] text-rose-600 font-semibold">
                              Kalit so‘zlar: {item.matched_keywords.join(', ')}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 text-right font-mono">
                          <p className="text-sm font-black text-foreground">Risk: {item.risk_score}%</p>
                          <p className="text-[10px] text-muted-foreground">
                            P(xavfli)={(item.xgb_probabilities.xavfli * 100).toFixed(0)}%
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 5: LOCAL LLAMA ACTIVITY */}
        {tab === 'llama' && (
          <div className="space-y-5">
            <form onSubmit={runLlamaPrompt} className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Bot className="h-4 w-4 text-[#1a7c78]" /> Local LLaMA jonli sinov (Real GGUF)
                </h3>
                <select
                  value={llamaLang}
                  onChange={(e) => setLlamaLang(e.target.value as 'uz' | 'ru' | 'en')}
                  className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold"
                >
                  <option value="uz">O‘zbekcha</option>
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={llamaPrompt}
                  onChange={(e) => setLlamaPrompt(e.target.value)}
                  placeholder="Local LLaMA ga savol bering (masalan: Samarqandda nechta ishchi va brigada bor?)"
                  className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs outline-none"
                />
                <button
                  type="submit"
                  disabled={llamaLoading || !llamaPrompt.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1a7c78] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#156562] disabled:opacity-40"
                >
                  {llamaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Yuborish
                </button>
              </div>
              {llamaTestReply && (
                <div className="rounded-xl border border-[#1a7c78]/30 bg-[#1a7c78]/5 p-3.5 text-xs space-y-1.5">
                  <p className="font-semibold text-foreground whitespace-pre-wrap">{llamaTestReply.reply}</p>
                  <p className="text-[10px] font-mono text-muted-foreground">
                    Model: {llamaTestReply.model} • Vaqt: {Math.round(llamaTestReply.latency_ms)} ms • Tokenlar:{' '}
                    {llamaTestReply.usage?.total_tokens ?? 0}
                  </p>
                </div>
              )}
            </form>

            {llamaLogs && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">Jami suhbatlar</p>
                    <p className="mt-1 text-2xl font-black tabular-nums">{llamaLogs.summary.totalConversations}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">O‘rtacha javob vaqti</p>
                    <p className="mt-1 text-2xl font-black tabular-nums">{llamaLogs.summary.avgLatencyMs} ms</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-xs font-bold text-muted-foreground">Jami tokenlar</p>
                    <p className="mt-1 text-2xl font-black tabular-nums">{llamaLogs.summary.totalTokens}</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#1a7c78]" /> So‘nggi Local LLaMA muloqotlari
                    </h3>
                    <button
                      type="button"
                      onClick={() => void loadLlamaLogs()}
                      className="text-xs font-bold text-[#1a7c78] hover:underline"
                    >
                      Yangilash
                    </button>
                  </div>
                  {llamaLogs.items.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">Hali muloqotlar yo‘q.</p>
                  ) : (
                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
                      {llamaLogs.items.map((row) => (
                        <div key={row.id} className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="font-bold text-foreground">
                              [{row.lang.toUpperCase()}] {row.userRole || 'guest'}
                            </span>
                            <span className="font-mono">
                              {row.latencyMs}ms • {row.totalTokens} tok • {new Date(row.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="font-semibold text-foreground">Savol: {row.userMessage}</p>
                          <p className="text-muted-foreground">Javob: {row.assistantReply}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
