import React from 'react';
import { HelpCircle, Home, Layers, Rocket, User } from 'lucide-react';
import { UIStrings } from '../data/catalog';
import { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  t: UIStrings;
  supportUnreadCount?: number;
}

export function BottomNav({
  activeTab,
  onSelectTab,
  t,
  supportUnreadCount = 0,
}: BottomNavProps) {
  const tabs: {
    id: TabId;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: t.navHome, Icon: Home },
    { id: 'packages', label: t.navPackages, Icon: Layers },
    { id: 'campaigns', label: t.navCampaigns, Icon: Rocket },
    { id: 'support', label: t.navSupport, Icon: HelpCircle },
    { id: 'profile', label: t.navProfile, Icon: User },
  ];

  return (
    <nav
      aria-label="Primary Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-2 pb-1.5 pt-1 pointer-events-none"
    >
      <div className="max-w-lg mx-auto bg-white/95 backdrop-blur-md border border-amber-200/90 rounded-2xl shadow-[0_-4px_18px_rgba(15,23,42,0.06)] grid grid-cols-5 items-center pointer-events-auto">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          const showSupportBadge = id === 'support' && supportUnreadCount > 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className="relative flex flex-col items-center justify-center min-h-[50px] py-1.5 px-1 cursor-pointer transition-colors"
            >
              {isActive && (
                <span className="absolute top-0 w-8 h-[3px] rounded-b-full bg-amber-500" />
              )}
              <div className="relative">
                <Icon
                  className={`w-[18px] h-[18px] transition-colors ${
                    isActive ? 'text-amber-600 stroke-[2.3]' : 'text-slate-400'
                  }`}
                />
                {showSupportBadge && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[15px] px-1 rounded-md bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums leading-none shadow-xs">
                    {supportUnreadCount > 9 ? '9+' : supportUnreadCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] mt-0.5 tracking-tight whitespace-nowrap truncate max-w-full ${
                  isActive ? 'text-amber-600 font-bold' : 'text-slate-500 font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
