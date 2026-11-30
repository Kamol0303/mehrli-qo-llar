import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export interface AiEngineHealth {
  ok: boolean;
  engines: {
    xgboost: {
      engine: string;
      version?: string;
      trained: boolean;
      meta?: Record<string, unknown> | null;
    };
    prophet: {
      engine: string;
      version?: string;
      available: boolean;
    };
    lstm: {
      engine: string;
      version?: string;
      available: boolean;
    };
    tesseract: {
      engine: string;
      version?: string;
      available: boolean;
      languages?: string;
    };
    local_llama: {
      engine: string;
      model_path?: string;
      model_name?: string;
      model_exists: boolean;
      loaded: boolean;
      calls_served?: number;
    };
  };
}

class PythonAiBridge {
  private proc: ChildProcess | null = null;
  private startPromise: Promise<void> | null = null;
  private port: number;
  private readonly internalToken: string;
  private baseUrl: string;
  private readonly pythonBin: string;
  private readonly aiDir: string;
  private shuttingDown = false;

  constructor() {
    this.port = Number(process.env.AI_SERVICE_PORT || 8001);
    this.internalToken = process.env.AI_INTERNAL_TOKEN?.trim() || randomBytes(24).toString('hex');
    this.baseUrl = `http://127.0.0.1:${this.port}`;
    this.aiDir = resolve(process.cwd(), 'ai_service');

    const envBin = process.env.AI_PYTHON_BIN?.trim();
    const workspaceVenv = resolve(process.cwd(), '.venv', 'bin', 'python');
    if (envBin && existsSync(envBin)) {
      this.pythonBin = envBin;
    } else if (existsSync(workspaceVenv)) {
      this.pythonBin = workspaceVenv;
    } else if (existsSync('/opt/ai-venv/bin/python')) {
      this.pythonBin = '/opt/ai-venv/bin/python';
    } else {
      this.pythonBin = 'python3';
    }
  }

  setPort(port: number): void {
    if (this.proc && this.proc.exitCode === null && !this.proc.killed) {
      return;
    }
    this.port = port;
    this.baseUrl = `http://127.0.0.1:${this.port}`;
  }

