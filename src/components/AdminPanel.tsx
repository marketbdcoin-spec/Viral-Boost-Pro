import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  Database,
  Eye,
  Headset,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { subscribeToSyncEvents } from '../lib/supabaseDb';
import {
  AdminOverviewData,
  AdminSupportChatThread,
  AppSettings,
  UserProfile,
} from '../types';

interface AdminPanelProps {
  adminToken: string;
  onClose: () => void;
  onSettingsUpdated: (settings: AppSettings) => void;
}

type AdminTab =
  | 'overview'
  | 'payments'
  | 'chats'
  | 'users'
  | 'campaigns'
  | 'tickets'
  | 'settings';

function formatBanglaTime(iso?: string | null): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function AdminPanel({ adminToken, onClose, onSettingsUpdated }: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Support Chat Inbox State (strictly isolated per userId)
  const [selectedChatUserId, setSelectedChatUserId] = useState<string | null>(null);
  const [chatSearch, setChatSearch] = useState('');
  const [chatFilterUnread, setChatFilterUnread] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [blockingUserId, setBlockingUserId] = useState<string | null>(null);

  // Live incoming user message banner
  const [newMsgAlert, setNewMsgAlert] = useState<{
    userId: string;
    userName: string;
    preview: string;
  } | null>(null);
  const knownAdminUnreadRef = useRef<Record<string, string>>({});
  const initialSeededRef = useRef(false);
  const chatMessagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeTabRef = useRef<AdminTab>(tab);
  const activeChatUserIdRef = useRef<string | null>(selectedChatUserId);

  useEffect(() => {
    activeTabRef.current = tab;
  }, [tab]);

  useEffect(() => {
    activeChatUserIdRef.current = selectedChatUserId;
  }, [selectedChatUserId]);

  // Broadcast form
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');

  // Settings form
  const [bkash, setBkash] = useState('');
  const [nagad, setNagad] = useState('');
  const [price3m, setPrice3m] = useState('700');
  const [price1y, setPrice1y] = useState('1200');
  const [price2y, setPrice2y] = useState('2000');
  const [announcement, setAnnouncement] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [schemaParts, setSchemaParts] = useState<{ id: string; title: string; sql: string }[]>([]);
  const [copiedPartId, setCopiedPartId] = useState<string | null>(null);

  function notifyFeedback(text: string, tone: 'ok' | 'err' = 'ok') {
    setFeedback({ text, tone });
    setTimeout(() => setFeedback(null), 3500);
  }

  const markUserChatRead = useCallback(
    async (userId: string) => {
      setData((prev) => {
        if (!prev?.supportChats) return prev;
        const nextChats = prev.supportChats.map((c) =>
          c.userId === userId ? { ...c, adminUnreadCount: 0 } : c,
        );
        const unreadSupportChats = nextChats.filter((c) => c.adminUnreadCount > 0).length;
        return {
          ...prev,
          supportChats: nextChats,
          stats: { ...prev.stats, unreadSupportChats },
        };
      });
      try {
        await fetch(`/api/admin/support-chats/${userId}/read`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Non-fatal background sync
      }
    },
    [adminToken],
  );

  const fetchOverview = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.ok) {
          const json: AdminOverviewData = await res.json();
          setData(json);
          setBkash(json.settings.bkashNumber);
          setNagad(json.settings.nagadNumber);
          setPrice3m(String(json.settings.vip3MonthPriceBDT ?? 700));
          setPrice1y(String(json.settings.vip1YearPriceBDT));
          setPrice2y(String(json.settings.vip2YearPriceBDT));
          setAnnouncement(json.settings.announcement);

          // Detect newly arrived unread user messages for live alert banner
          const threads = Array.isArray(json.supportChats) ? json.supportChats : [];
          const userMap = new Map(json.users.map((u) => [u.id, u]));
          for (const thread of threads) {
            if (thread.adminUnreadCount <= 0) {
              delete knownAdminUnreadRef.current[thread.userId];
              continue;
            }
            const lastUserMsg = [...thread.messages]
              .reverse()
              .find((m) => m.sender === 'user');
            if (!lastUserMsg) continue;
            const prevSeenId = knownAdminUnreadRef.current[thread.userId];
            knownAdminUnreadRef.current[thread.userId] = lastUserMsg.id;

            const alreadyViewingThisThread =
              activeTabRef.current === 'chats' &&
              activeChatUserIdRef.current === thread.userId;

            if (initialSeededRef.current && prevSeenId !== lastUserMsg.id) {
              if (alreadyViewingThisThread) {
                markUserChatRead(thread.userId);
              } else {
                const u = userMap.get(thread.userId);
                setNewMsgAlert({
                  userId: thread.userId,
                  userName: u?.name || thread.userId,
                  preview: lastUserMsg.text,
                });
              }
            }
          }
          initialSeededRef.current = true;
        } else if (!silent) {
          const err = await res.json().catch(() => null);
          if (err?.error) notifyFeedback(err.error, 'err');
        }
      } catch {
        // Ignore transient network errors during background refresh
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [adminToken, markUserChatRead],
  );

  useEffect(() => {
    fetchOverview(false);
    const unsub = subscribeToSyncEvents({ mode: 'admin' }, () => {
      fetchOverview(true);
    });
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchOverview(true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    const poll = setInterval(
      () => fetchOverview(true),
      tab === 'chats' ? 4000 : 12000,
    );
    return () => {
      unsub();
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(poll);
    };
  }, [fetchOverview, tab]);

  useEffect(() => {
    if (!data?.schemaNeedsChatUpdate) return;
    let cancelled = false;
    fetch('/api/admin/chat-schema-parts', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json && Array.isArray(json.parts)) {
          setSchemaParts(json.parts);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [data?.schemaNeedsChatUpdate, adminToken]);

  async function handleCopySchemaPart(part: { id: string; title: string; sql: string }) {
    try {
      await navigator.clipboard.writeText(part.sql);
      setCopiedPartId(part.id);
      notifyFeedback(`${part.title} কপি হয়েছে — Supabase SQL Editor-এ Paste করে Run দিন।`);
      setTimeout(() => setCopiedPartId((prev) => (prev === part.id ? null : prev)), 3000);
    } catch {
      notifyFeedback('কপি করতে /schema-copy পেজ ব্যবহার করুন', 'err');
    }
  }

  async function handlePaymentAction(id: string, status: 'approved' | 'rejected') {
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        notifyFeedback(
          status === 'approved'
            ? 'পেমেন্ট অনুমোদন করা হয়েছে এবং VIP Pro চালু হয়েছে!'
            : 'পেমেন্ট আবেদন বাতিল করা হয়েছে',
        );
        fetchOverview();
      } else {
        notifyFeedback('আপডেট করা যায়নি, আবার চেষ্টা করুন', 'err');
      }
    } catch {
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    }
  }

  async function handleToggleUserVip(
    userId: string,
    active: boolean,
    plan: '3m' | '1y' | '2y' = '1y',
  ) {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ vipStatus: active ? 'active' : 'none', vipPlan: plan }),
      });
      if (res.ok) {
        notifyFeedback(
          active ? 'ইউজারের VIP Pro সক্রিয় করা হয়েছে' : 'ইউজারের VIP Pro বাতিল করা হয়েছে',
        );
        fetchOverview();
      } else {
        notifyFeedback('আপডেট করা যায়নি, আবার চেষ্টা করুন', 'err');
      }
    } catch {
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    }
  }

  async function handleToggleUserBlock(userId: string, shouldBlock: boolean) {
    setBlockingUserId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}/block`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isBlocked: shouldBlock }),
      });
      if (res.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                users: prev.users.map((u) =>
                  u.id === userId ? { ...u, isBlocked: shouldBlock } : u,
                ),
              }
            : prev,
        );
        notifyFeedback(
          shouldBlock
            ? 'ইউজারকে সাপোর্ট মেসেজ থেকে Block করা হয়েছে'
            : 'ইউজারকে Unblock করা হয়েছে — এখন আবার মেসেজ পাঠাতে পারবে',
        );
        fetchOverview();
      } else {
        const err = await res.json().catch(() => null);
        notifyFeedback(err?.error || 'Block স্ট্যাটাস পরিবর্তন করা যায়নি', 'err');
      }
    } catch {
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    } finally {
      setBlockingUserId(null);
    }
  }

  function openChatForUser(userId: string) {
    setSelectedChatUserId(userId);
    setTab('chats');
    setNewMsgAlert((prev) => (prev?.userId === userId ? null : prev));
    const thread = data?.supportChats?.find((c) => c.userId === userId);
    if (thread && thread.adminUnreadCount > 0) {
      markUserChatRead(userId);
    }
  }

  async function handleSendAdminMessage(e: React.FormEvent) {
    e.preventDefault();
    const uid = selectedChatUserId;
    const text = chatDraft.trim();
    if (!uid || !text || sendingChat) return;

    setSendingChat(true);
    setChatDraft('');
    try {
      const res = await fetch(`/api/admin/support-chats/${uid}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ text }),
      });
      if (res.ok) {
        const json = await res.json();
        const updatedThread: AdminSupportChatThread | undefined = json.thread;
        if (updatedThread) {
          setData((prev) => {
            if (!prev) return prev;
            const list = prev.supportChats ? [...prev.supportChats] : [];
            const idx = list.findIndex((c) => c.userId === uid);
            if (idx >= 0) {
              list[idx] = updatedThread;
            } else {
              list.unshift(updatedThread);
            }
            list.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
            return {
              ...prev,
              supportChats: list,
              stats: {
                ...prev.stats,
                unreadSupportChats: list.filter((c) => c.adminUnreadCount > 0).length,
              },
            };
          });
        }
        fetchOverview();
      } else {
        setChatDraft(text);
        const err = await res.json().catch(() => null);
        notifyFeedback(err?.error || 'মেসেজ পাঠানো যায়নি', 'err');
      }
    } catch {
      setChatDraft(text);
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    } finally {
      setSendingChat(false);
    }
  }

  async function handleCampaignStatus(id: string, status: 'pending' | 'running' | 'completed') {
    try {
      const res = await fetch(`/api/admin/campaigns/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        notifyFeedback('ক্যাম্পেইনের অবস্থা আপডেট হয়েছে');
        fetchOverview();
      } else {
        notifyFeedback('আপডেট করা যায়নি, আবার চেষ্টা করুন', 'err');
      }
    } catch {
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    }
  }

  async function handleTicketReply(id: string, status: 'replied' | 'resolved') {
    const reply = replyDrafts[id] || '';
    try {
      const res = await fetch(`/api/admin/tickets/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ adminReply: reply, status }),
      });
      if (res.ok) {
        notifyFeedback('টিকেটের উত্তর পাঠানো হয়েছে');
        fetchOverview();
      } else {
        notifyFeedback('উত্তর পাঠানো যায়নি, আবার চেষ্টা করুন', 'err');
      }
    } catch {
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    }
  }

  async function handleBroadcast(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ title: notifTitle, message: notifMessage }),
      });
      if (res.ok) {
        setNotifTitle('');
        setNotifMessage('');
        notifyFeedback('সকল ইউজারের কাছে নোটিফিকেশন পাঠানো হয়েছে');
        fetchOverview();
      } else {
        notifyFeedback('নোটিফিকেশন পাঠানো যায়নি', 'err');
      }
    } catch {
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          bkashNumber: bkash,
          nagadNumber: nagad,
          vip3MonthPriceBDT: Number(price3m),
          vip1YearPriceBDT: Number(price1y),
          vip2YearPriceBDT: Number(price2y),
          announcement,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        onSettingsUpdated(json.settings);
        notifyFeedback('পেমেন্ট নম্বর ও অ্যাপ সেটিংস সংরক্ষিত হয়েছে');
        fetchOverview();
      } else {
        notifyFeedback('সেটিংস সংরক্ষণ করা যায়নি', 'err');
      }
    } catch {
      notifyFeedback('ইন্টারনেট সংযোগে সমস্যা হয়েছে', 'err');
    }
  }

  // Merge all registered users with their isolated chat thread
  const inboxItems = useMemo(() => {
    if (!data) return [];
    const threadMap = new Map<string, AdminSupportChatThread>();
    for (const c of data.supportChats || []) {
      threadMap.set(c.userId, c);
    }

    const combined = data.users.map((u) => {
      const thread = threadMap.get(u.id);
      const msgs = thread?.messages || [];
      const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
      return {
        user: u,
        messages: msgs,
        adminUnreadCount: thread?.adminUnreadCount ?? 0,
        updatedAt: thread?.updatedAt || u.createdAt,
        lastMessageText: lastMsg?.text || '',
        lastMessageSender: lastMsg?.sender || null,
        lastMessageTime: lastMsg?.createdAt || '',
      };
    });

    combined.sort((a, b) => {
      if (a.adminUnreadCount > 0 && b.adminUnreadCount === 0) return -1;
      if (b.adminUnreadCount > 0 && a.adminUnreadCount === 0) return 1;
      const aHas = a.messages.length > 0;
      const bHas = b.messages.length > 0;
      if (aHas && !bHas) return -1;
      if (bHas && !aHas) return 1;
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });

    const q = chatSearch.trim().toLowerCase();
    return combined.filter((item) => {
      if (chatFilterUnread && item.adminUnreadCount <= 0) return false;
      if (!q) return true;
      return (
        item.user.name.toLowerCase().includes(q) ||
        item.user.phone.toLowerCase().includes(q) ||
        item.user.id.toLowerCase().includes(q) ||
        (item.user.email || '').toLowerCase().includes(q)
      );
    });
  }, [data, chatSearch, chatFilterUnread]);

  const totalUnreadChats = useMemo(() => {
    if (!data?.supportChats) return data?.stats?.unreadSupportChats ?? 0;
    return data.supportChats.filter((c) => c.adminUnreadCount > 0).length;
  }, [data]);

  const selectedChatEntry = useMemo(() => {
    if (!data || !selectedChatUserId) return null;
    const u = data.users.find((usr) => usr.id === selectedChatUserId);
    if (!u) return null;
    const thread = (data.supportChats || []).find((c) => c.userId === selectedChatUserId);
    return {
      user: u,
      messages: thread?.messages || [],
      adminUnreadCount: thread?.adminUnreadCount ?? 0,
    };
  }, [data, selectedChatUserId]);

  useEffect(() => {
    if (tab === 'chats' && selectedChatEntry) {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [tab, selectedChatEntry?.messages.length, selectedChatUserId]);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q),
    );
  }, [data, userSearch]);

  const navTabs: {
    id: AdminTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'ওভারভিউ', Icon: LayoutDashboard },
    {
      id: 'payments',
      label: 'পেমেন্ট যাচাই',
      Icon: CreditCard,
      badge: data?.stats.pendingPayments || 0,
    },
    {
      id: 'chats',
      label: 'সাপোর্ট চ্যাট',
      Icon: MessageSquare,
      badge: totalUnreadChats,
    },
    { id: 'users', label: 'ইউজার তালিকা', Icon: Users },
    { id: 'campaigns', label: 'ক্যাম্পেইন', Icon: Rocket },
    {
      id: 'tickets',
      label: 'সাপোর্ট টিকেট',
      Icon: HelpCircle,
      badge: data?.stats.openTickets || 0,
    },
    { id: 'settings', label: 'সেটিংস', Icon: Settings },
  ];

  const getVipLabel = (u: UserProfile) => {
    if (u.vipStatus === 'active') {
      return `VIP Pro (${u.vipPlan || '1y'})`;
    }
    if (u.vipStatus === 'pending') return 'অপেক্ষমান';
    return 'ফ্রি ইউজার';
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#111827] border-b border-white/10 px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-white truncate">
              <span className="sm:hidden">ViralBoost Admin</span>
              <span className="hidden sm:inline">ViralBoost Pro • অ্যাডমিন প্যানেল</span>
            </h1>
            <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
              <span className="sm:hidden">পেমেন্ট, VIP ও Support Chat</span>
              <span className="hidden sm:inline">
                পেমেন্ট যাচাই, VIP Pro নিয়ন্ত্রণ ও সরাসরি Support Chat
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fetchOverview(false)}
            className="h-10 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
            <span>বের হন</span>
          </button>
        </div>
      </header>

      {/* Sub Navigation */}
      <nav
        aria-label="অ্যাডমিন নেভিগেশন"
        className="bg-[#0F172A] border-b border-white/10 px-4 py-2 flex items-center gap-2 overflow-x-auto shrink-0"
      >
        {navTabs.map(({ id, label, Icon, badge }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 border border-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
              {typeof badge === 'number' && badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums leading-none ${
                    active
                      ? 'bg-slate-950 text-amber-300'
                      : id === 'chats'
                      ? 'bg-rose-500 text-white'
                      : 'bg-amber-400/20 text-amber-300'
                  }`}
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Live New User Support Message Notification Banner */}
      {newMsgAlert && (
        <div className="mx-4 mt-3 rounded-xl bg-amber-400/15 border border-amber-400/40 px-3.5 py-2.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-amber-300 truncate">
                নতুন সাপোর্ট মেসেজ এসেছে — {newMsgAlert.userName}
              </div>
              <div className="text-[11px] text-slate-200 truncate">{newMsgAlert.preview}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openChatForUser(newMsgAlert.userId)}
              className="h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              চ্যাট খুলুন
            </button>
            <button
              type="button"
              onClick={() => setNewMsgAlert(null)}
              aria-label="বন্ধ করুন"
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`mx-4 mt-3 rounded-xl px-4 py-2.5 text-xs font-bold border shrink-0 flex items-center gap-2 ${
            feedback.tone === 'err'
              ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
              : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
          }`}
        >
          {feedback.tone === 'err' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Body */}
      <div
        className={
          tab === 'chats'
            ? 'flex-1 min-h-0 overflow-hidden p-2.5 sm:p-4 max-w-6xl w-full mx-auto flex flex-col gap-2.5'
            : 'flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6'
        }
      >
        {!data ? (
          <div className="text-center py-12 text-sm text-slate-400">
            অ্যাডমিন তথ্য লোড হচ্ছে...
          </div>
        ) : (
          <>
            {data.schemaNeedsChatUpdate && (tab === 'overview' || (tab === 'chats' && !selectedChatUserId)) && (
              <div className="rounded-2xl bg-amber-500/15 border border-amber-400/45 p-3.5 space-y-2.5 shrink-0">
                <div className="flex items-start gap-2.5">
                  <Database className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-100 leading-relaxed">
                    <div className="font-extrabold text-amber-300">
                      Supabase ডাটাবেস আপডেট বাকি আছে — তাই ইউজারের মেসেজ এখনো দেখা যাচ্ছে না!
                    </div>
                    <p className="text-[11px] text-slate-200 mt-0.5">
                      নিচের ৩টি ছোট বাটন থেকে এক এক করে কপি করে Supabase SQL Editor-এ Run দিন,
                      সাথে সাথে রিতা ও সকল ইউজারের মেসেজ এখানে চলে আসবে।
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {schemaParts.map((part) => (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => handleCopySchemaPart(part)}
                      className={`h-9 px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        copiedPartId === part.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      }`}
                    >
                      {copiedPartId === part.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedPartId === part.id ? 'কপি হয়েছে ✓' : part.title}</span>
                    </button>
                  ))}
                  <a
                    href="/schema-copy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-[11px] font-bold text-slate-200 inline-flex items-center"
                  >
                    /schema-copy পেজ খুলুন
                  </a>
                </div>
              </div>
            )}

            {data.schemaNeedsChatUpdate && tab === 'chats' && selectedChatUserId && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
                <span className="text-[11px] font-bold text-amber-200 truncate">
                  চ্যাট চালু করতে ৩ ধাপের SQL আপডেট বাকি
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedChatUserId(null)}
                  className="h-7 px-2.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-extrabold shrink-0 cursor-pointer"
                >
                  কোড কপি করুন
                </button>
              </div>
            )}

            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="rounded-2xl bg-slate-800/80 border border-white/10 p-4">
                    <div className="text-[11px] font-semibold text-slate-400">মোট ইউজার</div>
                    <div className="text-2xl font-extrabold text-white mt-1 tabular-nums">
                      {data.stats.totalUsers}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-800/80 border border-white/10 p-4">
                    <div className="text-[11px] font-semibold text-slate-400">সক্রিয় VIP Pro</div>
                    <div className="text-2xl font-extrabold text-emerald-400 mt-1 tabular-nums">
                      {data.stats.activeVips}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-800/80 border border-white/10 p-4">
                    <div className="text-[11px] font-semibold text-slate-400">অপেক্ষমান পেমেন্ট</div>
                    <div className="text-2xl font-extrabold text-amber-400 mt-1 tabular-nums">
                      {data.stats.pendingPayments}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-800/80 border border-white/10 p-4">
                    <div className="text-[11px] font-semibold text-slate-400">মোট আয়</div>
                    <div className="text-2xl font-extrabold text-amber-300 mt-1 tabular-nums">
                      ৳{data.stats.totalRevenueBDT}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-800/80 border border-white/10 p-4">
                    <div className="text-[11px] font-semibold text-slate-400">চলমান বুস্ট</div>
                    <div className="text-2xl font-extrabold text-sky-400 mt-1 tabular-nums">
                      {data.stats.runningCampaigns}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('chats')}
                    className="rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-white/10 p-4 text-left cursor-pointer transition-colors"
                  >
                    <div className="text-[11px] font-semibold text-slate-400">নতুন চ্যাট মেসেজ</div>
                    <div
                      className={`text-2xl font-extrabold mt-1 tabular-nums ${
                        totalUnreadChats > 0 ? 'text-rose-400' : 'text-slate-300'
                      }`}
                    >
                      {totalUnreadChats}
                    </div>
                  </button>
                </div>

                {/* Quick Access Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTab('payments')}
                    className="rounded-2xl bg-slate-800/70 hover:bg-slate-800 border border-white/10 p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-400/15 text-amber-300 flex items-center justify-center shrink-0">
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-extrabold text-white">পেমেন্ট যাচাই করুন</div>
                        <div className="text-xs text-slate-400">
                          অপেক্ষমান আবেদন: {data.stats.pendingPayments}টি
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-300 text-xs font-extrabold">
                      দেখুন
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('chats')}
                    className="rounded-2xl bg-slate-800/70 hover:bg-slate-800 border border-white/10 p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                        <Headset className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-extrabold text-white">
                          Support Chat ইনবক্স
                        </div>
                        <div className="text-xs text-slate-400">
                          {totalUnreadChats > 0
                            ? `${totalUnreadChats} জন ইউজারের নতুন মেসেজ আছে`
                            : 'যেকোনো ইউজারকে সরাসরি মেসেজ করুন'}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-extrabold">
                      খুলুন
                    </span>
                  </button>
                </div>

                {/* Broadcast Notification */}
                <form
                  onSubmit={handleBroadcast}
                  className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-extrabold text-amber-400">
                    <Bell className="w-4 h-4" />
                    <span>সকল ইউজারকে নোটিফিকেশন পাঠান</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="নোটিফিকেশনের শিরোনাম"
                      className="h-11 px-3.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      required
                      value={notifMessage}
                      onChange={(e) => setNotifMessage(e.target.value)}
                      placeholder="বিস্তারিত বার্তা লিখুন"
                      className="h-11 px-3.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer"
                  >
                    সবাইকে পাঠান
                  </button>
                </form>
              </div>
            )}

            {tab === 'payments' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-white">
                    পেমেন্ট যাচাই তালিকা ({data.payments.length})
                  </h2>
                </div>
                {data.payments.length === 0 ? (
                  <div className="rounded-2xl bg-slate-800/60 border border-white/10 p-8 text-center text-xs text-slate-400">
                    কোনো পেমেন্ট রিকোয়েস্ট জমা হয়নি
                  </div>
                ) : (
                  data.payments.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-slate-800/80 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-white">{p.userName}</span>
                          <span className="text-xs text-slate-400 font-mono-tabular">
                            ({p.userPhone})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${
                              p.status === 'approved'
                                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                                : p.status === 'rejected'
                                ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                                : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                            }`}
                          >
                            {p.status === 'approved'
                              ? 'অনুমোদিত'
                              : p.status === 'rejected'
                              ? 'বাতিল'
                              : 'অপেক্ষমান'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300">
                          মাধ্যম:{' '}
                          <span className="font-bold uppercase text-amber-300">{p.gateway}</span> •
                          প্ল্যান:{' '}
                          <span className="font-bold">
                            {p.planId === '2y'
                              ? '২ বছর VIP Pro'
                              : p.planId === '3m'
                              ? '৩ মাস VIP Pro'
                              : '১ বছর VIP Pro'}
                          </span>{' '}
                          • পরিমাণ:{' '}
                          <span className="font-bold text-emerald-300 tabular-nums">
                            {p.amountDisplay}
                          </span>
                        </div>
                        <div className="text-xs font-mono-tabular text-slate-400">
                          {p.trxId ? (
                            <>
                              TrxID: <span className="text-white font-bold">{p.trxId}</span> •{' '}
                            </>
                          ) : null}
                          প্রেরক নম্বর: <span className="text-white font-bold">{p.senderPhone}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openChatForUser(p.userId)}
                          className="h-10 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>মেসেজ</span>
                        </button>
                        {p.screenshotDataUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewImg(p.screenshotDataUrl)}
                            className="h-10 px-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>স্ক্রিনশট দেখুন</span>
                          </button>
                        )}
                        {p.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePaymentAction(p.id, 'approved')}
                              className="h-10 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>অনুমোদন (VIP Pro)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePaymentAction(p.id, 'rejected')}
                              className="h-10 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-300 text-xs font-bold cursor-pointer"
                            >
                              বাতিল করুন
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'chats' && (
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-3">
                {/* User Thread List Pane */}
                <div
                  className={`min-h-0 rounded-2xl bg-slate-900/90 border border-white/10 flex flex-col overflow-hidden ${
                    selectedChatUserId ? 'hidden lg:flex' : 'flex'
                  }`}
                >
                  <div className="p-3 border-b border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Headset className="w-4 h-4 text-amber-400" />
                        <h2 className="text-sm font-extrabold text-white">
                          সাপোর্ট চ্যাট ({data.users.length})
                        </h2>
                      </div>
                      {totalUnreadChats > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-extrabold tabular-nums">
                          {totalUnreadChats} নতুন
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={chatSearch}
                        onChange={(e) => setChatSearch(e.target.value)}
                        placeholder="নাম, ফোন বা আইডি দিয়ে খুঁজুন..."
                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-800 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setChatFilterUnread(false)}
                        className={`flex-1 h-8 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          !chatFilterUnread
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        সব ইউজার ({data.users.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatFilterUnread(true)}
                        className={`flex-1 h-8 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          chatFilterUnread
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        অপঠিত ({totalUnreadChats})
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto divide-y divide-white/5">
                    {inboxItems.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        কোনো ইউজার পাওয়া যায়নি
                      </div>
                    ) : (
                      inboxItems.map((item) => {
                        const isSelected = selectedChatUserId === item.user.id;
                        return (
                          <button
                            key={item.user.id}
                            type="button"
                            onClick={() => openChatForUser(item.user.id)}
                            className={`w-full p-3.5 text-left flex items-start justify-between gap-2.5 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-amber-400/15 border-l-4 border-amber-400'
                                : 'hover:bg-slate-800/70'
                            }`}
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-extrabold text-white truncate">
                                  {item.user.name}
                                </span>
                                {item.user.vipStatus === 'active' && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[9px] font-extrabold">
                                    VIP Pro
                                  </span>
                                )}
                                {item.user.isBlocked && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/30 text-rose-300 text-[9px] font-extrabold">
                                    Blocked
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono-tabular truncate">
                                {item.user.phone} • {item.user.id}
                              </div>
                              <p
                                className={`text-[11px] truncate ${
                                  item.adminUnreadCount > 0
                                    ? 'text-amber-200 font-bold'
                                    : 'text-slate-400'
                                }`}
                              >
                                {item.lastMessageText
                                  ? item.lastMessageSender === 'support'
                                    ? `Support Team: ${item.lastMessageText}`
                                    : item.lastMessageText
                                  : 'মেসেজ পাঠাতে ট্যাপ করুন'}
                              </p>
                            </div>

                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              {item.lastMessageTime && (
                                <span className="text-[10px] text-slate-400 tabular-nums">
                                  {formatBanglaTime(item.lastMessageTime)}
                                </span>
                              )}
                              {item.adminUnreadCount > 0 && (
                                <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                                  {item.adminUnreadCount}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Isolated Conversation View Pane */}
                <div
                  className={`min-h-0 rounded-2xl bg-slate-900/90 border border-white/10 flex flex-col overflow-hidden ${
                    selectedChatUserId ? 'flex' : 'hidden lg:flex'
                  }`}
                >
                  {!selectedChatEntry ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center">
                        <Headset className="w-6 h-6" />
                      </div>
                      <div className="space-y-1 max-w-xs">
                        <div className="text-sm font-extrabold text-white">
                          একজন ইউজার নির্বাচন করুন
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          বাম পাশের তালিকা থেকে যেকোনো ইউজার সিলেক্ট করলে শুধুমাত্র সেই ইউজারের
                          আলাদা Support Chat দেখতে ও উত্তর দিতে পারবেন।
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Selected User Chat Header */}
                      <div className="p-2.5 sm:p-3.5 bg-slate-800/80 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => setSelectedChatUserId(null)}
                            aria-label="ইউজার তালিকায় ফিরুন"
                            className="lg:hidden h-9 px-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>তালিকা</span>
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                                {selectedChatEntry.user.name}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md border text-[9px] sm:text-[10px] font-extrabold ${
                                  selectedChatEntry.user.vipStatus === 'active'
                                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                                    : 'bg-slate-700 border-white/10 text-slate-300'
                                }`}
                              >
                                {getVipLabel(selectedChatEntry.user)}
                              </span>
                              {selectedChatEntry.user.isBlocked && (
                                <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/40 text-rose-300 text-[9px] sm:text-[10px] font-extrabold">
                                  Blocked
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] sm:text-[11px] text-slate-400 font-mono-tabular truncate">
                              {selectedChatEntry.user.phone} • {selectedChatEntry.user.id}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={blockingUserId === selectedChatEntry.user.id}
                          onClick={() =>
                            handleToggleUserBlock(
                              selectedChatEntry.user.id,
                              !selectedChatEntry.user.isBlocked,
                            )
                          }
                          className={`h-9 sm:min-h-[42px] px-2.5 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                            selectedChatEntry.user.isBlocked
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200'
                          }`}
                        >
                          {selectedChatEntry.user.isBlocked ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span>Unblock</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span>Block</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Messages List (strictly isolated to selected user) */}
                      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3 bg-[#0B1120]">
                        {selectedChatEntry.messages.length === 0 ? (
                          <div className="rounded-xl bg-slate-800/50 border border-white/5 p-6 text-center text-xs text-slate-400">
                            এই ইউজারের সাথে এখনো কোনো চ্যাট শুরু হয়নি। নিচ থেকে Support Team হিসেবে
                            মেসেজ পাঠান।
                          </div>
                        ) : (
                          selectedChatEntry.messages.map((msg) => {
                            const isSupport = msg.sender === 'support';
                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col ${
                                  isSupport ? 'items-end' : 'items-start'
                                }`}
                              >
                                <div
                                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                                    isSupport
                                      ? 'bg-amber-400/15 border-amber-400/35 text-slate-100 rounded-br-sm'
                                      : 'bg-slate-800 border-white/10 text-slate-100 rounded-bl-sm'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-3 mb-1">
                                    <span
                                      className={`text-[10px] font-extrabold inline-flex items-center gap-1 ${
                                        isSupport ? 'text-amber-300' : 'text-sky-300'
                                      }`}
                                    >
                                      {isSupport ? (
                                        <>
                                          <Headset className="w-3 h-3" />
                                          <span>Support Team</span>
                                          {msg.isAuto && (
                                            <span className="px-1 py-0.2 rounded bg-slate-800 text-slate-300 text-[9px]">
                                              FAQ
                                            </span>
                                          )}
                                        </>
                                      ) : (
                                        <span>{selectedChatEntry.user.name}</span>
                                      )}
                                    </span>
                                    <span className="text-[10px] text-slate-400 tabular-nums">
                                      {formatBanglaTime(msg.createdAt)}
                                    </span>
                                  </div>
                                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                </div>
                              </div>
                            );
                          })
                        )}
                        <div ref={chatMessagesEndRef} />
                      </div>

                      {selectedChatEntry.user.isBlocked && (
                        <div className="px-4 py-2 bg-rose-500/15 border-t border-rose-400/30 text-[11px] font-semibold text-rose-200 flex items-center gap-2">
                          <Ban className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            এই ইউজার বর্তমানে Blocked — ইউজার নতুন মেসেজ পাঠাতে পারবে না। চালু করতে
                            উপরের Unblock বাটনে ক্লিক করুন।
                          </span>
                        </div>
                      )}

                      {/* Reply Composer */}
                      <form
                        onSubmit={handleSendAdminMessage}
                        className="p-3 bg-slate-800/80 border-t border-white/10 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={chatDraft}
                          onChange={(e) => setChatDraft(e.target.value)}
                          placeholder="Support Team হিসেবে মেসেজ লিখুন..."
                          className="flex-1 h-11 px-3.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          disabled={!chatDraft.trim() || sendingChat}
                          className="h-11 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>পাঠান</span>
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            )}

            {tab === 'users' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-extrabold text-white">
                    নিবন্ধিত ইউজার ({data.users.length})
                  </h2>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="নাম, ফোন বা ইউজার আইডি খুঁজুন..."
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-800 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="rounded-2xl bg-slate-800/60 border border-white/10 p-8 text-center text-xs text-slate-400">
                    কোনো ইউজার পাওয়া যায়নি
                  </div>
                ) : (
                  filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl bg-slate-800/80 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-white">{u.name}</span>
                          {u.vipStatus === 'active' && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-extrabold inline-flex items-center gap-1">
                              <Crown className="w-3 h-3" /> VIP Pro ({u.vipPlan})
                            </span>
                          )}
                          {u.isBlocked && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/30 text-rose-300 text-[10px] font-extrabold inline-flex items-center gap-1">
                              <Ban className="w-3 h-3" /> Blocked
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 font-mono-tabular">
                          {u.id} • {u.phone} {u.email ? `• ${u.email}` : ''} • {u.countryCode}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openChatForUser(u.id)}
                          className="min-h-[40px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>মেসেজ করুন</span>
                        </button>
                        <button
                          type="button"
                          disabled={blockingUserId === u.id}
                          onClick={() => handleToggleUserBlock(u.id, !u.isBlocked)}
                          className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                            u.isBlocked
                              ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-300'
                              : 'bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-rose-300'
                          }`}
                        >
                          {u.isBlocked ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Unblock</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>Block</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserVip(u.id, true, '3m')}
                          className="min-h-[40px] px-3 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-400/30 text-sky-200 text-xs font-extrabold cursor-pointer"
                        >
                          3M VIP Pro
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserVip(u.id, true, '1y')}
                          className="min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          1Y VIP Pro
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserVip(u.id, true, '2y')}
                          className="min-h-[40px] px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          2Y VIP Pro
                        </button>
                        {u.vipStatus === 'active' && (
                          <button
                            type="button"
                            onClick={() => handleToggleUserVip(u.id, false)}
                            className="min-h-[40px] px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
                          >
                            VIP বাতিল
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'campaigns' && (
              <div className="space-y-3">
                <h2 className="text-base font-extrabold text-white">
                  সকল ক্যাম্পেইন ({data.campaigns.length})
                </h2>
                {data.campaigns.length === 0 ? (
                  <div className="rounded-2xl bg-slate-800/60 border border-white/10 p-8 text-center text-xs text-slate-400">
                    কোনো ক্যাম্পেইন এখনো তৈরি হয়নি
                  </div>
                ) : (
                  data.campaigns.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl bg-slate-800/80 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-white">
                          {c.userName} • {c.platform.toUpperCase()} • {c.packageName}
                        </div>
                        <div className="text-xs text-amber-300 truncate max-w-md">{c.link}</div>
                        <div className="text-xs text-slate-400 mt-1 tabular-nums">
                          {c.deliveredViews.toLocaleString()} / {c.targetViews.toLocaleString()} ভিউ •
                          অবস্থা:{' '}
                          <span className="text-white font-bold">
                            {c.status === 'completed'
                              ? 'সম্পন্ন'
                              : c.status === 'running'
                              ? 'চলমান'
                              : 'অপেক্ষমান'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCampaignStatus(c.id, 'running')}
                          className="h-10 px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 text-xs font-bold cursor-pointer"
                        >
                          চলমান করুন
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCampaignStatus(c.id, 'completed')}
                          className="h-10 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          ১০০% সম্পন্ন করুন
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'tickets' && (
              <div className="space-y-3">
                <h2 className="text-base font-extrabold text-white">
                  সাপোর্ট টিকেট ({data.tickets.length})
                </h2>
                {data.tickets.length === 0 ? (
                  <div className="rounded-2xl bg-slate-800/60 border border-white/10 p-8 text-center text-xs text-slate-400">
                    কোনো সাপোর্ট টিকেট নেই
                  </div>
                ) : (
                  data.tickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl bg-slate-800/80 border border-white/10 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold text-white">
                            {t.subject}{' '}
                            <span className="text-xs text-amber-400">({t.category})</span>
                          </div>
                          <div className="text-xs text-slate-400 font-mono-tabular">
                            {t.userName} ({t.userPhone})
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-700 text-xs font-bold">
                          {t.status === 'resolved'
                            ? 'সমাধান হয়েছে'
                            : t.status === 'replied'
                            ? 'উত্তর দেওয়া হয়েছে'
                            : 'খোলা'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{t.message}</p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={replyDrafts[t.id] ?? t.adminReply ?? ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          placeholder="অ্যাডমিনের উত্তর লিখুন..."
                          className="flex-1 min-w-[200px] h-10 px-3 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleTicketReply(t.id, 'replied')}
                          className="h-10 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          উত্তর পাঠান
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTicketReply(t.id, 'resolved')}
                          className="h-10 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          সমাধান হয়েছে
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'settings' && (
              <form
                onSubmit={handleSaveSettings}
                className="rounded-2xl bg-slate-800/80 border border-white/10 p-5 space-y-4 max-w-xl"
              >
                <h2 className="text-base font-extrabold text-white">
                  পেমেন্ট নম্বর ও প্যাকেজ সেটিংস
                </h2>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    bKash পার্সোনাল নম্বর
                  </label>
                  <input
                    type="text"
                    required
                    value={bkash}
                    onChange={(e) => setBkash(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono-tabular text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Nagad পার্সোনাল নম্বর
                  </label>
                  <input
                    type="text"
                    required
                    value={nagad}
                    onChange={(e) => setNagad(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono-tabular text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      ৩ মাস VIP Pro (৳)
                    </label>
                    <input
                      type="number"
                      required
                      value={price3m}
                      onChange={(e) => setPrice3m(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono-tabular text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      ১ বছর VIP Pro (৳)
                    </label>
                    <input
                      type="number"
                      required
                      value={price1y}
                      onChange={(e) => setPrice1y(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono-tabular text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      ২ বছর VIP Pro (৳)
                    </label>
                    <input
                      type="number"
                      required
                      value={price2y}
                      onChange={(e) => setPrice2y(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-white/10 text-sm font-mono-tabular text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    অ্যাপ নোটিশ
                  </label>
                  <input
                    type="text"
                    value={announcement}
                    onChange={(e) => setAnnouncement(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-900 border border-white/10 text-sm text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm cursor-pointer"
                >
                  সেটিংস সংরক্ষণ করুন
                </button>
              </form>
            )}
          </>
        )}
      </div>

      {/* Screenshot Preview Lightbox */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-60 bg-black/85 flex items-center justify-center p-4"
        >
          <img
            src={previewImg}
            alt="Payment verification screenshot"
            className="max-w-full max-h-[85vh] rounded-2xl border border-white/20"
          />
        </div>
      )}
    </div>
  );
}
