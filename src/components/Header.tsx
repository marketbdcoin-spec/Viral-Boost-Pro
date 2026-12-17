import React from 'react';
import { Bell, User as UserIcon } from 'lucide-react';
import { UIStrings } from '../data/catalog';
import { CountryConfig, TabId, UserProfile } from '../types';
import { BoostProEmblem } from './BrandIcons';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  selectedCountry: CountryConfig;
  t: UIStrings;
  user: UserProfile | null;
  unreadCount: number;
  supportUnreadCount?: number;
  onOpenNotifications: () => void;
  onOpenLogin: () => void;
  onLogoTap: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  selectedCountry,
  t,
  user,
  unreadCount,
  supportUnreadCount = 0,
  onOpenNotifications,
  onOpenLogin,
  onLogoTap,
}: HeaderProps) {
  const navItems: { id: TabId; label: string }[] = [
    { id: 'home', label: t.navHome },
    { id: 'packages', label: t.navPackages },
    { id: 'campaigns', label: t.navCampaigns },
    { id: 'support', label: t.navSupport },
    { id: 'profile', label: t.navProfile },
  ];

  const isVip = user?.vipStatus === 'active';

  return (
    <header
      className={`sticky top-0 z-30 w-full select-none transition-colors bg-white ${
        isVip
          ? 'border-b-2 border-amber-300/90 shadow-[0_2px_12px_rgba(245,158,11,0.08)]'
          : 'border-b border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="max-w-5xl mx-auto px-3.5 py-2 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-6 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-[15px] tracking-tight truncate text-slate-900">
                ViralBoost
              </span>
              <span
                className={`px-1.5 py-0.5 text-[9px] font-extrabold rounded leading-none shrink-0 ${
                  isVip
                    ? 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 text-slate-950 shadow-2xs'
                    : 'bg-amber-400 text-slate-950'
                }`}
              >
                {isVip ? 'VIP PRO' : 'PRO'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-semibold truncate mt-0.5 text-slate-500">
              <span>{selectedCountry.flag}</span>
              <span className="truncate">{selectedCountry.nativeName}</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-600">
            {navItems.map((item) => {
              const showSupportBadge = item.id === 'support' && supportUnreadCount > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                    activeTab === item.id
                      ? 'text-amber-600 font-bold border-b-2 border-amber-500'
                      : 'hover:text-slate-950'
                  }`}
                >
                  <span>{item.label}</span>
                  {showSupportBadge && (
                    <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[9px] font-extrabold tabular-nums leading-none">
                      {supportUnreadCount > 9 ? '9+' : supportUnreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative w-8 h-8 rounded-xl border bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center shadow-sm tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {!user && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="h-8 px-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-bold text-[11px] flex items-center gap-1 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.loginBtn}</span>
            </button>
          )}

          <div className={isVip ? 'rounded-xl ring-2 ring-amber-400/70' : ''}>
            <BoostProEmblem sizeClass="w-9 h-9" onClick={onLogoTap} title="ViralBoost Pro" />
          </div>
        </div>
      </div>
    </header>
  );
}
