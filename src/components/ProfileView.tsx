import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Camera,
  Check,
  Clock,
  CreditCard,
  Crown,
  Globe,
  Headset,
  LogOut,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import { UIStrings } from '../data/catalog';
import { isExpiredRejectedPayment } from '../lib/supabaseDb';
import { CampaignItem, CountryConfig, PaymentItem, UserProfile } from '../types';

interface ProfileViewProps {
  user: UserProfile | null;
  token: string | null;
  campaigns: CampaignItem[];
  payments: PaymentItem[];
  selectedCountry: CountryConfig;
  t: UIStrings;
  onOpenAuth: () => void;
  onOpenSubscription: () => void;
  onOpenCountryModal: () => void;
  onOpenProfileSettings: () => void;
  onUploadAvatar: (dataUrl: string) => void;
  onVipActivated: (updatedUser: UserProfile, updatedPayments: PaymentItem[]) => void;
  onLogout: () => void;
}

function formatDateLocal(iso: string, lang: CountryConfig['langLabel']): string {
  const d = new Date(iso);
  if (lang === 'BN') {
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear().toString();
    const toBn = (s: string) => s.replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[Number(ch)]);
    return `${toBn(day)}/${toBn(month)}/${toBn(year)}`;
  }
  return d.toLocaleDateString('en-US');
}

function formatRemainingDays(
  iso: string,
  lang: CountryConfig['langLabel'],
  suffix: string,
): string {
  const diffMs = Date.parse(iso) - Date.now();
  const days = Number.isFinite(diffMs) ? Math.max(0, Math.ceil(diffMs / 86_400_000)) : 0;
  const numStr =
    lang === 'BN'
      ? String(days).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[Number(ch)])
      : String(days);
  return `${numStr} ${suffix}`;
}

function formatGatewayLabel(gateway: string, lang: CountryConfig['langLabel']): string {
  const g = gateway.toLowerCase();
  if (g === 'bkash') return 'bKash';
  if (g === 'nagad') return lang === 'BN' ? 'Nagad (নগদ)' : 'Nagad';
  if (g === 'visa_dual') return 'Visa Dual Currency';
  if (g === 'mastercard_dual') return 'Mastercard Dual';
  if (g === 'amex_dual') return 'Amex Dual Card';
  return gateway.replace(/_/g, ' ').toUpperCase();
}

function getPendingStepLabels(lang: CountryConfig['langLabel']): [string, string, string] {
  if (lang === 'BN') return ['আবেদন জমা', 'Support Team', 'VIP Pro সক্রিয়'];
  if (lang === 'HI') return ['आवेदन जमा', 'Support Team', 'VIP Pro सक्रिय'];
  if (lang === 'MY') return ['တင်သွင်းပြီး', 'Support Team', 'VIP Pro ဖွင့်'];
  if (lang === 'AR') return ['تم التقديم', 'Support Team', 'تفعيل VIP Pro'];
  if (lang === 'MS') return ['Dihantar', 'Support Team', 'VIP Pro Aktif'];
  return ['Submitted', 'Support Team', 'VIP Pro Active'];
}

