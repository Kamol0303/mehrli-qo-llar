import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  User,
  Loader2,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Briefcase,
  Users,
  AlertTriangle,
  Send,
  MessageCircleHeart,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ReactMarkdown from 'react-markdown';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
  meta?: { latencyMs?: number };
}

type LangCode = 'uz' | 'ru' | 'en';

const ASSISTANT_COPY: Record<
  LangCode,
  {
    name: string;
    fabLabel: string;
    subtitle: string;
    welcome: (name: string) => string;
    busy: string;
    thinking: string;
    placeholder: string;
    ariaOpen: string;
    ariaExpand: string;
    ariaClose: string;
    ariaSend: string;
  }
> = {
  uz: {
    name: 'Mehrli Yordamçi',
    fabLabel: 'Yordamçi',
    subtitle: '24/7 aqlli yordamçi',
    welcome: (name) =>
      `Assalomu alaykum${name ? `, **${name}**` : ''}! Men **Mehrli Qöllar**ning 24/7 aqlli yordamçisiman. Buyurtmalar, 15–20 kişilik brigadalar, tariflar, KYC va xavfsizlik böyiça savol bering.`,
    busy: 'Yordamçi hozir band. Bir neça soniyadan söng qayta urinib köring.',
    thinking: 'Javob tayyorlanmoqda...',
    placeholder: 'Savolingizni yozing...',
    ariaOpen: 'Mehrli Yordamçi çatini oçiş',
    ariaExpand: 'Oynani kattalashtirish',
    ariaClose: 'Yopiş',
    ariaSend: 'Xabar yuborish',
  },
  ru: {
    name: 'Помощник Mehrli',
    fabLabel: 'Помощник',
    subtitle: 'Умный помощник 24/7',
    welcome: (name) =>
      `Здравствуйте${name ? `, **${name}**` : ''}! Я круглосуточный умный помощник **Mehrli Qöllar**. Задайте вопрос о заказах, бригадах, тарифах, KYC или безопасности.`,
    busy: 'Помощник временно занят. Попробуйте через пару секунд.',
    thinking: 'Готовим ответ...',
    placeholder: 'Напишите ваш вопрос...',
    ariaOpen: 'Открыть чат Помощника Mehrli',
    ariaExpand: 'Развернуть окно',
    ariaClose: 'Закрыть',
    ariaSend: 'Отправить сообщение',
  },
  en: {
    name: 'Mehrli Assistant',
    fabLabel: 'Assistant',
    subtitle: '24/7 smart assistant',
    welcome: (name) =>
      `Hello${name ? `, **${name}**` : ''}! I am the 24/7 smart assistant for **Mehrli Qöllar**. Ask about orders, 15–20 worker brigades, tariffs, KYC verification, or safety.`,
    busy: 'Assistant is busy right now. Please retry in a few seconds.',
    thinking: 'Preparing your answer...',
    placeholder: 'Ask a question...',
    ariaOpen: 'Open Mehrli Assistant chat',
    ariaExpand: 'Toggle expand',
    ariaClose: 'Close',
    ariaSend: 'Send message',
  },
};

const QUICK_PROMPTS: Record<
  LangCode,
  Array<{ key: string; label: string; text: string; icon: 'order' | 'brigade' | 'kyc' | 'sos' }>
