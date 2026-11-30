import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  Bot,
  User,
  Loader2,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Briefcase,
  Users,
  AlertTriangle,
  Send,
  Cpu,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import ReactMarkdown from 'react-markdown';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  meta?: { model?: string; latencyMs?: number };
}

type LangCode = 'uz' | 'ru' | 'en';

const QUICK_PROMPTS: Record<
  LangCode,
  Array<{ key: string; label: string; text: string; icon: 'order' | 'brigade' | 'kyc' | 'sos' }>
> = {
  uz: [
    { key: 'order', icon: 'order', label: 'Buyurtma berish', text: 'Uy tozalash uchun qanday buyurtma bersam bo‘ladi?' },
    { key: 'brigade', icon: 'brigade', label: 'Brigada (15–20 kishi)', text: '15-20 kishilik brigadani qanday chaqirish mumkin?' },
    { key: 'kyc', icon: 'kyc', label: 'KYC tasdiqlash', text: 'Ishchi sifatida KYC tekshiruvdan qanday o‘taman?' },
    { key: 'sos', icon: 'sos', label: 'Xavfsizlik / SOS', text: 'Ish paytida xavfsizlik va SOS tugmasi qanday ishlaydi?' },
  ],
  ru: [
    { key: 'order', icon: 'order', label: 'Создать заказ', text: 'Как оформить заказ на уборку дома?' },
    { key: 'brigade', icon: 'brigade', label: 'Бригада (15–20 чел.)', text: 'Как вызвать бригаду из 15-20 работников?' },
    { key: 'kyc', icon: 'kyc', label: 'KYC проверка', text: 'Как пройти KYC верификацию работнику?' },
    { key: 'sos', icon: 'sos', label: 'Безопасность / SOS', text: 'Как работает безопасность и кнопка SOS во время заказа?' },
  ],
  en: [
    { key: 'order', icon: 'order', label: 'Place an order', text: 'How do I book a house cleaning order?' },
    { key: 'brigade', icon: 'brigade', label: 'Brigade (15–20)', text: 'How can I request a 15-20 worker brigade?' },
    { key: 'kyc', icon: 'kyc', label: 'KYC verification', text: 'How do I complete KYC verification as a worker?' },
    { key: 'sos', icon: 'sos', label: 'Safety / SOS', text: 'How do safety monitoring and the SOS button work?' },
  ],
};

const WELCOME_TEXT: Record<LangCode, (name: string) => string> = {
  uz: (name) =>
    `Assalomu alaykum${name ? `, **${name}**` : ''}! Men **Mehrli Qo‘llar** 24/7 **Local LLaMA** AI yordamchisiman. Buyurtmalar, 15–20 kishilik brigadalar, tariflar, KYC va xavfsizlik bo‘yicha savol bering.`,
  ru: (name) =>
    `Здравствуйте${name ? `, **${name}**` : ''}! Я круглосуточный **Local LLaMA** AI-помощник **Mehrli Qo‘llar**. Задайте вопрос о заказах, бригадах, тарифах, KYC или безопасности.`,
  en: (name) =>
    `Hello${name ? `, **${name}**` : ''}! I am the 24/7 **Local LLaMA** assistant for **Mehrli Qo‘llar**. Ask about orders, 15–20 worker brigades, tariffs, KYC verification, or safety.`,
};