function getStatusLocaleCopy(lang: CountryConfig['langLabel']) {
  if (lang === 'BN') {
    return {
      approvedTitle: 'সাবস্ক্রিপশন অনুমোদিত হয়েছে',
      approvedBadge: 'APPROVED',
      approvedHint:
        'Support Team আপনার পেমেন্ট যাচাই করে অনুমোদন দিয়েছে। আপনার অ্যাকাউন্ট এখন স্বয়ংক্রিয়ভাবে VIP Pro সক্রিয় রয়েছে।',
      rejectedTitle: 'আবেদন বাতিল হয়েছে',
      rejectedBadge: 'REJECTED',
      rejectedMessage:
        'আপনার পেমেন্ট তথ্য এবং আবেদন যাচাই করে দেখা হয়েছে। দুঃখিত, আপনার দেওয়া পেমেন্ট তথ্য সঠিক নয়। দয়া করে সঠিক পেমেন্ট তথ্য দিয়ে আবার নতুন করে আবেদন করুন।',
      reapplyBtn: 'নতুন করে আবেদন করুন',
    };
  }
  if (lang === 'HI') {
    return {
      approvedTitle: 'सब्सक्रिप्शन स्वीकृत हो गया है',
      approvedBadge: 'APPROVED',
      approvedHint:
        'Support Team ने आपका पेमेंट सत्यापित कर स्वीकृत कर दिया है। आपका अकाउंट अब अपने-आप VIP Pro सक्रिय है।',
      rejectedTitle: 'आवेदन अस्वीकृत हुआ',
      rejectedBadge: 'REJECTED',
      rejectedMessage:
        'आपके पेमेंट और आवेदन की जांच की गई है। खेद है, दी गई पेमेंट जानकारी सही नहीं है। कृपया सही पेमेंट जानकारी के साथ फिर से नया आवेदन करें।',
      reapplyBtn: 'फिर से आवेदन करें',
    };
  }
  if (lang === 'MY') {
    return {
      approvedTitle: 'စာရင်းသွင်းမှု အတည်ပြုပြီးပါပြီ',
      approvedBadge: 'APPROVED',
      approvedHint:
        'Support Team မှ သင့်ငွေပေးချေမှုကို စစ်ဆေးအတည်ပြုပြီးပါပြီ။ သင့်အကောင့်သည် VIP Pro အလိုအလျောက် ဖွင့်ထားပြီးဖြစ်သည်။',
      rejectedTitle: 'လျှောက်လွှာ ပယ်ချခံရပါသည်',
      rejectedBadge: 'REJECTED',
      rejectedMessage:
        'သင့်ငွေပေးချေမှုနှင့် လျှောက်လွှာကို စစ်ဆေးပြီးပါပြီ။ ဝမ်းနည်းပါသည်—ပေးထားသော ငွေပေးချေမှုအချက်အလက် မမှန်ကန်ပါ။ ကျေးဇူးပြု၍ မှန်ကန်သောအချက်အလက်ဖြင့် အသစ်ပြန်လည်လျှောက်ထားပါ။',
      reapplyBtn: 'အသစ်ပြန်လျှောက်မည်',
    };
  }
  if (lang === 'AR') {
    return {
      approvedTitle: 'تمت الموافقة على الاشتراك',
      approvedBadge: 'APPROVED',
      approvedHint:
        'تحقق فريق Support Team من دفعتك ووافق عليها. حسابك مفعل الآن كـ VIP Pro تلقائيًا.',
      rejectedTitle: 'تم رفض الطلب',
      rejectedBadge: 'REJECTED',
      rejectedMessage:
        'تمت مراجعة طلبك وبيانات الدفع الخاصة بك. عذرًا، بيانات الدفع المقدمة غير صحيحة. يرجى التقديم مرة أخرى ببيانات دفع صحيحة.',
      reapplyBtn: 'التقديم مرة أخرى',
    };
  }
  if (lang === 'MS') {
    return {
      approvedTitle: 'Langganan Telah Diluluskan',
      approvedBadge: 'APPROVED',
      approvedHint:
        'Support Team telah mengesahkan dan meluluskan bayaran anda. Akaun anda kini aktif sebagai VIP Pro secara automatik.',
      rejectedTitle: 'Permohonan Ditolak',
      rejectedBadge: 'REJECTED',
      rejectedMessage:
        'Maklumat bayaran dan permohonan anda telah disemak. Maaf, maklumat bayaran yang diberikan tidak tepat. Sila buat permohonan baharu dengan maklumat bayaran yang betul.',
      reapplyBtn: 'Mohon Semula',
    };
  }
  return {
    approvedTitle: 'Subscription Approved',
    approvedBadge: 'APPROVED',
    approvedHint:
      'Support Team has verified and approved your payment. Your account is now automatically active with VIP Pro.',
    rejectedTitle: 'Application Rejected',
    rejectedBadge: 'REJECTED',
    rejectedMessage:
      'Your payment details and application have been reviewed. Sorry, the payment information provided is not valid. Please submit a new application with accurate payment details.',
    reapplyBtn: 'Apply Again',
  };
}

