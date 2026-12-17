import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Check,
  Clock,
  Copy,
  Crown,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Link2,
  Lock,
  Mail,
  Phone,
  Play,
  Rocket,
  Settings,
  Shield,
  Sparkles,
  Upload,
  User as UserIcon,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {
  COUNTRIES,
  PACKAGES,
  UIStrings,
  formatLocalizedPrice,
  getCountryGateways,
  getModalStrings,
  localizeNotification,
  localizeServerError,
} from '../data/catalog';
import { NOTIFICATION_CATEGORY_META } from '../data/pushNotifications';
import { getLocalizedCategoryBadgeLabel } from '../data/pushNotificationsI18n';
import { isRemovedNotification } from '../lib/supabaseDb';
import {
  AppSettings,
  CountryCode,
  CountryConfig,
  LanguageCode,
  NotificationItem,
  TikTokProfileLookup,
  TikTokVideoItem,
  UserProfile,
} from '../types';
import {
  BkashBadge,
  FacebookLogo,
  NagadBadge,
  TikTokLogo,
} from './BrandIcons';

/* ---------------- 1. COUNTRY & LANGUAGE MODAL ---------------- */
export function CountryModal({
  open,
  currentCode,
  settings,
  t,
  onClose,
  onSelectCountry,
}: {
  open: boolean;
  currentCode: CountryCode;
  settings: AppSettings;
  t: UIStrings;
  onClose: () => void;
  onSelectCountry: (code: CountryCode) => void;
}) {
  const [draft, setDraft] = useState<CountryCode>(currentCode);

  useEffect(() => {
    setDraft(currentCode);
  }, [currentCode, open]);

  if (!open) return null;

  const selectedObj = COUNTRIES.find((c) => c.code === draft) || COUNTRIES[0];
  const gateways = getCountryGateways(selectedObj, settings);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">{t.countryModalTitle}</h2>
              <p className="text-[11px] text-slate-500">
                Auto-localized language and payment gateway
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 max-h-[75vh] overflow-y-auto custom-scrollbar">
          <div className="text-[10px] font-extrabold tracking-wider text-slate-600 uppercase">
            SELECT YOUR COUNTRY ({selectedObj.langLabel})
          </div>

          <div className="grid grid-cols-2 gap-2">
            {COUNTRIES.map((c) => {
              const active = draft === c.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setDraft(c.code)}
                  className={`text-left rounded-2xl p-2.5 border transition-all cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-50/40 ring-1 ring-amber-400'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg leading-none">{c.flag}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900 truncate">
                          {c.nativeName}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{c.englishName}</div>
                      </div>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                  </div>
                  <div className="text-[10px] font-extrabold text-amber-600 mt-1.5 tabular-nums">
                    {c.currencyCode} ({c.currencySymbol}) • {c.langLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Payment Methods dynamically updated for selected country */}
          <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3 space-y-2">
            <div className="text-[10px] font-extrabold tracking-wider text-amber-800 uppercase">
              ACTIVE PAYMENT METHODS FOR {selectedObj.nativeName}:
            </div>
            {gateways.map((gw) => (
              <div key={gw.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold truncate text-slate-800">
                  {gw.name}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-white border border-amber-200 font-mono-tabular text-[11px] font-bold text-slate-700 shrink-0">
                  {gw.accountNumber}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCountry(draft);
              onClose();
            }}
            className="h-9 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs shadow-sm cursor-pointer"
          >
            {t.saveContinueBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. LOGIN / REGISTER AUTH MODAL ---------------- */
export function AuthModal({
  open,
  initialMode,
  selectedCountry,
  onClose,
  onSuccess,
}: {
  open: boolean;
  initialMode: 'login' | 'register';
  selectedCountry: CountryConfig;
  onClose: () => void;
  onSuccess: (token: string, user: UserProfile) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [nameEditable, setNameEditable] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [simNumbers, setSimNumbers] = useState<
    Array<{ slot: string; carrier: string; number: string }>
  >([]);
  const [showSimPicker, setShowSimPicker] = useState(false);
  const simPermAskedRef = useRef(false);
  const simRequestedByTapRef = useRef(false);
  const emailChooserOpenedRef = useRef(false);

  const hasNativeGoogleChooser =
    typeof window !== 'undefined' && Boolean(window.AndroidBridge?.chooseGoogleAccount);
  const hasNativeSimReader =
    typeof window !== 'undefined' && Boolean(window.AndroidBridge?.requestSimPhoneNumbers);

  const lang = selectedCountry.langLabel;
  const m = getModalStrings(lang);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setNameEditable(false);
    setShowSimPicker(false);
    simPermAskedRef.current = false;
    simRequestedByTapRef.current = false;
    emailChooserOpenedRef.current = false;
  }, [initialMode, open]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    window.__onAndroidGoogleAccount = (pickedEmail: string) => {
      const clean = typeof pickedEmail === 'string' ? pickedEmail.trim() : '';
      if (clean) {
        setEmail(clean);
      }
    };
    window.__onAndroidSimNumbers = (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (item): item is { slot: string; carrier: string; number: string } =>
              Boolean(item && typeof item.number === 'string' && item.number.trim().length >= 6),
          );
          setSimNumbers(valid);
          if (simRequestedByTapRef.current && valid.length > 0) {
            setShowSimPicker(true);
            simRequestedByTapRef.current = false;
          }
        }
      } catch {
        // Ignore malformed SIM payload
      }
    };
    if (mode === 'register' && window.AndroidBridge?.requestSimPhoneNumbers) {
      window.AndroidBridge.requestSimPhoneNumbers(false);
    }
    return () => {
      delete window.__onAndroidGoogleAccount;
      delete window.__onAndroidSimNumbers;
    };
  }, [open, mode]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError(localizeServerError('সঠিক সম্পূর্ণ নাম লিখুন', lang, m.registerFailed));
        return;
      }
      if (password !== confirmPassword) {
        setError(m.passwordMismatch);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            phone,
            email,
            password,
            countryCode: selectedCountry.code,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(localizeServerError(data.error, lang, m.registerFailed));
          return;
        }
        onSuccess(data.token, data.user);
        onClose();
      } catch {
        setError(m.networkErr);
      } finally {
        setLoading(false);
      }
    } else {
      setLoading(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(localizeServerError(data.error, lang, m.loginFailed));
          return;
        }
        onSuccess(data.token, data.user);
        onClose();
      } catch {
        setError(m.networkErr);
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {mode === 'login' ? m.loginTitle : m.registerTitle}
              </h2>
              <p className="text-[11px] text-slate-500">
                {mode === 'login' ? m.loginSub : m.registerSub}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 max-h-[80vh] overflow-y-auto custom-scrollbar">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label
                htmlFor="vb-display-full-name"
                className="block text-xs font-extrabold text-slate-800 mb-1"
              >
                {m.fullNameLabel} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="vb-display-full-name"
                  name="vb_display_full_name"
                  type="text"
                  readOnly={!nameEditable}
                  value={name}
                  onTouchStart={(e) => {
                    e.currentTarget.readOnly = false;
                    setNameEditable(true);
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.readOnly = false;
                    setNameEditable(true);
                  }}
                  onFocus={(e) => {
                    e.currentTarget.readOnly = false;
                    setNameEditable(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      document.getElementById('vb-reg-phone')?.focus();
                    }
                  }}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={m.fullNamePlaceholder}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  aria-autocomplete="none"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white"
                />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' ? (
              <>
                <div>
                  <label
                    htmlFor="vb-reg-phone"
                    className="block text-xs font-extrabold text-slate-800 mb-1"
                  >
                    {m.phoneLabel} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vb-reg-phone"
                      name="tel"
                      type="tel"
                      required
                      autoComplete="tel"
                      inputMode="tel"
                      value={phone}
                      onFocus={() => {
                        if (simNumbers.length > 0) {
                          setShowSimPicker(true);
                        } else if (
                          hasNativeSimReader &&
                          !simPermAskedRef.current
                        ) {
                          simPermAskedRef.current = true;
                          simRequestedByTapRef.current = true;
                          window.AndroidBridge?.requestSimPhoneNumbers?.(true);
                        }
                      }}
                      onClick={() => {
                        if (simNumbers.length > 0) {
                          setShowSimPicker(true);
                        } else if (hasNativeSimReader) {
                          simRequestedByTapRef.current = true;
                          window.AndroidBridge?.requestSimPhoneNumbers?.(true);
                        }
                      }}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setShowSimPicker(false);
                      }}
                      placeholder={m.phonePlaceholder}
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white"
                    />
                  </div>
                  {showSimPicker && simNumbers.length > 0 && (
                    <div className="mt-1.5 rounded-xl border border-amber-200 bg-amber-50/75 p-1.5 space-y-1">
                      {simNumbers.map((sim) => (
                        <button
                          key={sim.number}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setPhone(sim.number);
                            setShowSimPicker(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100/60 border border-amber-200/70 text-left transition-colors cursor-pointer"
                        >
                          <span className="text-[11px] font-bold text-slate-600 truncate">
                            {sim.slot}
                            {sim.carrier ? ` • ${sim.carrier}` : ''}
                          </span>
                          <span className="text-xs font-extrabold text-slate-900 font-mono-tabular shrink-0">
                            {sim.number}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="vb-reg-email"
                    className="block text-xs font-extrabold text-slate-800 mb-1"
                  >
                    {m.emailOptionalLabel}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vb-reg-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onClick={() => {
                        if (
                          hasNativeGoogleChooser &&
                          !emailChooserOpenedRef.current &&
                          !email.trim()
                        ) {
                          emailChooserOpenedRef.current = true;
                          window.AndroidBridge?.chooseGoogleAccount?.();
                        }
                      }}
                      onFocus={() => {
                        if (
                          hasNativeGoogleChooser &&
                          !emailChooserOpenedRef.current &&
                          !email.trim()
                        ) {
                          emailChooserOpenedRef.current = true;
                          window.AndroidBridge?.chooseGoogleAccount?.();
                        }
                      }}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@example.com"
                      className={`w-full h-10 pl-9 ${
                        hasNativeGoogleChooser ? 'pr-16' : 'pr-3'
                      } rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white`}
                    />
                    {hasNativeGoogleChooser && (
                      <button
                        type="button"
                        onClick={() => window.AndroidBridge?.chooseGoogleAccount?.()}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] font-extrabold cursor-pointer"
                      >
                        Gmail
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vb-reg-password"
                    className="block text-xs font-extrabold text-slate-800 mb-1"
                  >
                    {m.passwordLabel} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vb-reg-password"
                      name="new-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vb-reg-confirm-password"
                    className="block text-xs font-extrabold text-slate-800 mb-1"
                  >
                    {m.confirmPasswordLabel} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vb-reg-confirm-password"
                      name="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="vb-login-identifier"
                    className="block text-xs font-extrabold text-slate-800 mb-1"
                  >
                    {m.identifierLabel} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vb-login-identifier"
                      name="username"
                      type="text"
                      autoComplete="username"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={m.identifierPlaceholder}
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vb-login-password"
                    className="block text-xs font-extrabold text-slate-800 mb-1"
                  >
                    {m.passwordLabel} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="vb-login-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <span>
                {loading
                  ? m.pleaseWait
                  : mode === 'login'
                  ? m.loginSubmit
                  : m.registerSubmit}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="text-xs font-extrabold text-amber-600 hover:text-amber-700 cursor-pointer"
              >
                {mode === 'login' ? m.noAccountLink : m.hasAccountLink}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 3. VIP SUBSCRIPTION & COUNTRY-AUTO PAYMENT MODAL ---------------- */
export function SubscriptionModal({
  open,
  user,
  token,
  settings,
  selectedCountry,
  pendingBoostNote,
  onClose,
  onOpenAuth,
  onSubmitted,
  onGoToProfile,
}: {
  open: boolean;
  user: UserProfile | null;
  token: string | null;
  settings: AppSettings;
  selectedCountry: CountryConfig;
  pendingBoostNote?: string | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onSubmitted: (updatedUser: UserProfile) => void;
  onGoToProfile?: () => void;
}) {
  const gateways = getCountryGateways(selectedCountry, settings);
  const [planId, setPlanId] = useState<'3m' | '1y' | '2y'>('1y');
  const [gatewayId, setGatewayId] = useState<string>(gateways[0].id);
  const [senderPhone, setSenderPhone] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');

  const lang = selectedCountry.langLabel;
  const m = getModalStrings(lang);

  const requiredMs = 24 * 60 * 60 * 1000;
  const createdMs = user?.createdAt ? new Date(user.createdAt).getTime() : null;
  const elapsedMs =
    createdMs !== null && Number.isFinite(createdMs) ? Math.max(0, Date.now() - createdMs) : 0;
  const is3mUnlocked = Boolean(user && createdMs !== null && Number.isFinite(createdMs) && elapsedMs >= requiredMs);

  useEffect(() => {
    setGatewayId(gateways[0].id);
  }, [selectedCountry.code, open]);

  useEffect(() => {
    if (open) {
      setError('');
      setDoneMsg('');
      if (planId === '3m' && !is3mUnlocked) {
        setPlanId('1y');
      }
    }
  }, [open, is3mUnlocked, planId]);

  if (!open) return null;

  const activeGateway = gateways.find((g) => g.id === gatewayId) || gateways[0];
  const amountBDT3M = settings.vip3MonthPriceBDT || 700;
  const amountBDT1Y = settings.vip1YearPriceBDT;
  const amountBDT2Y = settings.vip2YearPriceBDT;

  const priceDisplay3M = formatLocalizedPrice(amountBDT3M, selectedCountry);
  const priceDisplay1Y = formatLocalizedPrice(amountBDT1Y, selectedCountry);
  const priceDisplay2Y = formatLocalizedPrice(amountBDT2Y, selectedCountry);
  const activePriceDisplay =
    planId === '2y' ? priceDisplay2Y : planId === '3m' ? priceDisplay3M : priceDisplay1Y;

  function handleCopyNumber() {
    navigator.clipboard?.writeText(activeGateway.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError(m.invalidImageType);
      return;
    }
    if (file.size > 3_500_000) {
      setError(m.imageTooLarge);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotDataUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !token) {
      onClose();
      onOpenAuth();
      return;
    }
    if (planId === '3m' && !is3mUnlocked) {
      setError(m.plan3mLockNotice);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planId,
          gateway: activeGateway.id,
          senderPhone,
          amountDisplay: activePriceDisplay,
          screenshotDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeServerError(data.error, lang, m.paymentFailed));
        return;
      }
      setDoneMsg(m.paymentSuccess);
      setSenderPhone('');
      setScreenshotDataUrl(null);
      onSubmitted(data.user);
    } catch {
      setError(m.networkErr);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="bg-gradient-to-r from-[#0F172A] via-[#1E1B18] to-[#3B2305] px-5 py-3.5 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-extrabold tracking-tight">VIRALBOOST PRO™ VIP</h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[9px] font-extrabold">
                  VIP PASS
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {m.vipHeaderSub}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar">
          {doneMsg ? (
            <div className="rounded-3xl bg-white border border-amber-300 overflow-hidden shadow-lg">
              <div className="h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400" />
              <div className="p-5 text-center space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold tracking-wider">
                  <Crown className="w-3.5 h-3.5 text-amber-600" />
                  <span>{m.subCongratsBadge}</span>
                </div>

                <div className="relative mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-[0_8px_24px_rgba(245,158,11,0.3)]">
                  <BadgeCheck className="w-9 h-9 stroke-[2.2]" />
                  <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 text-white border-2 border-white flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                    {m.subCongratsTitle}
                  </h3>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold">
                    <span>{activeGateway.name}</span>
                    <span>·</span>
                    <span className="tabular-nums">{activePriceDisplay}</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-left">
                  <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed font-medium">
                    {m.subCongratsDesc}
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToProfile?.();
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 hover:brightness-105 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <span>{m.goToProfileCodeBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-bold text-xs cursor-pointer transition-colors"
                  >
                    {m.stayHereBtn}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {pendingBoostNote && (
                <div className="rounded-2xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-900 space-y-0.5">
                  <div className="font-extrabold flex items-center gap-1.5">
                    <Rocket className="w-3.5 h-3.5 text-amber-600" />
                    <span>{m.campaignReadyTitle}</span>
                  </div>
                  <div className="text-[11px] text-amber-800">{pendingBoostNote}</div>
                  <div className="text-[10px] text-amber-700 font-semibold">
                    {m.campaignReadySub}
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

          {/* Step 1: Plan Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold flex items-center justify-center">
                  1
                </span>
                <span className="text-xs font-extrabold text-slate-900">{m.selectPlanTitle}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/70 text-amber-700 text-[10px] font-bold flex items-center gap-1">
                <Zap className="w-3 h-3 fill-amber-500 text-amber-500" />
                {m.unlimitedCampaignBadge}
              </span>
            </div>

            <div className="flex items-stretch gap-2.5 overflow-x-auto snap-x snap-mandatory pt-3 pb-1 scroll-smooth custom-scrollbar">
              {/* 1 Year VIP Card */}
              <button
                type="button"
                onClick={() => {
                  setPlanId('1y');
                  setError('');
                }}
                className={`w-[46.5%] min-w-[148px] shrink-0 snap-start relative text-left rounded-2xl p-3 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                  planId === '1y'
                    ? 'border-amber-400 bg-gradient-to-br from-amber-50/75 via-white to-amber-50/35 shadow-[0_6px_18px_rgba(245,158,11,0.14)]'
                    : 'border-slate-200/90 bg-gradient-to-br from-white via-white to-amber-50/20 hover:border-amber-300 shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                }`}
              >
                <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-slate-900 border border-amber-400/50 text-amber-300 text-[9px] font-extrabold shadow-sm inline-flex items-center gap-1">
                  <Crown className="w-2.5 h-2.5 text-amber-400" />
                  <span>VIP PRO</span>
                </span>
                <div>
                  <div className="h-1 w-8 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 mb-2" />
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="text-xs font-extrabold text-slate-900 leading-snug">
                      {m.plan1yTitle}
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        planId === '1y'
                          ? 'bg-amber-400 text-slate-950'
                          : 'border border-slate-300 bg-white'
                      }`}
                    >
                      {planId === '1y' && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">{m.plan1yValidity}</div>
                  <div className="mt-2.5 flex items-baseline gap-1 flex-wrap">
                    <span className="text-lg font-extrabold text-amber-600 tabular-nums">
                      {priceDisplay1Y}
                    </span>
                    <span className="text-[10px] text-slate-500">{m.plan1yPeriod}</span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-amber-100/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                    <Check className="w-3 h-3 text-emerald-600 shrink-0 stroke-[2.5]" />
                    <span>{m.plan1yPerk1}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                    <Check className="w-3 h-3 text-emerald-600 shrink-0 stroke-[2.5]" />
                    <span>{m.plan1yPerk2}</span>
                  </div>
                </div>
              </button>

              {/* 2 Years Ultra VIP Card */}
              <button
                type="button"
                onClick={() => {
                  setPlanId('2y');
                  setError('');
                }}
                className={`w-[46.5%] min-w-[148px] shrink-0 snap-start relative text-left rounded-2xl p-3 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                  planId === '2y'
                    ? 'border-amber-400 bg-gradient-to-br from-amber-50/75 via-white to-orange-50/40 shadow-[0_6px_18px_rgba(245,158,11,0.14)]'
                    : 'border-slate-200/90 bg-gradient-to-br from-white via-white to-amber-50/20 hover:border-amber-300 shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                }`}
              >
                <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[9px] font-extrabold shadow-sm">
                  {m.bestOfferBadge}
                </span>
                <div>
                  <div className="h-1 w-8 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 mb-2" />
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="text-xs font-extrabold text-slate-900 leading-snug">
                      {m.plan2yTitle}
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        planId === '2y'
                          ? 'bg-amber-400 text-slate-950'
                          : 'border border-slate-300 bg-white'
                      }`}
                    >
                      {planId === '2y' && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">{m.plan2yValidity}</div>
                  <div className="mt-2.5 flex items-baseline gap-1 flex-wrap">
                    <span className="text-lg font-extrabold text-amber-600 tabular-nums">
                      {priceDisplay2Y}
                    </span>
                    <span className="text-[10px] text-slate-500">{m.plan2yPeriod}</span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-amber-100/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                    <Check className="w-3 h-3 text-emerald-600 shrink-0 stroke-[2.5]" />
                    <span>{m.plan2yPerk1}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                    <Check className="w-3 h-3 text-emerald-600 shrink-0 stroke-[2.5]" />
                    <span>{m.plan2yPerk2}</span>
                  </div>
                </div>
              </button>

              {/* 3 Months VIP Pro Card (Same design & brand, swipe right to reveal, unlocks 24h after signup) */}
              <button
                type="button"
                onClick={() => {
                  if (is3mUnlocked) {
                    setPlanId('3m');
                    setError('');
                  } else {
                    setError(user ? m.plan3mLockNotice : m.plan3mLoginToUnlock);
                  }
                }}
                className={`w-[46.5%] min-w-[148px] shrink-0 snap-start relative text-left rounded-2xl p-3 border-2 transition-all flex flex-col justify-between ${
                  !is3mUnlocked
                    ? 'border-slate-200/90 bg-gradient-to-br from-white via-slate-50/50 to-amber-50/35 cursor-not-allowed shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                    : planId === '3m'
                    ? 'border-amber-400 bg-gradient-to-br from-amber-50/75 via-white to-amber-50/35 shadow-[0_6px_18px_rgba(245,158,11,0.14)] cursor-pointer'
                    : 'border-slate-200/90 bg-gradient-to-br from-white via-white to-amber-50/20 hover:border-amber-300 shadow-[0_2px_8px_rgba(15,23,42,0.04)] cursor-pointer'
                }`}
              >
                <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-slate-900 border border-amber-400/50 text-amber-300 text-[9px] font-extrabold shadow-sm inline-flex items-center gap-1">
                  <Crown className="w-2.5 h-2.5 text-amber-400" />
                  <span>VIP PRO</span>
                </span>
                <div>
                  <div className="h-1 w-8 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 mb-2" />
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="text-xs font-extrabold text-slate-900 leading-snug">
                      {m.plan3mTitle}
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        !is3mUnlocked
                          ? 'bg-amber-100 text-amber-700'
                          : planId === '3m'
                          ? 'bg-amber-400 text-slate-950'
                          : 'border border-slate-300 bg-white'
                      }`}
                    >
                      {!is3mUnlocked ? (
                        <Lock className="w-2.5 h-2.5" />
                      ) : (
                        planId === '3m' && <Check className="w-3 h-3 stroke-[3]" />
                      )}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">{m.plan3mValidity}</div>
                  <div className="mt-2.5 flex items-baseline gap-1 flex-wrap">
                    <span className="text-lg font-extrabold text-amber-600 tabular-nums">
                      {priceDisplay3M}
                    </span>
                    <span className="text-[10px] text-slate-500">{m.plan3mPeriod}</span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-amber-100/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                    <Check className="w-3 h-3 text-emerald-600 shrink-0 stroke-[2.5]" />
                    <span>{m.plan3mPerk1}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                    <Check className="w-3 h-3 text-emerald-600 shrink-0 stroke-[2.5]" />
                    <span>{m.plan3mPerk2}</span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Step 2: Auto-localized Country Gateways */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold flex items-center justify-center">
                2
              </span>
              <span className="text-xs font-extrabold text-slate-900">
                {m.paymentGatewayTitlePrefix} {selectedCountry.nativeName} ({selectedCountry.flag})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {gateways.map((gw) => {
                const isSelected = activeGateway.id === gw.id;
                return (
                  <button
                    key={gw.id}
                    type="button"
                    onClick={() => {
                      setGatewayId(gw.id);
                      setError('');
                    }}
                    className={`relative flex items-center gap-2 p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-amber-400 bg-amber-50/30 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {gw.id === 'bkash' ? (
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 shadow-xs flex items-center justify-center p-0.5 shrink-0">
                        <BkashBadge className="w-full h-full" />
                      </div>
                    ) : gw.id === 'nagad' ? (
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 shadow-xs flex items-center justify-center p-0.5 shrink-0">
                        <NagadBadge className="w-full h-full" />
                      </div>
                    ) : (
                      <div
                        className={`w-8 h-8 rounded-lg ${gw.badgeClass} font-extrabold text-[9px] flex items-center justify-center shrink-0`}
                      >
                        {gw.badgeText}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-extrabold truncate text-slate-900">
                        {gw.name}
                      </div>
                      <div className="text-[9px] truncate text-slate-500">
                        {gw.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-extrabold text-slate-900">{activeGateway.name}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-200/70 text-amber-900 text-[9px] font-bold">
                    {activeGateway.subtitle}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-bold text-slate-600">{m.amountLabel}</div>
                  <div className="text-base font-extrabold text-amber-800 tabular-nums">
                    {activePriceDisplay}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-amber-200/80 p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[9px] font-extrabold tracking-wider text-slate-400 uppercase">
                    {m.accountNumberLabel}
                  </div>
                  <div className="text-sm sm:text-base font-extrabold font-mono-tabular text-slate-900 truncate">
                    {activeGateway.accountNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="h-8 px-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? m.copiedBtn : m.copyBtn}</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-700 leading-relaxed">
                {selectedCountry.langLabel === 'BN'
                  ? activeGateway.instructionsBn
                  : activeGateway.instructionsEn}
              </p>
            </div>
          </div>

          {/* Step 3: Payment Verification */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold flex items-center justify-center">
                3
              </span>
              <span className="text-xs font-extrabold text-slate-900">{m.step3Title}</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-800 mb-1">
                  {m.senderPhoneLabel} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder={m.senderPhonePlaceholder}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono-tabular focus:outline-none focus:border-amber-400 focus:bg-white"
                />
              </div>

              <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 hover:border-amber-400 bg-slate-50/70 p-3 cursor-pointer transition-colors">
                {screenshotDataUrl ? (
                  <div className="flex items-center gap-2.5 w-full">
                    <img
                      src={screenshotDataUrl}
                      alt="Payment screenshot preview"
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200"
                    />
                    <div className="text-[11px] font-bold text-emerald-700 flex-1">
                      {m.screenshotAttachedText}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    <Upload className="w-3.5 h-3.5 text-amber-600" />
                    <span>{m.uploadScreenshotText}</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="submit"
                disabled={loading || (planId === '3m' && !is3mUnlocked)}
                className="w-full h-11 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>
                  {loading
                    ? m.submittingPaymentBtn
                    : user
                    ? m.submitPaymentBtn
                    : m.loginToCompleteBtn}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 4. NEW CAMPAIGN MODAL ---------------- */
export function NewCampaignModal({
  open,
  initialPlatform,
  initialPackageId,
  initialLink,
  lockPlatform = false,
  lang,
  user,
  token,
  onClose,
  onOpenSubscription,
  onOpenAuth,
  onCreated,
}: {
  open: boolean;
  initialPlatform: 'tiktok' | 'facebook';
  initialPackageId?: string;
  initialLink?: string;
  lockPlatform?: boolean;
  lang: LanguageCode;
  user: UserProfile | null;
  token: string | null;
  onClose: () => void;
  onOpenSubscription: (summaryNote?: string) => void;
  onOpenAuth: () => void;
  onCreated: () => void;
}) {
  const [platform, setPlatform] = useState<'tiktok' | 'facebook'>(initialPlatform);
  const [contentType, setContentType] = useState<'video' | 'photo' | 'post'>('video');
  const [link, setLink] = useState(initialLink || '');
  const [packageId, setPackageId] = useState<string>(initialPackageId || 'tt_pro');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const m = getModalStrings(lang);
  const isBangla = lang === 'BN';

  useEffect(() => {
    if (open) {
      setPlatform(initialPlatform);
      setLink(initialLink || '');
      if (initialPackageId) {
        setPackageId(initialPackageId);
      } else {
        setPackageId(initialPlatform === 'tiktok' ? 'tt_pro' : 'fb_pro');
      }
      setError('');
    }
  }, [open, initialPlatform, initialPackageId, initialLink]);

  if (!open) return null;

  const platformPackages = PACKAGES.filter((p) => p.platform === platform);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !token) {
      onClose();
      onOpenAuth();
      return;
    }
    if (user.vipStatus !== 'active') {
      const chosenPkg = platformPackages.find((p) => p.id === packageId) || platformPackages[0];
      const note = link.trim()
        ? `${platform === 'facebook' ? 'Facebook' : 'TikTok'} • ${link.trim().slice(0, 42)} • ${chosenPkg?.name || ''}`
        : undefined;
      onClose();
      onOpenSubscription(note);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          platform,
          contentType,
          link,
          packageId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeServerError(data.error, lang, m.campaignStartFailed));
        return;
      }
      setLink('');
      onCreated();
      onClose();
    } catch {
      setError(m.networkErr);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            {lockPlatform && platform === 'facebook' ? (
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FacebookLogo className="w-5 h-5" />
              </div>
            ) : lockPlatform && platform === 'tiktok' ? (
              <div className="w-9 h-9 rounded-xl bg-slate-950 text-white flex items-center justify-center shrink-0">
                <TikTokLogo className="w-4 h-4" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Rocket className="w-4 h-4" />
              </div>
            )}
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {lockPlatform
                  ? platform === 'facebook'
                    ? m.fbCampaignTitle
                    : m.ttCampaignTitle
                  : m.newCampaignTitle}
              </h2>
              <p className="text-[11px] text-slate-500">
                {lockPlatform && platform === 'facebook'
                  ? 'Page, Video, Photo & Reel Reach Boost'
                  : 'Launch real targeted viral boost'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto custom-scrollbar">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {lockPlatform ? (
            <div
              className={`flex items-center justify-between gap-2 p-2.5 rounded-2xl border-2 ${
                platform === 'facebook'
                  ? 'border-blue-400 bg-blue-50/40'
                  : 'border-amber-400 bg-amber-50/30'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {platform === 'facebook' ? (
                  <FacebookLogo className="w-5 h-5 text-blue-600 shrink-0" />
                ) : (
                  <TikTokLogo className="w-4 h-4 text-slate-950 shrink-0" />
                )}
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {platform === 'facebook' ? 'Facebook' : 'TikTok'}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {platform === 'facebook' ? 'Page, Video & Reel Boost' : 'FYP Boost'}
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                  platform === 'facebook'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {platform === 'facebook' ? 'PAGE REACH' : 'FYP VIRAL'}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setPlatform('tiktok');
                  setPackageId('tt_pro');
                }}
                className={`flex items-center gap-2 p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  platform === 'tiktok'
                    ? 'border-amber-400 bg-amber-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <TikTokLogo className="w-4 h-4 text-slate-950 shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-slate-900">TikTok</div>
                  <div className="text-[10px] text-slate-500">FYP Boost</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlatform('facebook');
                  setPackageId('fb_pro');
                }}
                className={`flex items-center gap-2 p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  platform === 'facebook'
                    ? 'border-blue-400 bg-blue-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <FacebookLogo className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-slate-900">Facebook</div>
                  <div className="text-[10px] text-slate-500">Page &amp; Video</div>
                </div>
              </button>
            </div>
          )}

          <div>
            <div className="text-[11px] font-extrabold text-slate-800 mb-1.5">Content Type</div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setContentType('video')}
                className={`rounded-xl p-2 border text-center flex flex-col items-center gap-1 cursor-pointer ${
                  contentType === 'video'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <Video className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[10px] font-bold">Video</span>
              </button>
              <button
                type="button"
                onClick={() => setContentType('photo')}
                className={`rounded-xl p-2 border text-center flex flex-col items-center gap-1 cursor-pointer ${
                  contentType === 'photo'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[10px] font-bold">Photo</span>
              </button>
              <button
                type="button"
                onClick={() => setContentType('post')}
                className={`rounded-xl p-2 border text-center flex flex-col items-center gap-1 cursor-pointer ${
                  contentType === 'post'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[10px] font-bold">Post / Reel</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-800 mb-1">
              Social Media Link <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                required
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder={
                  platform === 'tiktok'
                    ? 'https://www.tiktok.com/@user/video/...'
                    : 'https://www.facebook.com/reel/...'
                }
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="text-[11px] font-extrabold text-slate-800 mb-1.5">Select Package</div>
            <div className="space-y-1.5">
              {platformPackages.map((p) => {
                const selected = packageId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPackageId(p.id)}
                    className={`w-full text-left rounded-xl p-2.5 border-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-slate-900">{p.name}</span>
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold">
                          {p.badge}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                        {isBangla ? p.viewsBn : p.views.toLocaleString('en-US')} Views +{' '}
                        {isBangla ? p.likesBn : p.likes.toLocaleString('en-US')} Likes +{' '}
                        {isBangla ? p.commentsBn : p.comments.toLocaleString('en-US')} Comments +{' '}
                        {isBangla ? p.followersBn : p.followers.toLocaleString('en-US')} Followers •{' '}
                        {p.speed}
                      </div>
                    </div>
                    {selected && <Check className="w-4 h-4 text-amber-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-2.5 text-[11px] text-slate-700 leading-relaxed">
            📌 <span className="font-extrabold">{m.resultNoteTitle}</span> {m.resultNoteBody}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {loading
                ? 'Launching...'
                : user?.vipStatus === 'active'
                ? 'Start Campaign'
                : 'Unlock VIP to Launch'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 5. NOTIFICATIONS MODAL ---------------- */
export function NotificationsModal({
  open,
  notifications,
  currentUserId,
  currentUserName,
  lang,
  onClose,
  onMarkOneRead,
  onMarkAllRead,
  canMarkRead,
}: {
  open: boolean;
  notifications: NotificationItem[];
  currentUserId?: string | null;
  currentUserName?: string | null;
  lang: LanguageCode;
  onClose: () => void;
  onMarkOneRead?: (id: string) => void;
  onMarkAllRead: () => void;
  canMarkRead: boolean;
}) {
  if (!open) return null;

  const m = getModalStrings(lang);
  const nowMs = Date.now();
  const activeList = notifications.filter((n) => {
    if (isRemovedNotification(n)) return false;
    if (!n.expiresAt) return true;
    const expMs = Date.parse(n.expiresAt);
    return !Number.isFinite(expMs) || expMs > nowMs;
  });

  const unreadTotal = currentUserId
    ? activeList.filter((n) => !n.readBy.includes(currentUserId)).length
    : activeList.length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">{m.notificationsTitle}</h2>
              <p className="text-[11px] text-slate-500">{m.notificationsSub}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canMarkRead && unreadTotal > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-[11px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer whitespace-nowrap"
              >
                {m.markAllReadBtn}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-2.5 overflow-y-auto custom-scrollbar">
          {activeList.length === 0 ? (
            <div className="py-10 px-4 text-center flex flex-col items-center justify-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <h3 className="text-xs font-extrabold text-slate-900">{m.emptyNotificationsTitle}</h3>
              <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed">
                {m.emptyNotificationsSub}
              </p>
            </div>
          ) : (
            activeList.map((n) => {
              const loc = localizeNotification(n, lang, currentUserName);
              const catMeta = n.category ? NOTIFICATION_CATEGORY_META[n.category] : null;
              const isBrandedAuto = Boolean(
                catMeta ||
                  (n.ruleKey &&
                    (n.ruleKey.startsWith('push_') ||
                      n.ruleKey.startsWith('auto_') ||
                      n.ruleKey.startsWith('daily_'))),
              );
              const isUnread = Boolean(currentUserId && !n.readBy.includes(currentUserId));
              const createdDate = new Date(n.createdAt);
              const locale =
                lang === 'BN'
                  ? 'bn-BD'
                  : lang === 'HI'
                  ? 'hi-IN'
                  : lang === 'AR'
                  ? 'ar-SA'
                  : lang === 'MS'
                  ? 'ms-MY'
                  : lang === 'MY'
                  ? 'my-MM'
                  : 'en-US';
              const dateTimeText = Number.isNaN(createdDate.getTime())
                ? ''
                : `${createdDate.toLocaleDateString(locale, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })} • ${createdDate.toLocaleTimeString(locale, {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`;

              return (
                <div
                  key={n.id}
                  onClick={() => {
                    if (isUnread && onMarkOneRead) {
                      onMarkOneRead(n.id);
                    }
                  }}
                  className={`rounded-2xl border p-3.5 space-y-2 transition-all ${
                    isUnread ? 'cursor-pointer ring-1 ring-amber-300/70' : ''
                  } ${
                    isBrandedAuto
                      ? isUnread
                        ? 'bg-gradient-to-br from-amber-50/85 via-white to-amber-50/30 border-amber-300'
                        : 'bg-gradient-to-br from-amber-50/50 via-white to-slate-50 border-amber-200/60'
                      : isUnread
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isUnread && (
                        <span
                          aria-label="Unread"
                          className="w-2 h-2 rounded-full bg-rose-500 shrink-0"
                        />
                      )}
                      {catMeta && n.category ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-tight ${catMeta.badgeClass}`}
                        >
                          {getLocalizedCategoryBadgeLabel(
                            n.category,
                            lang,
                            catMeta.labelBn,
                            catMeta.labelEn,
                          )}
                        </span>
                      ) : isBrandedAuto ? (
                        <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      ) : null}
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {dateTimeText}
                    </span>
                  </div>
                  <h3 className="text-xs font-extrabold text-slate-900 leading-snug">{loc.title}</h3>
                  <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-line">
                    {loc.message}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 6. SUPPORT TICKET MODAL ---------------- */
export function SupportTicketModal({
  open,
  lang,
  user,
  token,
  onClose,
  onOpenAuth,
  onCreated,
}: {
  open: boolean;
  lang: LanguageCode;
  user: UserProfile | null;
  token: string | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onCreated: () => void;
}) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Payment Verification');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const m = getModalStrings(lang);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !token) {
      onClose();
      onOpenAuth();
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subject, category, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeServerError(data.error, lang, m.ticketFailed));
        return;
      }
      setSubject('');
      setMessage('');
      onCreated();
      onClose();
    } catch {
      setError(m.networkErr);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">{m.newTicketTitle}</h2>
              <p className="text-[11px] text-slate-500">24/7 Priority VIP &amp; Payment Support</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-extrabold text-slate-800 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400"
            >
              <option value="Payment Verification">Payment Verification</option>
              <option value="Campaign Delivery">Campaign Delivery</option>
              <option value="Account & VIP">Account &amp; VIP</option>
              <option value="General Inquiry">General Inquiry</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-800 mb-1">
              Subject <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short summary"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-800 mb-1">
              Message <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write details..."
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400 focus:bg-white resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs cursor-pointer"
          >
            {loading ? 'Sending...' : user ? 'Submit Ticket' : 'Login to Submit'}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 7. PROFILE SETTINGS EDIT MODAL ---------------- */
export function ProfileSettingsModal({
  open,
  lang,
  user,
  token,
  onClose,
  onUpdated,
}: {
  open: boolean;
  lang: LanguageCode;
  user: UserProfile | null;
  token: string | null;
  onClose: () => void;
  onUpdated: (user: UserProfile) => void;
}) {
  const [name, setName] = useState(user?.name || '');
  const [nameEditable, setNameEditable] = useState(false);
  const [email, setEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const hasNativeGoogleChooser =
    typeof window !== 'undefined' && Boolean(window.AndroidBridge?.chooseGoogleAccount);

  const m = getModalStrings(lang);

  useEffect(() => {
    if (open && user) {
      setName(user.name);
      setNameEditable(false);
      setEmail(user.email || '');
      setNewPassword('');
      setError('');
    }
  }, [open, user]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    window.__onAndroidGoogleAccount = (pickedEmail: string) => {
      const clean = typeof pickedEmail === 'string' ? pickedEmail.trim() : '';
      if (clean) {
        setEmail(clean);
      }
    };
    return () => {
      delete window.__onAndroidGoogleAccount;
    };
  }, [open]);

  if (!open || !user || !token) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError(localizeServerError('সঠিক সম্পূর্ণ নাম লিখুন', lang, m.updateFailed));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          email,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeServerError(data.error, lang, m.updateFailed));
        return;
      }
      onUpdated(data.user);
      onClose();
    } catch {
      setError(m.networkErr);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">{m.editProfileTitle}</h2>
              <p className="text-[11px] text-slate-500">Update name, email or password</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="vb-profile-display-name"
              className="block text-[11px] font-extrabold text-slate-800 mb-1"
            >
              Full Name
            </label>
            <input
              id="vb-profile-display-name"
              name="vb_profile_display_name"
              type="text"
              readOnly={!nameEditable}
              value={name}
              onTouchStart={(e) => {
                e.currentTarget.readOnly = false;
                setNameEditable(true);
              }}
              onMouseDown={(e) => {
                e.currentTarget.readOnly = false;
                setNameEditable(true);
              }}
              onFocus={(e) => {
                e.currentTarget.readOnly = false;
                setNameEditable(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  document.getElementById('vb-profile-email')?.focus();
                }
              }}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="words"
              spellCheck={false}
              aria-autocomplete="none"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400 focus:bg-white"
            />
          </div>

          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label
                htmlFor="vb-profile-email"
                className="block text-[11px] font-extrabold text-slate-800 mb-1"
              >
                Email (Optional)
              </label>
              <div className="relative">
                <input
                  id="vb-profile-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`w-full h-10 pl-3 ${
                    hasNativeGoogleChooser ? 'pr-16' : 'pr-3'
                  } rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400 focus:bg-white`}
                />
                {hasNativeGoogleChooser && (
                  <button
                    type="button"
                    onClick={() => window.AndroidBridge?.chooseGoogleAccount?.()}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] font-extrabold cursor-pointer"
                  >
                    Gmail
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="vb-profile-new-password"
                className="block text-[11px] font-extrabold text-slate-800 mb-1"
              >
                New Password (Leave blank to keep current)
              </label>
              <input
                id="vb-profile-new-password"
                name="new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400 focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 8. SECRET ADMIN PASSWORD GATE MODAL (150 CLICKS) ---------------- */
export function AdminGateModal({
  open,
  lang,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  lang: LanguageCode;
  onClose: () => void;
  onAuthenticated: (adminToken: string) => void;
}) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const m = getModalStrings(lang);

  useEffect(() => {
    if (open) {
      setPassword('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeServerError(data.error, lang, m.invalidPassErr));
        return;
      }
      onAuthenticated(data.token);
      onClose();
    } catch {
      setError(m.networkErr);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#18181B] border border-amber-500/30 text-white shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">Admin Panel Access</h2>
              <p className="text-[11px] text-zinc-400">ViralBoost Pro Command Center</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-white/10 text-zinc-400 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs font-bold text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1.5">
              {m.adminPassLabel}
            </label>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-sm cursor-pointer"
          >
            {loading ? m.verifyingBtn : m.enterAdminBtn}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 9. TIKTOK REAL PROFILE & VIDEO SELECTOR MODAL ---------------- */
function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function TikTokLookupModal({
  open,
  user,
  token,
  t,
  lang,
  onClose,
  onRequireSubscription,
  onCampaignLaunched,
}: {
  open: boolean;
  user: UserProfile | null;
  token: string | null;
  t: UIStrings;
  lang: LanguageCode;
  onClose: () => void;
  onRequireSubscription: (summaryNote: string, videoUrl: string, packageId: string) => void;
  onCampaignLaunched: () => void;
}) {
  const [usernameInput, setUsernameInput] = useState('');
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [profile, setProfile] = useState<TikTokProfileLookup | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<TikTokVideoItem | null>(null);
  const [manualVideoUrl, setManualVideoUrl] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('tt_pro');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (open) {
      setLookupError('');
      setSubmitError('');
    }
  }, [open]);

  if (!open) return null;

  const m = getModalStrings(lang);
  const isBangla = lang === 'BN';
  const tiktokPackages = PACKAGES.filter((p) => p.platform === 'tiktok');

  async function handleConfirmLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError('');
    setSubmitError('');
    setProfile(null);
    setSelectedVideo(null);
    setManualVideoUrl('');
    setShowManualInput(false);

    const cleaned = usernameInput.trim();
    if (!cleaned) {
      setLookupError(m.enterUsernameErr);
      return;
    }

    setLoadingLookup(true);
    try {
      const res = await fetch(
        `/api/social/tiktok-lookup?username=${encodeURIComponent(cleaned)}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setLookupError(localizeServerError(data.error, lang, m.lookupNotFoundErr));
        return;
      }
      const loaded: TikTokProfileLookup = data.profile;
      setProfile(loaded);
      if (loaded.videos && loaded.videos.length > 0) {
        setSelectedVideo(loaded.videos[0]);
      }
    } catch {
      setLookupError(m.networkErr);
    } finally {
      setLoadingLookup(false);
    }
  }

  async function handleSubmitCampaign() {
    setSubmitError('');
    const chosenUrl = selectedVideo?.videoUrl || manualVideoUrl.trim();
    if (!chosenUrl) {
      setSubmitError(m.selectVideoErr);
      return;
    }
    const chosenPkg = tiktokPackages.find((p) => p.id === selectedPackageId) || tiktokPackages[1];

    // If user is not logged in or does not have active VIP, redirect to VIP subscription modal
    if (!user || !token || user.vipStatus !== 'active') {
      const shortDesc = selectedVideo?.desc
        ? selectedVideo.desc.slice(0, 48) + (selectedVideo.desc.length > 48 ? '...' : '')
        : chosenUrl;
      const summaryNote = `@${profile?.username || 'tiktok'} • "${shortDesc}" • ${chosenPkg.name}`;
      onClose();
      onRequireSubscription(summaryNote, chosenUrl, chosenPkg.id);
      return;
    }

    // Active VIP: submit campaign directly
    setSubmitting(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          platform: 'tiktok',
          contentType: 'video',
          link: chosenUrl,
          packageId: chosenPkg.id,
          videoTitle: selectedVideo?.desc || '',
          thumbnailUrl: selectedVideo?.coverUrl || '',
          authorHandle: profile?.username || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(localizeServerError(data.error, lang, m.submitCampaignErr));
        return;
      }
      onCampaignLaunched();
      onClose();
    } catch {
      setSubmitError(m.networkErr);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-950 text-white flex items-center justify-center shrink-0">
              <TikTokLogo className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">{t.tiktokLookupTitle}</h2>
              <p className="text-[11px] text-slate-500">{t.tiktokLookupSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar">
          {/* Step 1: Username input box + Confirm button */}
          <form onSubmit={handleConfirmLookup} className="space-y-2">
            <label className="block text-xs font-extrabold text-slate-800">
              {t.tiktokLookupPrompt}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder={t.tiktokLookupPlaceholder}
                className="flex-1 h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 focus:bg-white"
              />
              <button
                type="submit"
                disabled={loadingLookup}
                className="h-10 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                {loadingLookup ? t.tiktokSearchingBtn : t.tiktokConfirmBtn}
              </button>
            </div>
          </form>

          {lookupError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs font-bold text-rose-700">
              {lookupError}
            </div>
          )}

          {loadingLookup && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-center space-y-2">
              <div className="w-8 h-8 rounded-full border-3 border-amber-400 border-t-transparent animate-spin mx-auto" />
              <div className="text-xs font-bold text-slate-700">{t.tiktokLoadingMsg}</div>
            </div>
          )}

          {/* Step 2: Real Profile Logo & Videos */}
          {profile && !loadingLookup && (
            <div className="space-y-4">
              {/* Real Profile Card */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-center gap-3">
                <div className="w-13 h-13 rounded-full overflow-hidden border-2 border-amber-400 bg-slate-900 shrink-0 flex items-center justify-center">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.nickname}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <TikTokLogo className="w-6 h-6 text-white" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-extrabold text-slate-900 truncate">
                      {profile.nickname}
                    </h3>
                    {profile.verified && (
                      <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 truncate">
                    @{profile.username}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] font-bold text-slate-700 tabular-nums">
                    <span>{formatCompactCount(profile.followerCount)} Followers</span>
                    <span>{formatCompactCount(profile.heartCount)} Likes</span>
                    <span>
                      {formatCompactCount(profile.videoCount ?? profile.videos.length)} Videos
                    </span>
                  </div>
                </div>
              </div>

              {/* Videos Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900">
                    {t.tiktokSelectVideoStep} ({profile.videos.length})
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    100% Real Videos
                  </span>
                </div>

                {profile.videos.length > 0 ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                      {profile.videos.map((v) => {
                        const isSelected = selectedVideo?.id === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setSelectedVideo(v);
                              setManualVideoUrl('');
                            }}
                            className={`relative rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer group ${
                              isSelected
                                ? 'border-amber-500 ring-2 ring-amber-400/50'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="relative aspect-[3/4] bg-slate-900">
                              {v.coverUrl ? (
                                <img
                                  src={v.coverUrl}
                                  alt={v.desc}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white/40">
                                  <Video className="w-6 h-6" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                              {/* Top-right selection checkmark */}
                              <div
                                className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                                  isSelected
                                    ? 'bg-amber-400 text-slate-950 shadow'
                                    : 'bg-black/45 border border-white/50 text-transparent'
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>

                              {/* Bottom play count + caption */}
                              <div className="absolute bottom-1.5 left-1.5 right-1.5 text-white">
                                <div className="inline-flex items-center gap-1 text-[10px] font-extrabold tabular-nums">
                                  <Play className="w-2.5 h-2.5 fill-white" />
                                  <span>{formatCompactCount(v.playCount)}</span>
                                </div>
                                <p className="text-[9px] text-white/85 line-clamp-1 mt-0.5">
                                  {v.desc}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[10px] text-slate-500">
                        {selectedVideo
                          ? `${m.selectedPrefix} ${selectedVideo.desc.slice(0, 32)}${
                              selectedVideo.desc.length > 32 ? '...' : ''
                            }`
                          : m.tapVideoHint}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowManualInput((prev) => !prev)}
                        className="text-[10px] font-bold text-amber-700 hover:underline shrink-0 cursor-pointer"
                      >
                        {showManualInput ? m.hideLinkBox : m.useLinkInstead}
                      </button>
                    </div>

                    {showManualInput && (
                      <input
                        type="url"
                        value={manualVideoUrl}
                        onChange={(e) => {
                          setManualVideoUrl(e.target.value);
                          if (e.target.value.trim()) setSelectedVideo(null);
                        }}
                        placeholder={`https://www.tiktok.com/@${profile.username}/video/...`}
                        className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-amber-400"
                      />
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2">
                    <div className="text-[11px] font-bold text-amber-900 leading-relaxed">
                      {profile.privateAccount ? m.privateAccountMsg : m.noPublicVideosMsg}
                    </div>
                    <input
                      type="url"
                      value={manualVideoUrl}
                      onChange={(e) => setManualVideoUrl(e.target.value)}
                      placeholder={`https://www.tiktok.com/@${profile.username}/video/...`}
                      className="w-full h-9 px-3 rounded-lg bg-white border border-amber-300 text-xs focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Package Selection */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-slate-900">
                  {t.tiktokSelectPkgStep}
                </div>
                <div className="space-y-1.5">
                  {tiktokPackages.map((p) => {
                    const selected = selectedPackageId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPackageId(p.id)}
                        className={`w-full text-left rounded-xl p-2.5 border-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          selected
                            ? 'border-amber-400 bg-amber-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900">{p.name}</span>
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold">
                              {p.badge}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5 tabular-nums">
                            <Eye className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>
                              {isBangla ? p.viewsBn : p.views.toLocaleString('en-US')} Views +{' '}
                              {isBangla ? p.likesBn : p.likes.toLocaleString('en-US')} Likes +{' '}
                              {isBangla ? p.commentsBn : p.comments.toLocaleString('en-US')} Comments +{' '}
                              {isBangla ? p.followersBn : p.followers.toLocaleString('en-US')} Followers •{' '}
                              {p.speed}
                            </span>
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-amber-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {submitError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
                  {submitError}
                </div>
              )}

              {/* Submit Button -> opens Subscription if not VIP */}
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitCampaign}
                className="w-full h-11 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Rocket className="w-4 h-4" />
                <span>
                  {submitting ? t.tiktokSubmittingBtn : t.tiktokSubmitCampaignBtn}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

