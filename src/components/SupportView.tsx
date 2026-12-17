import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Ban,
  ChevronDown,
  Crown,
  Headset,
  HelpCircle,
  LogIn,
  MessageCircle,
  Send,
} from 'lucide-react';
import { UIStrings } from '../data/catalog';
import {
  SupportChatMessage,
  TELEGRAM_DIRECT_URL,
  generateSupportAutoReply,
  getSupportLocaleStrings,
  localizeSupportBotMessage,
} from '../data/supportAssistant';
import { subscribeToSyncEvents } from '../lib/supabaseDb';
import { LanguageCode, TabId, UserProfile } from '../types';

interface SupportViewProps {
  user: UserProfile | null;
  token: string | null;
  t: UIStrings;
  lang: LanguageCode;
  onOpenSubscription: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenAuth?: () => void;
  onSupportRead?: () => void;
  onUserUpdated?: () => void;
}

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function SupportView({
  user,
  token,
  t,
  lang,
  onOpenSubscription,
  onOpenAuth,
  onSupportRead,
  onUserUpdated,
}: SupportViewProps) {
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [expandedFaqId, setExpandedFaqId] = useState<string>('');
  const [serverBlocked, setServerBlocked] = useState(false);
  const [chatError, setChatError] = useState('');
  const [needLoginPrompt, setNeedLoginPrompt] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const s = getSupportLocaleStrings(lang);
  const isBlocked = Boolean(user?.isBlocked || serverBlocked);

  useEffect(() => {
    setServerBlocked(Boolean(user?.isBlocked));
    if (user && token) {
      setNeedLoginPrompt(false);
    }
  }, [user, token]);

  const fetchChat = useCallback(
    async (markRead = true) => {
      if (!token) {
        setMessages([]);
        return;
      }
      try {
        const res = await fetch(markRead ? '/api/support-chat?markRead=1' : '/api/support-chat', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.messages)) {
            setMessages(data.messages);
          }
          if (typeof data.isBlocked === 'boolean') {
            setServerBlocked(data.isBlocked);
          }
          if (markRead) {
            onSupportRead?.();
          }
        }
      } catch {
        // Ignore transient network errors
      }
    },
    [token, onSupportRead],
  );

  useEffect(() => {
    fetchChat(true);
    if (!token || !user?.id) return;

    const unsub = subscribeToSyncEvents({ mode: 'user', userId: user.id }, (eventType) => {
      if (eventType === 'support_chat_updated') {
        fetchChat(true);
      } else if (eventType === 'user_updated') {
        fetchChat(true);
        onUserUpdated?.();
      }
    });

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchChat(true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    const timer = setInterval(() => {
      fetchChat(true);
    }, 4000);

    return () => {
      unsub();
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(timer);
    };
  }, [token, user?.id, fetchChat, onUserUpdated]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isBlocked]);

  async function handleSendMessage(customText?: string, fromFaqChip = false) {
    const text = (customText ?? draft).trim();
    if (!text || sending) return;

    setChatError('');
    setNeedLoginPrompt(false);

    if (isBlocked) {
      return;
    }

    // Custom messages to Support Team require login so threads stay strictly user-isolated
    if (!token && !fromFaqChip) {
      setNeedLoginPrompt(true);
      return;
    }

    if (!customText) {
      setDraft('');
    }
    setSending(true);

    const tempId = `local_${Date.now()}`;
    const optimisticUserMsg: SupportChatMessage = {
      id: tempId,
      sender: 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const res = await fetch('/api/support-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: text, lang, fromFaqChip }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        } else if (data.replyMessage) {
          setMessages((prev) => [...prev, data.replyMessage]);
        }
        onSupportRead?.();
        return;
      }

      const errData = await res.json().catch(() => null);
      if (res.status === 403 && errData?.isBlocked) {
        setServerBlocked(true);
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        onUserUpdated?.();
        return;
      }
      if (res.status === 401) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        if (!customText) setDraft(text);
        setNeedLoginPrompt(true);
        return;
      }

      if (!fromFaqChip) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        if (!customText) setDraft(text);
        setChatError(errData?.error || 'মেসেজ পাঠানো যায়নি, আবার চেষ্টা করুন।');
        return;
      }
    } catch {
      if (!fromFaqChip) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        if (!customText) setDraft(text);
        setChatError('ইন্টারনেট সংযোগে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
        return;
      }
    } finally {
      setSending(false);
    }

    if (fromFaqChip) {
      const fallback = generateSupportAutoReply(text, user?.name, lang);
      setMessages((prev) => [
        ...prev,
        {
          id: `auto_${Date.now()}`,
          sender: 'support',
          senderLabel: 'Support Team',
          text: fallback.text,
          createdAt: new Date().toISOString(),
          actionType: fallback.actionType,
          isAuto: true,
        },
      ]);
    }
  }

  const greetingMessage: SupportChatMessage = {
    id: 'welcome_greeting',
    sender: 'support',
    senderLabel: 'Support Team',
    text: user?.name ? s.greetingWithName(user.name) : s.greetingGuest,
    createdAt: '',
    isAuto: true,
  };

  const renderedMessages = [greetingMessage, ...messages];

  return (
    <div className="space-y-3">
      {/* Unified Support Hub + Real-Time Two-Way Support Team Chat */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
        {/* Branded Dark Support Header with Support Team Identity & Direct Telegram/WhatsApp */}
        <div className="bg-[#0F172A] text-white px-3 py-2.5 border-b border-amber-400/20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shrink-0 ring-2 ring-amber-300/35 shadow-sm"
              aria-label="Support Team"
            >
              <Headset className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
                Support Team
              </div>
              <div className="text-[9px] sm:text-[10px] text-amber-300 font-semibold whitespace-nowrap">
                সরাসরি হেল্প ডেস্ক
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={TELEGRAM_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-2 sm:px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-bold text-[10px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <Send className="w-3 h-3 text-sky-300 shrink-0" />
              <span className="sm:hidden">Telegram</span>
              <span className="hidden sm:inline">{t.telegramShortBtn}</span>
            </a>
            <a
              href={s.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-2 sm:px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-bold text-[10px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3 h-3 text-emerald-300 shrink-0" />
              <span className="sm:hidden">WhatsApp</span>
              <span className="hidden sm:inline">{t.whatsappShortBtn}</span>
            </a>
          </div>
        </div>

        {/* Fixed-Height Inner Chat Window */}
        <div
          ref={chatScrollRef}
          className="p-3 space-y-2.5 h-[250px] overflow-y-auto bg-slate-50/50 custom-scrollbar"
        >
          {renderedMessages.map((msg) => {
            const isUser = msg.sender === 'user';
            const displayText = isUser
              ? msg.text
              : localizeSupportBotMessage(msg.text, lang, msg.isAuto);
            const timeLabel = formatMessageTime(msg.createdAt);
            const senderLabel = msg.senderLabel || 'Support Team';

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[82%] rounded-2xl px-3 py-2 text-[11px] leading-relaxed shadow-2xs ${
                    isUser
                      ? 'bg-[#0F172A] text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700">
                        <Headset className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>{senderLabel}</span>
                      </span>
                      {timeLabel && (
                        <span className="text-[9px] text-slate-400 tabular-nums">{timeLabel}</span>
                      )}
                    </div>
                  )}

                  <p className="whitespace-pre-wrap break-words">{displayText}</p>

                  {isUser && timeLabel && (
                    <div className="text-[9px] text-slate-300 text-right mt-1 tabular-nums">
                      {timeLabel}
                    </div>
                  )}

                  {!isUser && msg.actionType === 'telegram' && (
                    <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                      <a
                        href={TELEGRAM_DIRECT_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-bold hover:bg-sky-100"
                      >
                        <Send className="w-2.5 h-2.5" />
                        <span>Telegram</span>
                      </a>
                      <a
                        href={s.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold hover:bg-emerald-100"
                      >
                        <MessageCircle className="w-2.5 h-2.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  )}

                  {!isUser && msg.actionType === 'whatsapp' && (
                    <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                      <a
                        href={s.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold hover:bg-emerald-100"
                      >
                        <MessageCircle className="w-2.5 h-2.5" />
                        <span>WhatsApp</span>
                      </a>
                      <a
                        href={TELEGRAM_DIRECT_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-bold hover:bg-sky-100"
                      >
                        <Send className="w-2.5 h-2.5" />
                        <span>Telegram</span>
                      </a>
                    </div>
                  )}

                  {!isUser && msg.actionType === 'subscription' && (
                    <div className="mt-1.5 pt-1.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={onOpenSubscription}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-900 text-[10px] font-bold hover:bg-amber-100 cursor-pointer"
                      >
                        <Crown className="w-2.5 h-2.5 text-amber-600" />
                        <span>{s.viewPlansBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Blocked Notice Banner OR Quick Question Chips + Composer */}
        {isBlocked ? (
          <div className="p-3 bg-rose-50 border-t border-rose-200 space-y-2">
            <div className="flex items-start gap-2 text-rose-800">
              <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <div className="font-extrabold">আপনার সাপোর্ট মেসেজ সুবিধা ব্লক করা হয়েছে</div>
                <p className="text-rose-700 mt-0.5">
                  Support Team সাময়িকভাবে আপনার অ্যাকাউন্ট থেকে মেসেজ পাঠানো বন্ধ করেছে।
                  সাধারণ তথ্যের জন্য নিচের প্রশ্নোত্তর দেখুন।
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                disabled
                value=""
                placeholder="মেসেজ পাঠানো বন্ধ রয়েছে (Blocked)"
                className="flex-1 h-9 px-3 rounded-xl bg-rose-100/60 border border-rose-200 text-xs text-rose-700 placeholder:text-rose-500 cursor-not-allowed"
              />
              <button
                type="button"
                disabled
                className="h-9 px-3.5 rounded-xl bg-rose-200 text-rose-600 font-extrabold text-xs inline-flex items-center gap-1 cursor-not-allowed shrink-0"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>{s.sendBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Compact Quick Question Chips */}
            <div className="px-3 pt-2 pb-1 border-t border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto">
              {s.faqs.map((faq) => (
                <button
                  key={faq.id}
                  type="button"
                  disabled={sending}
                  onClick={() => handleSendMessage(faq.question, true)}
                  className="px-2 py-1 rounded-md bg-slate-100 hover:bg-amber-50 hover:text-amber-900 border border-slate-200/80 hover:border-amber-300 text-[10px] font-bold text-slate-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {faq.question}
                </button>
              ))}
            </div>

            {needLoginPrompt && (
              <div className="mx-3 mt-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-900">
                  Support Team-কে সরাসরি মেসেজ পাঠাতে প্রথমে লগইন করুন।
                </span>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="h-8 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-3 h-3" />
                    <span>লগইন</span>
                  </button>
                )}
              </div>
            )}

            {chatError && (
              <div className="mx-3 mt-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-700 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{chatError}</span>
              </div>
            )}

            {/* Pinned Message Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(undefined, false);
              }}
              className="p-2.5 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={s.inputPlaceholder}
                className="flex-1 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-amber-400 focus:bg-white outline-none text-xs text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                className="h-10 px-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-50 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{s.sendBtn}</span>
              </button>
            </form>
          </>
        )}
      </section>

      {/* Compact Professional Q&A */}
      <section className="space-y-2">
        <div className="rounded-2xl bg-white border border-slate-200/90 divide-y divide-slate-100 overflow-hidden shadow-xs">
          <div className="px-3.5 py-2 bg-slate-50/70 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <h2 className="text-xs font-extrabold text-slate-900">{s.faqSectionTitle}</h2>
          </div>
          {s.faqs.map((faq) => {
            const isOpen = expandedFaqId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  onClick={() => setExpandedFaqId(isOpen ? '' : faq.id)}
                  aria-expanded={isOpen}
                  className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[9px] font-bold text-amber-800 shrink-0">
                      {faq.tag}
                    </span>
                    <h3 className="text-[11px] font-extrabold text-slate-900 leading-snug truncate">
                      {faq.question}
                    </h3>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-amber-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-3.5 pb-2.5 pt-0.5 bg-slate-50/50">
                    <p className="text-[11px] text-slate-700 leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
