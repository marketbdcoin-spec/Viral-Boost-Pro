import React from 'react';
import {
  ArrowRight,
  Bell,
  CreditCard,
  Crown,
  Flame,
  HelpCircle,
  Rocket,
  Sparkles,
  TrendingUp,
  User,
} from 'lucide-react';
import { UIStrings } from '../data/catalog';
import { CampaignItem, TabId, UserProfile } from '../types';
import { FacebookLogo, TikTokLogo } from './BrandIcons';

interface HomeViewProps {
  user: UserProfile | null;
  campaigns: CampaignItem[];
  t: UIStrings;
  onNavigate: (tab: TabId) => void;
  onOpenSubscription: () => void;
  onStartOrder: (platform: 'tiktok' | 'facebook') => void;
  onOpenNotifications: () => void;
}

export function HomeView({
  user,
  campaigns,
  t,
  onNavigate,
  onOpenSubscription,
  onStartOrder,
  onOpenNotifications,
}: HomeViewProps) {
  const runningCount = campaigns.filter((c) => c.status === 'running').length;
  const completedCount = campaigns.filter((c) => c.status === 'completed').length;
  const isVip = user?.vipStatus === 'active';

  const shortcuts: {
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
    onClick: () => void;
  }[] = [
    {
      label: t.myCampaignShortcut,
      Icon: Rocket,
      iconColor: 'text-amber-500',
      onClick: () => onNavigate('campaigns'),
    },
    {
      label: 'Subscription',
      Icon: Sparkles,
      iconColor: 'text-amber-500',
      onClick: onOpenSubscription,
    },
    {
      label: 'Payment',
      Icon: CreditCard,
      iconColor: 'text-emerald-600',
      onClick: onOpenSubscription,
    },
    {
      label: 'Notification',
      Icon: Bell,
      iconColor: 'text-indigo-500',
      onClick: onOpenNotifications,
    },
    {
      label: 'Support',
      Icon: HelpCircle,
      iconColor: 'text-rose-500',
      onClick: () => onNavigate('support'),
    },
    {
      label: 'My Account',
      Icon: User,
      iconColor: 'text-slate-700',
      onClick: () => onNavigate('profile'),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Sleek Hero Card (Upgrades to Crisp White-Gold Executive when VIP Pro is Active) */}
      <section
        className={`rounded-2xl transition-all overflow-hidden ${
          isVip
            ? 'bg-white border-2 border-amber-300 text-slate-900 shadow-[0_10px_28px_rgba(245,158,11,0.12)]'
            : 'bg-gradient-to-br from-[#FCD34D] via-[#F59E0B] to-[#EAB308] shadow-[0_8px_22px_rgba(245,158,11,0.2)] text-slate-950'
        }`}
      >
        {isVip && <div className="h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400" />}
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide ${
                  isVip
                    ? 'bg-amber-50 border border-amber-300 text-amber-800'
                    : 'bg-slate-950 text-amber-300'
                }`}
              >
                {isVip ? (
                  <Crown className="w-3 h-3 text-amber-600" />
                ) : (
                  <Flame className="w-3 h-3 fill-amber-400 text-amber-400" />
                )}
                <span>{isVip ? t.vipMemberBadge : 'GROWTH PRO'}</span>
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
                ViralBoost Pro
              </h1>
              <p
                className={`text-xs font-semibold ${
                  isVip ? 'text-amber-700' : 'text-slate-900/80'
                }`}
              >
                {isVip ? t.vipPriorityTag : t.heroSubtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenSubscription}
              className={`h-9 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isVip
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 font-extrabold'
                  : 'bg-[#0F172A] hover:bg-slate-800 text-amber-300'
              }`}
            >
              {isVip ? (
                <Crown className="w-3.5 h-3.5 text-slate-950" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{isVip ? t.vipActiveBtn : t.buySubBtn}</span>
            </button>
          </div>

          <div className={`my-3 h-px ${isVip ? 'bg-slate-100' : 'bg-slate-950/10'}`} />

          <div className="grid grid-cols-3 gap-2">
            <div
              className={`rounded-xl py-2 px-2 text-center ${
                isVip
                  ? 'bg-amber-50/60 border border-amber-200/80'
                  : 'bg-white/30 backdrop-blur-sm border border-white/30'
              }`}
            >
              <div
                className={`text-[9px] font-bold tracking-wider ${
                  isVip ? 'text-slate-500' : 'text-slate-900/70'
                }`}
              >
                ACTIVE
              </div>
              <div className="text-xs sm:text-sm font-extrabold mt-0.5 tabular-nums text-slate-950">
                {runningCount} Running
              </div>
            </div>
            <div
              className={`rounded-xl py-2 px-2 text-center ${
                isVip
                  ? 'bg-amber-50/60 border border-amber-200/80'
                  : 'bg-white/30 backdrop-blur-sm border border-white/30'
              }`}
            >
              <div
                className={`text-[9px] font-bold tracking-wider ${
                  isVip ? 'text-slate-500' : 'text-slate-900/70'
                }`}
              >
                DELIVERED
              </div>
              <div className="text-xs sm:text-sm font-extrabold mt-0.5 tabular-nums text-slate-950">
                {completedCount} Done
              </div>
            </div>
            <div
              className={`rounded-xl py-2 px-2 text-center ${
                isVip
                  ? 'bg-amber-50/60 border border-amber-200/80'
                  : 'bg-white/30 backdrop-blur-sm border border-white/30'
              }`}
            >
              <div
                className={`text-[9px] font-bold tracking-wider ${
                  isVip ? 'text-slate-500' : 'text-slate-900/70'
                }`}
              >
                ALGORITHM
              </div>
              <div
                className={`text-xs sm:text-sm font-extrabold mt-0.5 tabular-nums ${
                  isVip ? 'text-amber-700' : 'text-slate-950'
                }`}
              >
                {isVip ? 'VIP Priority' : '99.9% Real'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Promotion Services */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" />
            <h2 className="text-sm font-extrabold text-slate-900 truncate">
              {t.servicesHeading}
            </h2>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 ${
              isVip
                ? 'bg-slate-900 border border-amber-400/50 text-amber-300'
                : 'bg-amber-50 border border-amber-200 text-amber-700'
            }`}
          >
            {isVip ? 'VIP Real Algorithm' : 'Real Algorithm'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
          {/* TikTok Card */}
          <button
            type="button"
            onClick={() => onStartOrder('tiktok')}
            className={`text-left rounded-2xl bg-white p-3.5 shadow-sm hover:shadow transition-all flex flex-col justify-between gap-3 cursor-pointer group ${
              isVip
                ? 'border-2 border-amber-400/55 hover:border-amber-500 shadow-[0_6px_18px_rgba(245,158,11,0.08)]'
                : 'border border-slate-200/80 hover:border-amber-300'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-1.5 mb-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-950 text-white flex items-center justify-center shrink-0">
                  <TikTokLogo className="w-4 h-4" />
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-extrabold whitespace-nowrap">
                  FYP VIRAL
                </span>
              </div>
              <h3 className="text-[13px] sm:text-sm font-extrabold text-slate-900">{t.tiktokTitle}</h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">{t.tiktokDesc}</p>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-amber-600 group-hover:text-amber-700">
              <span>{t.startOrder}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>

          {/* Facebook Card */}
          <button
            type="button"
            onClick={() => onStartOrder('facebook')}
            className={`text-left rounded-2xl bg-white p-3.5 shadow-sm hover:shadow transition-all flex flex-col justify-between gap-3 cursor-pointer group ${
              isVip
                ? 'border-2 border-amber-400/55 hover:border-amber-500 shadow-[0_6px_18px_rgba(245,158,11,0.08)]'
                : 'border border-slate-200/80 hover:border-blue-300'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-1.5 mb-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <FacebookLogo className="w-4 h-4" />
                </div>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[9px] font-extrabold whitespace-nowrap">
                  PAGE REACH
                </span>
              </div>
              <h3 className="text-[13px] sm:text-sm font-extrabold text-slate-900">{t.fbTitle}</h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">{t.fbDesc}</p>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-blue-600 group-hover:text-blue-700">
              <span>{t.startOrder}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        </div>
      </section>

      {/* Compact Platform Shortcuts */}
      <section className="rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-4 shadow-sm">
        <h2 className="text-[11px] font-extrabold tracking-wider text-slate-600 uppercase mb-2.5">
          PLATFORM SHORTCUTS
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {shortcuts.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-100 hover:border-amber-200 py-3 px-1.5 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
            >
              <item.Icon className={`w-4 h-4 ${item.iconColor}`} />
              <span className="text-[11px] font-bold text-slate-800 text-center leading-tight">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
