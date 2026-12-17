import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { BottomNav } from './components/BottomNav';
import { CampaignsView } from './components/CampaignsView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import {
  AdminGateModal,
  AuthModal,
  CountryModal,
  NewCampaignModal,
  NotificationsModal,
  ProfileSettingsModal,
  SubscriptionModal,
  SupportTicketModal,
  TikTokLookupModal,
} from './components/Modals';
import { PackagesView } from './components/PackagesView';
import { ProfileView } from './components/ProfileView';
import { SupportView } from './components/SupportView';
import { COUNTRIES, getUIStrings, localizeNotification } from './data/catalog';
import { DAY0_PUSH_SLOTS, DAILY_SLOT_OFFSETS } from './data/pushNotifications';
import { formatEventNotification } from './data/pushNotificationsI18n';
import { isRemovedNotification, subscribeToSyncEvents } from './lib/supabaseDb';
import {
  AppSettings,
  CampaignItem,
  CountryCode,
  NotificationItem,
  PackageItem,
  PaymentItem,
  SupportTicket,
  TabId,
  UserProfile,
} from './types';

const VALID_COUNTRY_CODES: CountryCode[] = ['BD', 'IN', 'MM', 'US', 'SA', 'MY'];
const COUNTRY_STORAGE_KEY = 'vb_country_code';
const GUEST_NOTIFS_KEY = 'vb_guest_notifs';
const GUEST_READ_IDS_KEY = 'vb_guest_read_ids';
const LOCAL_NOTIF_TTL_MS = 12 * 60 * 60 * 1000;

function readSavedCountryCode(): CountryCode | null {
  try {
    if (typeof window === 'undefined') return null;
    const saved = window.localStorage.getItem(COUNTRY_STORAGE_KEY) as CountryCode | null;
    if (saved && VALID_COUNTRY_CODES.includes(saved)) return saved;
  } catch {
    // Ignore storage error
  }
  return null;
}

function saveCountryCode(code: CountryCode): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(COUNTRY_STORAGE_KEY, code);
    }
  } catch {
    // Ignore storage error
  }
}

function readGuestNotifs(): NotificationItem[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(GUEST_NOTIFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const alive = parsed.filter(
      (n): n is NotificationItem =>
        Boolean(n && typeof n.id === 'string') &&
        (!n.expiresAt || Date.parse(n.expiresAt) > now),
    );
    if (alive.length !== parsed.length) {
      window.localStorage.setItem(GUEST_NOTIFS_KEY, JSON.stringify(alive.slice(0, 20)));
    }
    return alive;
  } catch {
    return [];
  }
}

function saveGuestNotifs(list: NotificationItem[]): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(GUEST_NOTIFS_KEY, JSON.stringify(list.slice(0, 20)));
    }
  } catch {
    // Ignore storage error
  }
}

function persistAvatarBackup(userId: string, dataUrl: string): void {
  if (!userId || !dataUrl) return;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`vb_avatar_${userId}`, dataUrl);
      window.AndroidBridge?.saveUserAvatar?.(userId, dataUrl);
    }
  } catch {
    // Ignore storage error
  }
}