> = {
  uz: [
    { key: 'order', icon: 'order', label: 'Buyurtma beriş', text: 'Uy tozalaş uçun qanday buyurtma bersam böladi?' },
    { key: 'brigade', icon: 'brigade', label: 'Brigada (15–20 kishi)', text: '15-20 kishilik brigadani qanday chaqirish mumkin?' },
    { key: 'kyc', icon: 'kyc', label: 'KYC tasdiqlaş', text: 'Işçi sifatida KYC tekşiruvdan qanday ötaman?' },
    { key: 'sos', icon: 'sos', label: 'Xavfsizlik / SOS', text: 'Iş paytida xavfsizlik va SOS tugmasi qanday işlaydi?' },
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

function BrandLogoAvatar({ alt, sizeClass = 'h-7 w-7' }: { alt: string; sizeClass?: string }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div className={`flex ${sizeClass} items-center justify-center rounded-xl bg-[#1a7c78] text-white`}>
        <MessageCircleHeart className="h-4 w-4 text-[#c6a15b]" />
      </div>
    );
  }

  return (
    <img
      src="/assets/brand/logo.png"
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${sizeClass} object-contain`}
    />
  );
}

export default function ChatAssistant() {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();
  const isHomeMap = pathname === '/xarita' || pathname === '/map' || pathname === '/buyurtma';
  const rawLang = (i18n.language || 'uz').slice(0, 2).toLowerCase();
  const lang: LangCode = rawLang === 'ru' || rawLang === 'en' ? rawLang : 'uz';
  const copy = ASSISTANT_COPY[lang];
  const { profile } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    { role: 'assistant', content: ASSISTANT_COPY[lang].welcome(profile?.fullName || '') },
  ]);
  const [loading, setLoading] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [{ role: 'assistant', content: ASSISTANT_COPY[lang].welcome(profile?.fullName || '') }];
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
      .filter((m) => !m.isError)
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
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          meta: {
            latencyMs: Math.round(res.latency_ms),
          },
        },
      ]);
    } catch (err) {
      const errMsg = err instanceof Error && err.message ? err.message : copy.busy;
      setMessages((prev) => [...prev, { role: 'assistant', content: errMsg, isError: true }]);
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
        return <Briefcase size={14} className="text-[#1a7c78] shrink-0" />;
      case 'brigade':
        return <Users size={14} className="text-[#c6a15b] shrink-0" />;
      case 'kyc':
        return <ShieldCheck size={14} className="text-emerald-400 shrink-0" />;
      case 'sos':
        return <AlertTriangle size={14} className="text-rose-400 shrink-0" />;
    }
  };

  const quickItems = QUICK_PROMPTS[lang];

  return (
    <>
      <motion.button
        type="button"
        data-testid="local-llama-fab"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? copy.ariaClose : copy.ariaOpen}
        aria-expanded={isOpen}
        className={`fixed right-4 md:right-5 md:top-auto md:bottom-5 z-[620] flex min-h-[44px] items-center justify-center rounded-2xl bg-[#102833] text-white shadow-xl ring-2 ring-[#c6a15b]/75 hover:bg-[#143544] transition-colors ${
          isHomeMap
            ? 'top-[calc(env(safe-area-inset-top)+4.35rem)]'
            : 'bottom-[calc(env(safe-area-inset-bottom)+1.25rem)]'
        } ${
          isOpen ? 'w-[44px] p-0' : 'gap-2 pl-1.5 pr-3 py-1'
        }`}
      >
        {isOpen ? (
          <X size={20} />
        ) : (
          <>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
              <BrandLogoAvatar alt="Mehrli Qöllar" sizeClass="h-full w-full" />
            </span>
            <span className="hidden sm:inline text-xs font-extrabold tracking-tight text-white whitespace-nowrap">
              {copy.name}
            </span>
            <span className="sm:hidden text-xs font-extrabold tracking-tight text-white whitespace-nowrap">
              {copy.fabLabel}
            </span>
          </>
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-testid="local-llama-drawer"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={`fixed right-4 md:right-5 md:top-auto md:bottom-22 z-[760] flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0f222c] text-slate-100 shadow-2xl transition-all duration-200 ${
              isHomeMap
                ? 'top-[calc(env(safe-area-inset-top)+7.75rem)]'
                : 'bottom-[calc(env(safe-area-inset-bottom)+5rem)]'
            } ${
              isExpanded
                ? 'w-[calc(100vw-2rem)] md:w-[540px] h-[min(calc(100dvh-10rem),680px)] md:h-[min(78vh,680px)]'
                : 'w-[calc(100vw-2rem)] md:w-[390px] h-[min(calc(100dvh-10rem),520px)] md:h-[min(74vh,560px)]'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#102833] px-4 py-3.5 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 border border-[#c6a15b]/60 shadow-sm">
                  <BrandLogoAvatar alt={copy.name} sizeClass="h-full w-full" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-white truncate">
                    {lang === 'ru' ? 'AI Помощник' : lang === 'en' ? 'AI Assistant' : 'AI Yordamçi'}
                  </h3>
                  <p className="text-[11px] text-[#c6a15b] font-semibold truncate">{copy.subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  aria-label={copy.ariaExpand}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label={copy.ariaClose}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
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
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border overflow-hidden ${
                      msg.role === 'assistant'
                        ? 'bg-white p-0.5 border-[#c6a15b]/50'
                        : 'bg-slate-700/60 border-slate-500/40 text-white'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <BrandLogoAvatar alt={copy.name} sizeClass="h-full w-full" />
                    ) : (
                      <User size={14} />
                    )}
                  </div>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'assistant'
                        ? msg.isError
                          ? 'rounded-tl-none bg-amber-950/50 border border-amber-400/35 text-amber-100'
                          : 'rounded-tl-none bg-slate-800/90 border border-white/10 text-slate-100'
                        : 'rounded-tr-none bg-[#1a7c78] text-white'
                    }`}
                  >
                    <div className="prose prose-xs prose-invert max-w-none [&_p]:my-1 [&_strong]:text-white">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                    {msg.meta?.latencyMs ? (
                      <div className="mt-1.5 text-[10px] text-slate-400 tabular-nums">
                        {copy.name} · {(msg.meta.latencyMs / 1000).toFixed(1)}s
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white p-0.5 border border-[#c6a15b]/50 overflow-hidden">
                    <BrandLogoAvatar alt={copy.name} sizeClass="h-full w-full" />
                  </div>
                  <div className="rounded-2xl rounded-tl-none bg-slate-800/90 border border-white/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-300">
                    <Loader2 size={14} className="animate-spin text-[#c6a15b]" />
                    <span>{copy.thinking}</span>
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
                  placeholder={copy.placeholder}
                  disabled={loading}
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-slate-900/90 py-2.5 pl-3.5 pr-11 text-xs text-white placeholder:text-slate-400 outline-none focus:border-[#c6a15b]"
                />
                <button
                  type="submit"
                  data-testid="local-llama-send"
                  aria-label={copy.ariaSend}
                  disabled={loading || !inputMessage.trim()}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-[#1a7c78] text-white hover:bg-[#156562] disabled:opacity-40"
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