export default function ChatAssistant() {
  const { i18n } = useTranslation();
  const rawLang = (i18n.language || 'uz').slice(0, 2).toLowerCase();
  const lang: LangCode = rawLang === 'ru' || rawLang === 'en' ? rawLang : 'uz';
  const { profile } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    { role: 'assistant', content: WELCOME_TEXT[lang](profile?.fullName || '') },
  ]);
  const [loading, setLoading] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [activeModel, setActiveModel] = useState<string>('Llama-3.2-1B-Instruct (Local)');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [{ role: 'assistant', content: WELCOME_TEXT[lang](profile?.fullName || '') }];
      }
      return prev;
    });
  }, [lang, profile?.fullName]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    const historyForApi = messages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, { role: 'user', content: clean }]);
    setInputMessage('');
    setLoading(true);

    try {
      const res = await api.ai.chatAssistant({
        message: clean,
        lang,
        history: historyForApi,
      });
      if (res.model) setActiveModel(res.model);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          meta: {
            model: res.model,
            latencyMs: Math.round(res.latency_ms),
          },
        },
      ]);
    } catch (err) {
      const errMsg =
        err instanceof Error && err.message
          ? err.message
          : lang === 'ru'
            ? 'Локальная модель LLaMA временно занята. Попробуйте через пару секунд.'
            : lang === 'en'
              ? 'Local LLaMA is busy right now. Please retry in a few seconds.'
              : 'Local LLaMA modeli hozir band. Bir necha soniyadan so‘ng qayta urinib ko‘ring.';
      setMessages((prev) => [...prev, { role: 'assistant', content: `⚠️ ${errMsg}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputMessage);
  };

  const renderIcon = (kind: 'order' | 'brigade' | 'kyc' | 'sos') => {
    switch (kind) {
      case 'order':
        return <Briefcase size={14} className="text-[#1a7c78]" />;
      case 'brigade':
        return <Users size={14} className="text-[#c6a15b]" />;
      case 'kyc':
        return <ShieldCheck size={14} className="text-emerald-400" />;
      case 'sos':
        return <AlertTriangle size={14} className="text-rose-400" />;
    }
  };

  const quickItems = QUICK_PROMPTS[lang];

  return (
    <>
      <motion.button
        type="button"
        data-testid="local-llama-fab"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Local LLaMA AI Assistant"
        className="fixed bottom-5 right-5 z-[90] flex h-14 w-14 items-center justify-center rounded-2xl bg-[#102833] text-white shadow-2xl ring-2 ring-[#c6a15b]/70 hover:bg-[#1a7c78] transition-colors"
      >
        {isOpen ? <X size={24} /> : <Sparkles size={24} className="text-[#c6a15b]" />}
        {!isOpen && (
          <span className="absolute -top-2 -right-2 rounded-lg bg-[#1a7c78] px-1.5 py-0.5 text-[9px] font-black tracking-wider text-white shadow">
            LLaMA
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-testid="local-llama-drawer"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            className={`fixed bottom-22 right-4 sm:right-5 z-[95] flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0f222c] text-slate-100 shadow-2xl transition-all duration-200 ${
              isExpanded
                ? 'w-[calc(100vw-2rem)] sm:w-[540px] h-[min(78vh,680px)]'
                : 'w-[calc(100vw-2rem)] sm:w-[390px] h-[min(74vh,560px)]'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#102833] px-4 py-3.5 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1a7c78]/30 border border-[#c6a15b]/40">
                  <Bot size={20} className="text-[#c6a15b]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-white truncate">Local LLaMA 24/7</h3>
                  <div className="flex items-center gap-1.5 text-[10px] text-emerald-300 font-semibold truncate">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <span className="truncate">{activeModel}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                      msg.role === 'assistant'
                        ? 'bg-[#1a7c78]/25 border-[#1a7c78]/40 text-[#c6a15b]'
                        : 'bg-slate-700/60 border-slate-500/40 text-white'
                    }`}
                  >
                    {msg.role === 'assistant' ? <Bot size={14} /> : <User size={14} />}
                  </div>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'assistant'
                        ? 'rounded-tl-none bg-slate-800/90 border border-white/10 text-slate-100'
                        : 'rounded-tr-none bg-[#1a7c78] text-white'
                    }`}
                  >
                    <div className="prose prose-xs prose-invert max-w-none [&_p]:my-1 [&_strong]:text-white">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                    {msg.meta?.latencyMs ? (
                      <div className="mt-1.5 flex items-center gap-1 text-[9px] text-slate-400 font-mono">
                        <Cpu size={10} />
                        <span>
                          {msg.meta.model || 'Local LLaMA'} • {(msg.meta.latencyMs / 1000).toFixed(1)}s
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1a7c78]/25 border border-[#1a7c78]/40 text-[#c6a15b]">
                    <Bot size={14} />
                  </div>
                  <div className="rounded-2xl rounded-tl-none bg-slate-800/90 border border-white/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-300">
                    <Loader2 size={14} className="animate-spin text-[#c6a15b]" />
                    <span>
                      {lang === 'ru'
                        ? 'Local LLaMA формирует ответ...'
                        : lang === 'en'
                          ? 'Local LLaMA is generating a reply...'
                          : 'Local LLaMA javob tayyorlamoqda...'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick prompts + input */}
            <div className="border-t border-white/10 bg-[#102833] p-3.5 shrink-0 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                {quickItems.map((q) => (
                  <button
                    key={q.key}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendMessage(q.text)}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-800/70 px-2.5 py-2 text-left text-[11px] font-semibold text-slate-200 hover:bg-slate-700/80 disabled:opacity-40 transition-colors"
                  >
                    {renderIcon(q.icon)}
                    <span className="truncate">{q.label}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="relative">
                <input
                  type="text"
                  data-testid="local-llama-input"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={
                    lang === 'ru'
                      ? 'Напишите вопрос Local LLaMA...'
                      : lang === 'en'
                        ? 'Ask Local LLaMA anything...'
                        : 'Local LLaMA ga savolingizni yozing...'
                  }
                  disabled={loading}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/90 py-2.5 pl-3.5 pr-11 text-xs text-white placeholder:text-slate-400 outline-none focus:border-[#c6a15b]"
                />
                <button
                  type="submit"
                  data-testid="local-llama-send"
                  disabled={loading || !inputMessage.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[#1a7c78] p-2 text-white hover:bg-[#156562] disabled:opacity-40"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