function readAvatarBackup(userId: string): string | null {
  if (!userId || typeof window === 'undefined') return null;
  try {
    const nativeVal = window.AndroidBridge?.getUserAvatar?.(userId);
    if (typeof nativeVal === 'string' && nativeVal.startsWith('data:image/')) {
      return nativeVal;
    }
  } catch {
    // Ignore native error
  }
  try {
    const lsVal = window.localStorage.getItem(`vb_avatar_${userId}`);
    if (typeof lsVal === 'string' && lsVal.startsWith('data:image/')) {
      return lsVal;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [countryCode, setCountryCode] = useState<CountryCode>(
    () => readSavedCountryCode() || 'BD',
  );
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [checkingNet, setCheckingNet] = useState(false);

  const [settings, setSettings] = useState<AppSettings>({
    bkashNumber: '01931522988',
    nagadNumber: '01931522988',
    vip3MonthPriceBDT: 700,
    vip1YearPriceBDT: 1200,
    vip2YearPriceBDT: 2000,
    announcement: 'ViralBoost Pro v3.5',
  });

  // Persistent auth session token (survives refresh; restored via /api/auth/me; cleared on logout)
  const [userToken, setUserToken] = useState<string | null>(() => {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem('vb_user_token') : null;
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<UserProfile | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Domain data
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [supportUnreadCount, setSupportUnreadCount] = useState(0);

  // Modals
  const [countryModalOpen, setCountryModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [campaignModalPlatform, setCampaignModalPlatform] = useState<'tiktok' | 'facebook'>('tiktok');
  const [campaignModalPkgId, setCampaignModalPkgId] = useState<string | undefined>(undefined);
  const [campaignModalInitialLink, setCampaignModalInitialLink] = useState<string | undefined>(undefined);
  const [campaignModalLocked, setCampaignModalLocked] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [profileSettingsOpen, setProfileSettingsOpen] = useState(false);
  const [tiktokLookupOpen, setTiktokLookupOpen] = useState(false);
  const [pendingBoostNote, setPendingBoostNote] = useState<string | null>(null);
  const [adminGateOpen, setAdminGateOpen] = useState(false);

  // Secret 150-click counter on the app logo
  const activeTabRef = useRef<TabId>(activeTab);
  activeTabRef.current = activeTab;
  const logoClicksRef = useRef(0);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const notifSeededRef = useRef(false);
  const localReadIdsRef = useRef<Set<string>>(new Set());
  const prevPendingCampaignIdsRef = useRef<Set<string>>(new Set());
  const firedSystemNotifIdsRef = useRef<Set<string>>(
    (() => {
      try {
        const raw =
          typeof window !== 'undefined'
            ? window.localStorage.getItem('vb_fired_sys_notifs')
            : null;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return new Set<string>(parsed.filter((x) => typeof x === 'string'));
          }
        }
      } catch {
        // Ignore storage error
      }
      return new Set<string>();
    })(),
  );
  const [guestReadIds, setGuestReadIds] = useState<string[]>(() => {
    try {
      if (typeof window !== 'undefined') {
        const raw = window.localStorage.getItem(GUEST_READ_IDS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
        }
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const selectedCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];
  const t = getUIStrings(selectedCountry.langLabel);
  const isBangla = selectedCountry.langLabel === 'BN';

  // Enforce active internet connectivity requirement
  const verifyConnectivity = useCallback(async () => {
    setCheckingNet(true);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setCheckingNet(false);
      return;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('/api/health', { cache: 'no-store', signal: controller.signal });
      clearTimeout(timeout);
      setIsOnline(res.ok);
    } catch {
      setIsOnline(false);
    } finally {
      setCheckingNet(false);
    }
  }, []);

  useEffect(() => {
    const goOnline = () => verifyConnectivity();
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    verifyConnectivity();
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [verifyConnectivity]);

  useEffect(() => {
    if (typeof window === 'undefined' || window.__VB_APK_MODE__ || window.AndroidBridge) return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore service worker registration errors
      });
    }
  }, []);

  const mergeLocalReadState = useCallback(
    (list: NotificationItem[], uid?: string | null) => {
      const cleaned = list.filter((n) => !isRemovedNotification(n));
      if (!uid || localReadIdsRef.current.size === 0) return cleaned;
      return cleaned.map((n) =>
        localReadIdsRef.current.has(n.id) && !n.readBy.includes(uid)
          ? { ...n, readBy: [...n.readBy, uid] }
          : n,
      );
    },
    [],
  );

  const loadPublicConfigAndNotifs = useCallback(
    async (tokenOverride?: string | null) => {
      try {
        const activeTok = tokenOverride !== undefined ? tokenOverride : userToken;
        const [cfgRes, notifRes] = await Promise.all([
          fetch('/api/config'),
          fetch('/api/notifications', {
            headers: activeTok ? { Authorization: `Bearer ${activeTok}` } : undefined,
          }),
        ]);
        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (cfg.settings) setSettings(cfg.settings);
        }
        if (notifRes.ok) {
          const n = await notifRes.json();
          if (Array.isArray(n.notifications)) {
            const serverList = (n.notifications as NotificationItem[]).filter(
              (item) => !isRemovedNotification(item),
            );
            if (!activeTok) {
              const localGuest = readGuestNotifs().filter((item) => !isRemovedNotification(item));
              const seen = new Set(serverList.map((item) => item.id));
              const merged = [...localGuest.filter((item) => !seen.has(item.id)), ...serverList].sort(
                (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
              );
              setNotifications(merged);
            } else {
              setNotifications(mergeLocalReadState(serverList, user?.id));
            }
          }
        }
      } catch {
        // Handled by connectivity checker
      }
    },
    [userToken, user?.id, mergeLocalReadState],
  );

  const loadUserResources = useCallback(
    async (tok: string) => {
      try {
        const headers = { Authorization: `Bearer ${tok}` };
        const [meRes, cmpRes, payRes, tktRes, notifRes] = await Promise.all([
          fetch('/api/auth/me', { headers }),
          fetch('/api/campaigns', { headers }),
          fetch('/api/payments', { headers }),
          fetch('/api/tickets', { headers }),
          fetch('/api/notifications', { headers }),
        ]);
        if (meRes.status === 401) {
          try {
            window.localStorage.removeItem('vb_user_token');
          } catch {
            // Ignore storage error
          }
          setUserToken(null);
          setUser(null);
          setCampaigns([]);
          setPayments([]);
          setTickets([]);
          return;
        }
        let fetchedUid: string | null = null;
        if (meRes.ok) {
          const me = await meRes.json();
          const fetchedUser = me.user as UserProfile | undefined;
          if (fetchedUser) {
            if (fetchedUser.avatarDataUrl) {
              persistAvatarBackup(fetchedUser.id, fetchedUser.avatarDataUrl);
            } else {
              const cachedAvatar = readAvatarBackup(fetchedUser.id);
              if (cachedAvatar) {
                fetchedUser.avatarDataUrl = cachedAvatar;
                fetch('/api/auth/profile', {
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tok}`,
                  },
                  body: JSON.stringify({ avatarDataUrl: cachedAvatar }),
                }).catch(() => {
                  // Ignore background re-sync failure
                });
              }
            }
          }
          setUser(fetchedUser || null);
          fetchedUid = fetchedUser?.id || null;
          if (typeof me.supportUnreadCount === 'number') {
            setSupportUnreadCount(activeTabRef.current === 'support' ? 0 : me.supportUnreadCount);
          }
          if (fetchedUser?.countryCode) {
            setCountryCode(fetchedUser.countryCode);
            saveCountryCode(fetchedUser.countryCode);
          }
        }
        if (cmpRes.ok) {
          const cmp = await cmpRes.json();
          setCampaigns(cmp.campaigns || []);
        }
        if (payRes.ok) {
          const pay = await payRes.json();
          setPayments(pay.payments || []);
        }
        if (tktRes.ok) {
          const tkt = await tktRes.json();
          setTickets(tkt.tickets || []);
        }
        if (notifRes.ok) {
          const notif = await notifRes.json();
          setNotifications(mergeLocalReadState(notif.notifications || [], fetchedUid));
        }
      } catch {
        // Ignore transient network errors
      }
    },
    [mergeLocalReadState],
  );

  useEffect(() => {
    if (isOnline) {
      loadPublicConfigAndNotifs(userToken);
      if (userToken) {
        loadUserResources(userToken);
      }
    }
  }, [isOnline, userToken, loadPublicConfigAndNotifs, loadUserResources]);

  const refreshNotifications = useCallback(
    async (tok: string | null) => {
      try {
        const res = await fetch('/api/notifications', {
          headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.notifications)) {
            setNotifications(mergeLocalReadState(data.notifications, user?.id));
          }
        }
      } catch {
        // Ignore transient network errors
      }
    },
    [user?.id, mergeLocalReadState],
  );

  useEffect(() => {
    if (!userToken || !isOnline) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        loadUserResources(userToken);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(() => {
      loadUserResources(userToken);
    }, 12000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(timer);
    };
  }, [userToken, isOnline, loadUserResources]);

  useEffect(() => {
    if (!isOnline) return;
    const unsub = subscribeToSyncEvents(
      { mode: 'user', userId: user?.id || null },
      (eventType) => {
        if (eventType === 'settings_updated' || eventType === 'notification_created') {
          loadPublicConfigAndNotifs(userToken);
        }
        if (userToken) {
          loadUserResources(userToken);
        }
      },
    );
    return () => unsub();
  }, [isOnline, user?.id, userToken, loadPublicConfigAndNotifs, loadUserResources]);

  useEffect(() => {
    prevPendingCampaignIdsRef.current = new Set(
      campaigns.filter((c) => c.status === 'pending').map((c) => c.id),
    );
  }, [campaigns]);

  const hasPendingCampaign = campaigns.some((c) => c.status === 'pending');
  const hasRunningCampaign = campaigns.some((c) => c.status === 'running');
  useEffect(() => {
    if (!userToken || !isOnline) return;
    if (!hasPendingCampaign && !(activeTab === 'campaigns' && hasRunningCampaign)) return;

    const refreshCampaigns = async () => {
      try {
        const res = await fetch('/api/campaigns', {
          headers: { Authorization: `Bearer ${userToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.campaigns)) {
            const list = data.campaigns as CampaignItem[];
            const hadPendingNowActive = list.some(
              (c) => prevPendingCampaignIdsRef.current.has(c.id) && c.status !== 'pending',
            );
            setCampaigns(list);
            if (hadPendingNowActive) {
              refreshNotifications(userToken);
            }
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const intervalMs = hasPendingCampaign ? 2000 : 5000;
    const timer = setInterval(refreshCampaigns, intervalMs);

    const exactTimers: ReturnType<typeof setTimeout>[] = [];
    if (hasPendingCampaign) {
      const now = Date.now();
      for (const c of campaigns) {
        if (c.status !== 'pending') continue;
        const parsedStart = c.startAt ? Date.parse(c.startAt) : NaN;
        const startMs = Number.isFinite(parsedStart)
          ? parsedStart
          : Date.parse(c.createdAt) + 60_000;
        const delay = startMs - now + 250;
        if (delay > 0 && delay <= 90_000) {
          exactTimers.push(setTimeout(refreshCampaigns, delay));
        }
      }
    }

    return () => {
      clearInterval(timer);
      exactTimers.forEach((id) => clearTimeout(id));
    };
  }, [
    userToken,
    isOnline,
    activeTab,
    hasPendingCampaign,
    hasRunningCampaign,
    campaigns,
    refreshNotifications,
  ]);

  // Schedule precise client fetches for Day 0 (0, 2m, 10m, 30m, 2h, 6h) and ongoing daily slots
  useEffect(() => {
    if (!userToken || !user?.createdAt || !isOnline) return;
    const createdMs = Date.parse(user.createdAt);
    if (!Number.isFinite(createdMs)) return;

    const now = Date.now();
    const elapsedMs = Math.max(0, now - createdMs);
    const dayNumber = Math.floor(elapsedMs / 86_400_000);
    const timers: ReturnType<typeof setTimeout>[] = [];

    const milestones: number[] = [];
    if (dayNumber === 0) {
      for (const slot of DAY0_PUSH_SLOTS) {
        milestones.push(slot.offsetMs);
      }
    } else {
      const dayBase = dayNumber * 86_400_000;
      for (const offset of DAILY_SLOT_OFFSETS) {
        milestones.push(dayBase + offset);
      }
    }
    milestones.push((dayNumber + 1) * 86_400_000);

    for (const offset of milestones) {
      const delay = createdMs + offset - now + 350;
      if (delay > 0 && delay <= 2_147_483_647) {
        timers.push(
          setTimeout(() => {
            refreshNotifications(userToken);
          }, delay),
        );
      }
    }

    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [userToken, user?.createdAt, isOnline, refreshNotifications]);

  // Auto-purge / refresh right when any notification hits its 12-hour TTL from creation
  useEffect(() => {
    const expTimestamps = notifications
      .map((n) => (n.expiresAt ? Date.parse(n.expiresAt) : NaN))
      .filter((ms) => Number.isFinite(ms));
    if (expTimestamps.length === 0) return;

    const earliest = Math.min(...expTimestamps);
    const delay = Math.max(250, earliest - Date.now() + 250);
    const timer = setTimeout(() => {
      setNotifications((prev) =>
        prev.filter((n) => !n.expiresAt || Date.parse(n.expiresAt) > Date.now()),
      );
      if (isOnline) {
        refreshNotifications(userToken);
      }
    }, Math.min(delay, 2_147_483_647));

    return () => clearTimeout(timer);
  }, [notifications, userToken, isOnline, refreshNotifications]);

  function handleLogoTap() {
    logoClicksRef.current += 1;
    if (logoClicksRef.current >= 150) {
      logoClicksRef.current = 0;
      setAdminGateOpen(true);
    }
  }

  function handleAuthSuccess(token: string, authedUser: UserProfile) {
    try {
      window.localStorage.setItem('vb_user_token', token);
    } catch {
      // Ignore storage error
    }
    setUserToken(token);
    setUser(authedUser);
    const nextCountry = authedUser.countryCode || countryCode;
    setCountryCode(nextCountry);
    saveCountryCode(nextCountry);
    loadUserResources(token);
    if (
      typeof window !== 'undefined' &&
      !window.__VB_APK_MODE__ &&
      !window.AndroidBridge &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {
        // Ignore permission prompt cancellation
      });
    }
  }

  // Surface newly arrived unread push notifications as a live top banner & phone/browser lock-screen notification
  useEffect(() => {
    if (notifications.length === 0) return;
    if (userToken && !user) return;
    const unseen = notifications.filter((n) => !seenNotifIdsRef.current.has(n.id));
    if (unseen.length === 0) return;

    const now = Date.now();
    const shouldCheckFreshOnly = !notifSeededRef.current;
    unseen.forEach((n) => seenNotifIdsRef.current.add(n.id));
    notifSeededRef.current = true;

    const eligibleUnseen = unseen.filter((n) => {
      const unread = !user || !n.readBy.includes(user.id);
      if (!unread) return false;
      if (!shouldCheckFreshOnly) return true;
      const createdMs = Date.parse(n.createdAt);
      return Number.isFinite(createdMs) && now - createdMs <= 45_000;
    });

    if (eligibleUnseen.length === 0) return;

    const systemTargets = eligibleUnseen
      .filter((n) => !firedSystemNotifIdsRef.current.has(n.id))
      .slice(0, 3);

    if (systemTargets.length === 0) return;

    systemTargets.forEach((n) => firedSystemNotifIdsRef.current.add(n.id));
    try {
      const saved = Array.from(firedSystemNotifIdsRef.current).slice(-120);
      window.localStorage.setItem('vb_fired_sys_notifs', JSON.stringify(saved));
    } catch {
      // Ignore storage error
    }

    for (const target of systemTargets) {
      const loc = localizeNotification(target, selectedCountry.langLabel, user?.name);
      if (typeof window !== 'undefined' && window.AndroidBridge?.showNotificationNow) {
        try {
          window.AndroidBridge.showNotificationNow(target.id, loc.title, loc.message);
        } catch {
          // Ignore native notification error
        }
      } else if (
        typeof window !== 'undefined' &&
        !window.__VB_APK_MODE__ &&
        !window.AndroidBridge &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        const icon = './assets/aistudio/file_0000000059f8821196e54eb2e31e693f_7410c65d.png';
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) =>
              reg.showNotification(loc.title, {
                body: loc.message,
                icon,
                badge: icon,
                tag: target.id,
              }),
            )
            .catch(() => {
              try {
                new Notification(loc.title, { body: loc.message, icon, tag: target.id });
              } catch {
                // Ignore Notification fallback error
              }
            });
        } else {
          try {
            new Notification(loc.title, { body: loc.message, icon, tag: target.id });
          } catch {
            // Ignore Notification fallback error
          }
        }
      }
    }
  }, [notifications, user, userToken, selectedCountry.langLabel]);

  function handleLogout() {
    try {
      window.localStorage.removeItem('vb_user_token');
    } catch {
      // Ignore storage error
    }
    try {
      window.AndroidBridge?.schedulePushNotifications?.('[]');
    } catch {
      // Ignore native bridge error
    }
    setUserToken(null);
    setUser(null);
    setCampaigns([]);
    setPayments([]);
    setTickets([]);
    setSupportUnreadCount(0);
    seenNotifIdsRef.current.clear();
    notifSeededRef.current = false;
    localReadIdsRef.current.clear();
    setGuestReadIds((prev) => {
      try {
        window.localStorage.setItem(GUEST_READ_IDS_KEY, JSON.stringify(prev.slice(-100)));
      } catch {
        // Ignore storage error
      }
      return prev;
    });
    loadPublicConfigAndNotifs(null);
  }

  async function handleSelectCountry(code: CountryCode) {
    setCountryCode(code);
    saveCountryCode(code);
    const targetCountry = COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];

    if (userToken) {
      try {
        const res = await fetch('/api/auth/country', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userToken}`,
          },
          body: JSON.stringify({ countryCode: code }),
        });
        if (res.ok) {
          const json = await res.json();
          setUser(json.user);
          await refreshNotifications(userToken);
        }
      } catch {
        // Ignore
      }
      return;
    }

    const now = Date.now();
    const fmt = formatEventNotification('country_changed', targetCountry.langLabel, {
      countryCode: code,
    });
    const guestNotif: NotificationItem = {
      id: `notif_country_${now}_${Math.random().toString(16).slice(2, 8)}`,
      userId: 'guest',
      ruleKey: `event_country_changed|${code}`,
      category: 'creator_dashboard',
      isPromo: false,
      title: fmt.title,
      message: fmt.message,
      readBy: [],
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + LOCAL_NOTIF_TTL_MS).toISOString(),
    };
    const nextGuestList = [guestNotif, ...readGuestNotifs()].slice(0, 20);
    saveGuestNotifs(nextGuestList);
    setNotifications((prev) => [guestNotif, ...prev.filter((item) => item.id !== guestNotif.id)]);
  }

  async function handleUploadAvatar(dataUrl: string) {
    if (!userToken) return;
    if (user?.id) {
      persistAvatarBackup(user.id, dataUrl);
      setUser((prev) => (prev ? { ...prev, avatarDataUrl: dataUrl } : prev));
    }
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ avatarDataUrl: dataUrl }),
      });
      if (res.ok) {
        const json = await res.json();
        const updatedUser = json.user as UserProfile | undefined;
        if (updatedUser) {
          const finalAvatar = updatedUser.avatarDataUrl || dataUrl;
          persistAvatarBackup(updatedUser.id, finalAvatar);
          setUser({ ...updatedUser, avatarDataUrl: finalAvatar });
        }
      }
    } catch {
      // Keep local/native backup even on transient error
    }
  }

  const markNotificationsRead = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      if (!userToken || !user) {
        setGuestReadIds((prev) => {
          const merged = Array.from(new Set([...prev, ...ids])).slice(-150);
          try {
            window.localStorage.setItem(GUEST_READ_IDS_KEY, JSON.stringify(merged));
          } catch {
            // Ignore storage error
          }
          return merged;
        });
        return;
      }
      const idSet = new Set(ids);
      ids.forEach((id) => localReadIdsRef.current.add(id));
      // Optimistically clear the red bell badge immediately while keeping cards visible for 12h
      setNotifications((prev) =>
        prev.map((n) =>
          idSet.has(n.id) && !n.readBy.includes(user.id)
            ? { ...n, readBy: [...n.readBy, user.id] }
            : n,
        ),
      );
      try {
        const res = await fetch('/api/notifications/read', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userToken}`,
          },
          body: JSON.stringify({ ids }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.notifications)) {
            setNotifications(mergeLocalReadState(data.notifications, user.id));
          }
        }
      } catch {
        // Ignore transient network error
      }
    },
    [userToken, user, mergeLocalReadState],
  );

  function handleMarkOneRead(id: string) {
    markNotificationsRead([id]);
  }

  async function handleMarkAllRead() {
    if (!userToken || !user) return;
    notifications.forEach((n) => localReadIdsRef.current.add(n.id));
    setNotifications((prev) =>
      prev.map((n) => (n.readBy.includes(user.id) ? n : { ...n, readBy: [...n.readBy, user.id] })),
    );
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.notifications)) {
          setNotifications(mergeLocalReadState(data.notifications, user.id));
          return;
        }
      }
      loadUserResources(userToken);
    } catch {
      // Ignore
    }
  }

  function openNewCampaignFor(
    platform: 'tiktok' | 'facebook',
    pkgId?: string,
    lockPlatform = false,
    initialLink?: string,
  ) {
    setCampaignModalPlatform(platform);
    setCampaignModalPkgId(pkgId);
    setCampaignModalInitialLink(initialLink);
    setCampaignModalLocked(lockPlatform);
    setCampaignModalOpen(true);
  }

  const activeNotifications = notifications.filter(
    (n) => !isRemovedNotification(n) && (!n.expiresAt || Date.parse(n.expiresAt) > Date.now()),
  );
  const unreadVisibleIds = user
    ? activeNotifications.filter((n) => !n.readBy.includes(user.id)).map((n) => n.id)
    : activeNotifications.filter((n) => !guestReadIds.includes(n.id)).map((n) => n.id);
  const unreadVisibleIdsKey = unreadVisibleIds.join(',');
  const unreadCount = unreadVisibleIds.length;

  // Clear red bell badge as soon as the user opens and views the Notification modal,
  // while keeping the notification messages visible in the list for the full 12-hour TTL.
  useEffect(() => {
    if (!notifModalOpen || !isOnline || !unreadVisibleIdsKey) return;
    markNotificationsRead(unreadVisibleIdsKey.split(',').filter(Boolean));
  }, [notifModalOpen, isOnline, unreadVisibleIdsKey, markNotificationsRead]);

  // Strict Internet Connection Guard
  if (!isOnline) {
    return (
      <div className="min-h-screen bg-[#0F172A] text-white flex items-center justify-center p-5">
        <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-amber-400/30 p-7 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400 flex items-center justify-center mx-auto">
            <WifiOff className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-white">{t.offlineTitle}</h1>
            <p className="text-xs text-slate-300 leading-relaxed">{t.offlineDesc}</p>
          </div>
          <button
            type="button"
            onClick={verifyConnectivity}
            disabled={checkingNet}
            className="w-full h-11 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${checkingNet ? 'animate-spin' : ''}`} />
            <span>{t.retryBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        selectedCountry={selectedCountry}
        t={t}
        user={user}
        unreadCount={unreadCount}
        supportUnreadCount={supportUnreadCount}
        onOpenNotifications={() => {
          setNotifModalOpen(true);
          if (
            typeof window !== 'undefined' &&
            !window.__VB_APK_MODE__ &&
            !window.AndroidBridge &&
            typeof Notification !== 'undefined' &&
            Notification.permission === 'default'
          ) {
            Notification.requestPermission().catch(() => {
              // Ignore permission cancellation
            });
          }
        }}
        onOpenLogin={() => {
          setAuthInitialMode('login');
          setAuthModalOpen(true);
        }}
        onLogoTap={handleLogoTap}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-3.5 pb-20 md:pb-10">
        {activeTab === 'home' && (
          <HomeView
            user={user}
            campaigns={campaigns}
            t={t}
            onNavigate={setActiveTab}
            onOpenSubscription={() => {
              setPendingBoostNote(null);
              setSubModalOpen(true);
            }}
            onStartOrder={(platform) => {
              if (platform === 'tiktok') {
                setTiktokLookupOpen(true);
              } else {
                openNewCampaignFor(platform, undefined, true);
              }
            }}
            onOpenNotifications={() => setNotifModalOpen(true)}
          />
        )}

        {activeTab === 'packages' && (
          <PackagesView
            user={user}
            t={t}
            isBangla={isBangla}
            onOpenSubscription={() => setSubModalOpen(true)}
            onSelectPackage={(pkg: PackageItem) => openNewCampaignFor(pkg.platform, pkg.id, true)}
          />
        )}

        {activeTab === 'campaigns' && (
          <CampaignsView
            user={user}
            campaigns={campaigns}
            t={t}
            isBangla={isBangla}
            onOpenNewCampaign={() => openNewCampaignFor('tiktok', undefined, false)}
            onBoostAgain={(camp) =>
              openNewCampaignFor(camp.platform, camp.packageId, true, camp.link)
            }
            onOpenSubscription={() => setSubModalOpen(true)}
          />
        )}

        {activeTab === 'support' && (
          <SupportView
            user={user}
            token={userToken}
            t={t}
            lang={selectedCountry.langLabel}
            onOpenSubscription={() => setSubModalOpen(true)}
            onNavigate={setActiveTab}
            onOpenAuth={() => {
              setAuthInitialMode('login');
              setAuthModalOpen(true);
            }}
            onSupportRead={() => setSupportUnreadCount(0)}
            onUserUpdated={() => {
              if (userToken) loadUserResources(userToken);
            }}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            user={user}
            token={userToken}
            campaigns={campaigns}
            payments={payments}
            selectedCountry={selectedCountry}
            t={t}
            onOpenAuth={() => {
              setAuthInitialMode('login');
              setAuthModalOpen(true);
            }}
            onOpenSubscription={() => setSubModalOpen(true)}
            onOpenCountryModal={() => setCountryModalOpen(true)}
            onOpenProfileSettings={() => setProfileSettingsOpen(true)}
            onUploadAvatar={handleUploadAvatar}
            onVipActivated={(updatedUser, updatedPayments) => {
              setUser(updatedUser);
              setPayments(updatedPayments);
              if (userToken) loadUserResources(userToken);
            }}
            onLogout={handleLogout}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        t={t}
        supportUnreadCount={supportUnreadCount}
      />

      <CountryModal
        open={countryModalOpen}
        currentCode={countryCode}
        settings={settings}
        t={t}
        onClose={() => setCountryModalOpen(false)}
        onSelectCountry={handleSelectCountry}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authInitialMode}
        selectedCountry={selectedCountry}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <SubscriptionModal
        open={subModalOpen}
        user={user}
        token={userToken}
        settings={settings}
        selectedCountry={selectedCountry}
        pendingBoostNote={pendingBoostNote}
        onClose={() => {
          setSubModalOpen(false);
          setPendingBoostNote(null);
        }}
        onOpenAuth={() => {
          setAuthInitialMode('login');
          setAuthModalOpen(true);
        }}
        onSubmitted={(updatedUser) => {
          setUser(updatedUser);
          setPendingBoostNote(null);
          if (userToken) loadUserResources(userToken);
        }}
        onGoToProfile={() => setActiveTab('profile')}
      />

      <TikTokLookupModal
        open={tiktokLookupOpen}
        user={user}
        token={userToken}
        t={t}
        lang={selectedCountry.langLabel}
        onClose={() => setTiktokLookupOpen(false)}
        onRequireSubscription={(summaryNote) => {
          setPendingBoostNote(summaryNote);
          setSubModalOpen(true);
        }}
        onCampaignLaunched={() => {
          if (userToken) loadUserResources(userToken);
          setActiveTab('campaigns');
        }}
      />

      <NewCampaignModal
        open={campaignModalOpen}
        initialPlatform={campaignModalPlatform}
        initialPackageId={campaignModalPkgId}
        initialLink={campaignModalInitialLink}
        lockPlatform={campaignModalLocked}
        lang={selectedCountry.langLabel}
        user={user}
        token={userToken}
        onClose={() => {
          setCampaignModalOpen(false);
          setCampaignModalInitialLink(undefined);
        }}
        onOpenSubscription={(summaryNote) => {
          setPendingBoostNote(summaryNote || null);
          setSubModalOpen(true);
        }}
        onOpenAuth={() => {
          setAuthInitialMode('login');
          setAuthModalOpen(true);
        }}
        onCreated={() => {
          if (userToken) loadUserResources(userToken);
          setActiveTab('campaigns');
        }}
      />

      <NotificationsModal
        open={notifModalOpen}
        notifications={activeNotifications}
        currentUserId={user?.id || null}
        currentUserName={user?.name || null}
        lang={selectedCountry.langLabel}
        onClose={() => setNotifModalOpen(false)}
        onMarkOneRead={handleMarkOneRead}
        onMarkAllRead={handleMarkAllRead}
        canMarkRead={Boolean(userToken)}
      />

      <SupportTicketModal
        open={ticketModalOpen}
        lang={selectedCountry.langLabel}
        user={user}
        token={userToken}
        onClose={() => setTicketModalOpen(false)}
        onOpenAuth={() => {
          setAuthInitialMode('login');
          setAuthModalOpen(true);
        }}
        onCreated={() => {
          if (userToken) loadUserResources(userToken);
        }}
      />

      <ProfileSettingsModal
        open={profileSettingsOpen}
        lang={selectedCountry.langLabel}
        user={user}
        token={userToken}
        onClose={() => setProfileSettingsOpen(false)}
        onUpdated={(updated) => setUser(updated)}
      />

      <AdminGateModal
        open={adminGateOpen}
        lang={selectedCountry.langLabel}
        onClose={() => setAdminGateOpen(false)}
        onAuthenticated={(tok) => setAdminToken(tok)}
      />

      {adminToken && (
        <AdminPanel
          adminToken={adminToken}
          onClose={() => {
            setAdminToken(null);
            if (userToken) loadUserResources(userToken);
            else loadPublicConfigAndNotifs(null);
          }}
          onSettingsUpdated={(updated) => setSettings(updated)}
        />
      )}
    </div>
  );
}