export function ProfileView({
  user,
  campaigns,
  payments,
  selectedCountry,
  t,
  onOpenAuth,
  onOpenSubscription,
  onOpenCountryModal,
  onOpenProfileSettings,
  onUploadAvatar,
  onLogout,
}: ProfileViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const hasAnyRejected = payments.some((p) => p.status === 'rejected');

  useEffect(() => {
    setNowMs(Date.now());
    if (!hasAnyRejected) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 10000);
    return () => window.clearInterval(timer);
  }, [hasAnyRejected, payments]);

  const [step1Label, step2Label, step3Label] = getPendingStepLabels(selectedCountry.langLabel);
  const statusCopy = getStatusLocaleCopy(selectedCountry.langLabel);

  const isVip = user?.vipStatus === 'active';
  const visiblePayments = payments.filter(
    (p) => !p.gateway.toLowerCase().endsWith('_dual') && !isExpiredRejectedPayment(p, nowMs),
  );
  const pendingPaymentsList = visiblePayments.filter((p) => p.status === 'pending');
  const approvedPaymentsList = visiblePayments.filter((p) => p.status === 'approved');
  const activeRejectedPayments = isVip ? [] : visiblePayments.filter((p) => p.status === 'rejected');
  const hasPendingApp = Boolean(
    user && (user.vipStatus === 'pending' || pendingPaymentsList.length > 0),
  );
  const showApprovedCard = Boolean(isVip || approvedPaymentsList.length > 0);
  const hasAnyStatusCard =
    hasPendingApp || showApprovedCard || activeRejectedPayments.length > 0;

  function compressAvatarFile(file: File): Promise<string | null> {
    return new Promise((resolve) => {
      const objectUrl = typeof URL !== 'undefined' ? URL.createObjectURL(file) : '';
      if (!objectUrl) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 320;
          const w = img.naturalWidth || img.width || maxDim;
          const h = img.naturalHeight || img.height || maxDim;
          const scale = Math.min(1, maxDim / Math.max(w, h));
          const targetW = Math.max(1, Math.round(w * scale));
          const targetH = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
          URL.revokeObjectURL(objectUrl);
          resolve(dataUrl.startsWith('data:image/') ? dataUrl : null);
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      img.src = objectUrl;
    });
  }

  async function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) return;
    if (file.size > 20_000_000) return;

    const compressed = await compressAvatarFile(file);
    if (compressed) {
      onUploadAvatar(compressed);
      return;
    }

    if (file.size <= 3_500_000) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onUploadAvatar(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">{t.profileTitle}</h1>
            {isVip && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#0F172A] to-[#3B2305] border border-amber-400/50 text-amber-300 text-[9px] font-extrabold shadow-xs">
                <Crown className="w-2.5 h-2.5 text-amber-400" />
                <span>{t.vipMemberBadge}</span>
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
            Account details, security status, and membership validity
          </p>
        </div>

        {user && (
          <button
            type="button"
            onClick={onOpenProfileSettings}
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.settingsBtn}</span>
          </button>
        )}
      </div>

      {!user ? (
        <div className="rounded-3xl bg-white border border-slate-200/80 p-7 sm:p-9 shadow-sm text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center mb-3.5">
            <User className="w-7 h-7" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">Guest User</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
            Please login or register to manage your account and subscription.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-5 h-10 px-6 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs shadow-sm transition-colors cursor-pointer"
          >
            {t.loginRegisterBtn}
          </button>

          <button
            type="button"
            onClick={onOpenCountryModal}
            className="mt-4 h-9 px-3.5 rounded-xl border border-amber-300 bg-amber-50/60 hover:bg-amber-50 text-slate-800 inline-flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-amber-600" />
            <span>{selectedCountry.flag}</span>
            <span>{selectedCountry.nativeName}</span>
            <span className="text-amber-700">• {t.changeCountryBtn}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Main Profile Card (Crisp White Branded Executive Ribbon when VIP Pro active) */}
          <div
            className={`rounded-3xl overflow-hidden shadow-sm ${
              isVip
                ? 'bg-white border-2 border-amber-300 shadow-[0_10px_28px_rgba(245,158,11,0.1)]'
                : 'bg-white border border-slate-200/80'
            }`}
          >
            {isVip && (
              <div className="bg-gradient-to-r from-amber-50 via-white to-amber-50 px-4 py-2.5 flex items-center justify-between gap-2 border-b border-amber-200/80">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-900">
                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                  <span>ViralBoost Pro™ Executive</span>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>{t.vipPriorityTag}</span>
                </span>
              </div>
            )}

            <div className="p-4 sm:p-5 space-y-4">
              {/* User Header with Avatar + Camera button + Status + Settings Edit */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div
                      className={`w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center shadow-xs ${
                        isVip
                          ? 'border-2 border-amber-400 bg-gradient-to-br from-amber-100 to-amber-50 ring-2 ring-amber-400/30'
                          : 'border-2 border-amber-400 bg-amber-50'
                      }`}
                    >
                      {user.avatarDataUrl ? (
                        <img
                          src={user.avatarDataUrl}
                          alt={user.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xl font-extrabold text-amber-700">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Change Profile Picture"
                      className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-slate-200 shadow flex items-center justify-center text-slate-700 hover:text-amber-600 cursor-pointer"
                    >
                      <Camera className="w-3 h-3" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarSelect}
                      className="hidden"
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-base font-extrabold text-slate-900 truncate">{user.name}</h2>
                      {isVip && <BadgeCheck className="w-4 h-4 text-amber-500 shrink-0" />}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5 tabular-nums">
                      <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{user.phone}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                      isVip
                        ? 'bg-gradient-to-r from-emerald-50 to-amber-50 text-emerald-800 border-emerald-300'
                        : user.vipStatus === 'pending'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {isVip
                      ? t.vipMemberBadge
                      : user.vipStatus === 'pending'
                      ? 'Pending Review'
                      : 'No Subscription'}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenProfileSettings}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:text-amber-700 underline underline-offset-2 cursor-pointer"
                  >
                    <Settings className="w-3 h-3" />
                    <span>{t.settingsEditLink}</span>
                  </button>
                </div>
              </div>

              {/* 2x2 Grid Info Boxes */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    {t.accountIdLabel}
                  </div>
                  <div className="text-xs font-extrabold font-mono-tabular text-slate-800 mt-1 truncate">
                    {user.id}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    {t.createdAtLabel}
                  </div>
                  <div className="text-xs font-extrabold text-slate-800 mt-1 tabular-nums">
                    {formatDateLocal(user.createdAt, selectedCountry.langLabel)}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    {t.totalCampaignsLabel}
                  </div>
                  <div className="text-xs font-extrabold text-amber-600 mt-1 tabular-nums">
                    {campaigns.length} Campaigns
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50/90 border border-slate-100 p-3">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    REGION &amp; LANGUAGE
                  </div>
                  <div className="text-xs font-extrabold text-slate-800 mt-1 flex items-center gap-1 truncate">
                    <span>{selectedCountry.flag}</span>
                    <span className="truncate">
                      {selectedCountry.englishName} ({selectedCountry.langLabel})
                    </span>
                  </div>
                </div>
              </div>

              {/* VIP Plan Callout Box */}
              <div
                className={`rounded-2xl p-3.5 space-y-2.5 ${
                  isVip
                    ? 'bg-white border border-amber-300 shadow-[0_4px_14px_rgba(245,158,11,0.08)]'
                    : 'bg-amber-50/75 border border-amber-200/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    {isVip ? (
                      <Crown className="w-4 h-4 text-amber-500" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    <span>
                      VIP Plan:{' '}
                      {isVip
                        ? user.vipPlan === '2y'
                          ? 'Ultra VIP (2 Years)'
                          : user.vipPlan === '3m'
                          ? 'VIP Pro (3 Months)'
                          : 'VIP Pro (1 Year)'
                        : user.vipStatus === 'pending'
                        ? 'Pending'
                        : 'None'}
                    </span>
                  </div>
                  {!isVip && (
                    <button
                      type="button"
                      onClick={onOpenSubscription}
                      className="text-xs font-extrabold text-amber-600 hover:text-amber-700 underline underline-offset-2 cursor-pointer"
                    >
                      Get VIP
                    </button>
                  )}
                </div>

                {isVip && user.vipExpiresAt ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-amber-800">
                        <CalendarClock className="w-3 h-3 text-amber-600 shrink-0" />
                        <span className="truncate">{t.vipExpiryLabel}</span>
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 mt-0.5 tabular-nums">
                        {formatDateLocal(user.vipExpiresAt, selectedCountry.langLabel)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3 py-2">
                      <div className="text-[10px] font-bold text-emerald-800 truncate">
                        {t.vipRemainingDaysLabel}
                      </div>
                      <div className="text-xs font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                        {formatRemainingDays(
                          user.vipExpiresAt,
                          selectedCountry.langLabel,
                          t.daysLeftSuffix,
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] leading-relaxed text-slate-600">
                    {user.vipStatus === 'pending'
                      ? t.pendingCompactHint
                      : 'No active validity. Subscribe to launch unlimited boost campaigns.'}
                  </p>
                )}

                {isVip && (
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{t.vipSyncNote}</span>
                  </div>
                )}
              </div>

              {/* Bottom Row inside Profile Card: Change Country + Logout */}
              <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onOpenCountryModal}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-amber-600 transition-colors cursor-pointer"
                >
                  <Globe className="w-4 h-4 text-amber-600" />
                  <span>{t.changeCountryBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={onLogout}
                  className="h-9 px-3.5 rounded-xl bg-rose-50/70 hover:bg-rose-100 border border-rose-200 text-rose-600 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.logoutBtn}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Second Card: Pro Subscription Applications + Pending Activation Code Box */}
          <div className="rounded-3xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                    {t.proAppsTitle}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{t.proAppsSub}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenSubscription}
                className="text-[11px] font-extrabold text-amber-600 hover:text-amber-700 underline underline-offset-2 text-right shrink-0 cursor-pointer"
              >
                + Apply for
                <br />
                PRO
              </button>
            </div>

            {!hasAnyStatusCard ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500 leading-relaxed">
                {t.noProAppsText}
              </div>
            ) : (
              <div className="space-y-3">
                {/* 1. YELLOW Pending Status Card (Support Team Verification) */}
                {hasPendingApp && !isVip && (
                  <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#FEF9C3] via-[#FEF08A] to-[#FACC15] border-2 border-amber-400 shadow-[0_10px_26px_rgba(245,158,11,0.2)] text-slate-950">
                    <div className="h-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500" />

                    <div className="p-4 space-y-3.5">
                      {/* Header */}
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center shrink-0 shadow-sm">
                            <Crown className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold tracking-wide text-amber-950/75 leading-none">
                              ViralBoost Pro™
                            </div>
                            <h4 className="text-xs sm:text-sm font-extrabold text-slate-950 mt-1 truncate">
                              {t.pendingCardTitle}
                            </h4>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 text-[10px] font-extrabold whitespace-nowrap shrink-0">
                          <Clock className="w-3 h-3" />
                          <span>{t.pendingFilter}</span>
                        </span>
                      </div>

                      {/* 3-Step Support Team Verification Rail */}
                      <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                        <div className="rounded-xl bg-white/90 border border-amber-950/10 px-1.5 py-2 text-center">
                          <div className="w-6 h-6 rounded-full bg-emerald-500 text-white mx-auto flex items-center justify-center shadow-2xs">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                          <div className="text-[9.5px] sm:text-[10px] font-extrabold text-emerald-800 mt-1.5 leading-tight whitespace-nowrap">
                            {step1Label}
                          </div>
                        </div>

                        <div className="rounded-xl bg-slate-950 border border-slate-950 px-1.5 py-2 text-center shadow-sm">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 mx-auto flex items-center justify-center shadow-2xs">
                            <Headset className="w-3.5 h-3.5 stroke-[2.4]" />
                          </div>
                          <div className="text-[9.5px] sm:text-[10px] font-extrabold text-amber-300 mt-1.5 leading-tight whitespace-nowrap">
                            {step2Label}
                          </div>
                        </div>

                        <div className="rounded-xl bg-white/60 border border-amber-950/10 px-1.5 py-2 text-center">
                          <div className="w-6 h-6 rounded-full bg-amber-200/80 text-amber-900 mx-auto flex items-center justify-center">
                            <Crown className="w-3.5 h-3.5" />
                          </div>
                          <div className="text-[9.5px] sm:text-[10px] font-bold text-slate-700 mt-1.5 leading-tight whitespace-nowrap">
                            {step3Label}
                          </div>
                        </div>
                      </div>

                      {/* Pending Payment Details */}
                      {pendingPaymentsList.length > 0 && (
                        <div className="space-y-1.5">
                          {pendingPaymentsList.map((p) => (
                            <div
                              key={p.id}
                              className="rounded-xl bg-white/90 border border-amber-950/10 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-slate-950 leading-snug truncate">
                                  {formatGatewayLabel(p.gateway, selectedCountry.langLabel)} ·{' '}
                                  <span className="text-amber-700 tabular-nums">{p.amountDisplay}</span>
                                </div>
                                <div className="text-[11px] text-slate-600 font-mono-tabular truncate mt-0.5">
                                  {p.planId === '2y' ? '2 Years' : p.planId === '3m' ? '3 Months' : '1 Year'}{' '}
                                  · {p.senderPhone}
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700 whitespace-nowrap shrink-0">
                                <Clock className="w-3 h-3" />
                                <span>{t.pendingFilter}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Support Team Verification Note */}
                      <div className="rounded-xl bg-white/85 border border-amber-950/10 px-3.5 py-2.5 flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <p className="text-[11px] sm:text-xs font-semibold text-slate-900 leading-relaxed">
                          {t.pendingCompactHint}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. GREEN Approved Status Card */}
                {showApprovedCard && (
                  <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#ECFDF5] via-[#D1FAE5] to-[#A7F3D0] border-2 border-emerald-400 shadow-[0_10px_26px_rgba(16,185,129,0.18)] text-slate-950">
                    <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500" />

                    <div className="p-4 space-y-3.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <BadgeCheck className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold tracking-wide text-emerald-900/75 leading-none">
                              ViralBoost Pro™
                            </div>
                            <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950 mt-1 truncate">
                              {statusCopy.approvedTitle}
                            </h4>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[10px] font-extrabold whitespace-nowrap shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                          <span>{statusCopy.approvedBadge}</span>
                        </span>
                      </div>

                      {approvedPaymentsList.length > 0 && (
                        <div className="space-y-1.5">
                          {approvedPaymentsList.map((p) => (
                            <div
                              key={p.id}
                              className="rounded-xl bg-white/90 border border-emerald-300/80 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-slate-950 leading-snug truncate">
                                  {formatGatewayLabel(p.gateway, selectedCountry.langLabel)} ·{' '}
                                  <span className="text-emerald-700 tabular-nums">{p.amountDisplay}</span>
                                </div>
                                <div className="text-[11px] text-slate-600 font-mono-tabular truncate mt-0.5">
                                  {p.planId === '2y' ? '2 Years' : p.planId === '3m' ? '3 Months' : '1 Year'}{' '}
                                  · {p.trxId ? `TrxID: ${p.trxId} · ${p.senderPhone}` : p.senderPhone}
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 whitespace-nowrap shrink-0">
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>{statusCopy.approvedBadge}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="rounded-xl bg-white/85 border border-emerald-300/80 px-3.5 py-2.5 flex items-start gap-2.5">
                        <Crown className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <p className="text-[11px] sm:text-xs font-semibold text-emerald-950 leading-relaxed">
                          {statusCopy.approvedHint}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. RED Rejected Status Cards (Silently auto-removed after 1 hour; no countdown displayed) */}
                {activeRejectedPayments.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#FFF1F2] via-[#FFE4E6] to-[#FECDD3] border-2 border-rose-400 shadow-[0_10px_26px_rgba(244,63,94,0.18)] text-slate-950"
                  >
                    <div className="h-1.5 bg-gradient-to-r from-rose-500 via-red-500 to-rose-600" />

                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <AlertCircle className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-extrabold tracking-wide text-rose-900/75 leading-none">
                              ViralBoost Pro™
                            </div>
                            <h4 className="text-xs sm:text-sm font-extrabold text-rose-950 mt-1 truncate">
                              {statusCopy.rejectedTitle}
                            </h4>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-extrabold whitespace-nowrap shrink-0">
                          <XCircle className="w-3 h-3" />
                          <span>{statusCopy.rejectedBadge}</span>
                        </span>
                      </div>

                      <div className="rounded-xl bg-white/90 border border-rose-200 px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-950 leading-snug truncate">
                            {formatGatewayLabel(p.gateway, selectedCountry.langLabel)} ·{' '}
                            <span className="text-rose-700 tabular-nums">{p.amountDisplay}</span>
                          </div>
                          <div className="text-[11px] text-slate-600 font-mono-tabular truncate mt-0.5">
                            {p.planId === '2y' ? '2 Years' : p.planId === '3m' ? '3 Months' : '1 Year'}{' '}
                            · {p.trxId ? `TrxID: ${p.trxId} · ${p.senderPhone}` : p.senderPhone}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl bg-white/95 border border-rose-300 px-3.5 py-3 flex items-start gap-2.5">
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] sm:text-xs font-bold text-rose-950 leading-relaxed">
                          {statusCopy.rejectedMessage}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={onOpenSubscription}
                        className="w-full min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                      >
                        <span>{statusCopy.reapplyBtn}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Brand Footer */}
      <div className="text-center pt-1 pb-3 space-y-0.5">
        <div className="text-[11px] font-bold text-slate-600">
          ViralBoost Pro • Professional Social Growth Engine
        </div>
        <div className="text-[10px] font-mono-tabular text-slate-400">
          Mobile Architecture v3.5 • Secured Platform
        </div>
      </div>
    </div>
  );
}