  private async isAlive(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${this.baseUrl}/health`, {
        headers: { 'X-AI-Internal-Token': this.internalToken },
        signal: controller.signal,
      });
      clearTimeout(t);
      return res.ok;
    } catch {
      return false;
    }
  }

  hasPythonRuntime(): boolean {
    const envBin = process.env.AI_PYTHON_BIN?.trim();
    if (envBin && existsSync(envBin)) return true;
    return existsSync('/opt/ai-venv/bin/python');
  }

  async ensureRunning(): Promise<void> {
    if (await this.isAlive()) return;
    if (this.startPromise) return this.startPromise;

    this.startPromise = this.spawnAndWait().finally(() => {
      this.startPromise = null;
    });
    return this.startPromise;
  }

  private resolvePythonBin(): string {
    const envBin = process.env.AI_PYTHON_BIN?.trim();
    const workspaceVenv = resolve(process.cwd(), '.venv', 'bin', 'python');
    if (envBin && existsSync(envBin)) return envBin;
    if (existsSync(workspaceVenv)) return workspaceVenv;
    if (existsSync('/opt/ai-venv/bin/python')) return '/opt/ai-venv/bin/python';
    return this.pythonBin;
  }

  private async spawnAndWait(): Promise<void> {
    if (this.shuttingDown) throw new Error('AI service is shutting down');

    // Clean up any dead handle before starting a fresh loopback worker
    if (this.proc && this.proc.exitCode === null && !this.proc.killed) {
      try {
        this.proc.kill('SIGTERM');
      } catch {
        /* ignore */
      }
    }

    const args = [
      '-m',
      'uvicorn',
      'main:app',
      '--host',
      '127.0.0.1',
      '--port',
      String(this.port),
      '--log-level',
      'warning',
    ];

    const pythonBin = this.resolvePythonBin();
    const child = spawn(pythonBin, args, {
      cwd: this.aiDir,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        AI_INTERNAL_TOKEN: this.internalToken,
        PYTHONUNBUFFERED: '1',
      },
    });

    this.proc = child;
    let stderrTail = '';
    child.stderr?.on('data', (chunk: Buffer) => {
      const txt = chunk.toString('utf8');
      stderrTail = (stderrTail + txt).slice(-1200);
    });
    child.on('exit', () => {
      if (this.proc === child) {
        this.proc = null;
      }
    });

    const deadline = Date.now() + 25_000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`Python AI service exited early (${child.exitCode}): ${stderrTail.trim()}`);
      }
      if (await this.isAlive()) {
        return;
      }
      await new Promise((r) => setTimeout(r, 350));
    }

    throw new Error(`Python AI service health timeout on ${this.baseUrl}: ${stderrTail.trim()}`);
  }

  shutdown(): void {
    this.shuttingDown = true;
    if (this.proc && !this.proc.killed) {
      try {
        this.proc.kill('SIGTERM');
      } catch {
        /* ignore */
      }
      this.proc = null;
    }
  }

  private async request<T>(
    path: string,
    options: { method?: 'GET' | 'POST'; body?: unknown; timeoutMs?: number } = {},
  ): Promise<T> {
    await this.ensureRunning();
    const timeoutMs = options.timeoutMs ?? 90_000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers: Record<string, string> = {
        'X-AI-Internal-Token': this.internalToken,
      };
      let payload: string | undefined;
      if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(options.body);
      }

      const res = await fetch(`${this.baseUrl}${path}`, {
        method: options.method ?? 'POST',
        headers,
        body: payload,
        signal: controller.signal,
      });

      const raw = await res.text();
      let parsed: unknown = null;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        parsed = { detail: raw };
      }

      if (!res.ok) {
        const msg =
          parsed && typeof parsed === 'object' && 'detail' in parsed
            ? String((parsed as { detail: unknown }).detail)
            : `Python AI service error (${res.status})`;
        throw new Error(msg);
      }
      return parsed as T;
    } finally {
      clearTimeout(timer);
    }
  }

  getHealth(): Promise<AiEngineHealth> {
    return this.request<AiEngineHealth>('/health', { method: 'GET', timeoutMs: 15_000 });
  }

  trainMatching(dbPath: string): Promise<Record<string, unknown>> {
    return this.request('/matching/train', {
      method: 'POST',
      body: { db_path: dbPath },
      timeoutMs: 60_000,
    });
  }

  predictMatching(params: {
    service_type: string;
    lat: number;
    lng: number;
    order_mode?: string;
    limit?: number;
    db_path: string;
  }): Promise<Record<string, unknown>> {
    return this.request('/matching/predict', {
      method: 'POST',
      body: params,
      timeoutMs: 45_000,
    });
  }

  forecastDemand(params: {
    horizon_days: number;
    service_type?: string | null;
    district?: string | null;
    db_path: string;
  }): Promise<Record<string, unknown>> {
    return this.request('/forecast/demand', {
      method: 'POST',
      body: params,
      timeoutMs: 90_000,
    });
  }

  runKycOcr(params: {
    image_base64: string;
    expected_name?: string | null;
    expected_passport?: string | null;
    expected_pinfl?: string | null;
  }): Promise<Record<string, unknown>> {
    return this.request('/kyc/ocr', {
      method: 'POST',
      body: params,
      timeoutMs: 45_000,
    });
  }

  chatAssistant(params: {
    message: string;
    lang: string;
    history?: Array<{ role: string; content: string }>;
    user_id?: string | null;
    db_path: string;
  }): Promise<Record<string, unknown>> {
    return this.request('/assistant/chat', {
      method: 'POST',
      body: params,
      timeoutMs: 120_000,
    });
  }

  analyzeSafety(params: {
    custom_text?: string | null;
    source_type?: string;
    db_path: string;
  }): Promise<Record<string, unknown>> {
    return this.request('/safety/analyze', {
      method: 'POST',
      body: params,
      timeoutMs: 45_000,
    });
  }
}

export const aiBridge = new PythonAiBridge();

// Ensure child Python service is terminated cleanly on process exit
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.once(sig, () => {
    aiBridge.shutdown();
  });
}
