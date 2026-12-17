import React, { useState } from 'react';
import { Clock, Crown, Eye, Heart, Lock, MessageCircle, Rocket, UserPlus } from 'lucide-react';
import { PACKAGES, UIStrings } from '../data/catalog';
import { PackageItem, UserProfile } from '../types';
import { FacebookLogo, TikTokLogo } from './BrandIcons';

interface PackagesViewProps {
  user: UserProfile | null;
  t: UIStrings;
  isBangla: boolean;
  onOpenSubscription: () => void;
  onSelectPackage: (pkg: PackageItem) => void;
}

export function PackagesView({
  user,
  t,
  isBangla,
  onOpenSubscription,
  onSelectPackage,
}: PackagesViewProps) {
  const [filter, setFilter] = useState<'all' | 'tiktok' | 'facebook'>('all');
  const isVip = user?.vipStatus === 'active';

  const visiblePackages = PACKAGES.filter((p) => (filter === 'all' ? true : p.platform === filter));

  return (
    <div className="space-y-3.5">
      <div>
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
          Social Promotion Packages
        </h1>
        <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
          Tailored algorithmic growth packages for TikTok &amp; Facebook (4.2K to 65K reach)
        </p>
      </div>

      {/* Compact VIP Banner */}
      {isVip ? (
        <div className="rounded-2xl bg-white border-2 border-amber-300 p-3.5 flex items-center justify-between gap-3 shadow-[0_6px_18px_rgba(245,158,11,0.1)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900">{t.vipMemberBadge}</div>
              <div className="text-[11px] font-medium text-amber-700">{t.vipPriorityTag}</div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-extrabold">
            PRO UNLOCKED
          </span>
        </div>
      ) : (
        <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 truncate">
                VIP Subscription Required
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {user?.vipStatus === 'pending'
                  ? 'Payment verification pending...'
                  : 'Active membership required to start boosts'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSubscription}
            className="h-8 px-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-[11px] whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
          >
            {t.buySubBtn}
          </button>
        </div>
      )}

      {/* Segmented Filter */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            filter === 'all'
              ? 'bg-[#F59E0B] text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setFilter('tiktok')}
          className={`h-8 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
            filter === 'tiktok'
              ? 'bg-[#F59E0B] text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <TikTokLogo className="w-3.5 h-3.5" />
          <span>TikTok</span>
        </button>
        <button
          type="button"
          onClick={() => setFilter('facebook')}
          className={`h-8 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
            filter === 'facebook'
              ? 'bg-[#F59E0B] text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FacebookLogo className="w-3.5 h-3.5 text-blue-600" />
          <span>Facebook</span>
        </button>
      </div>

      {/* Compact Package Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visiblePackages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-sm hover:border-amber-200 transition-all flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      pkg.platform === 'tiktok'
                        ? 'bg-slate-950 text-white'
                        : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    {pkg.platform === 'tiktok' ? (
                      <TikTokLogo className="w-4 h-4" />
                    ) : (
                      <FacebookLogo className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 truncate">{pkg.name}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate tabular-nums">
                      {isBangla ? pkg.viewsBn : pkg.views.toLocaleString('en-US')} Views •{' '}
                      {isBangla ? pkg.likesBn : pkg.likes.toLocaleString('en-US')} Likes •{' '}
                      {isBangla ? pkg.commentsBn : pkg.comments.toLocaleString('en-US')} Comments •{' '}
                      {isBangla ? pkg.followersBn : pkg.followers.toLocaleString('en-US')} Followers
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wide whitespace-nowrap shrink-0 border ${
                    pkg.badgeTone === 'blue'
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-amber-50 border-amber-200 text-amber-700'
                  }`}
                >
                  {pkg.badge}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 mt-3">
                <div className="rounded-xl bg-slate-50 border border-slate-100 py-2 px-1 text-center">
                  <Eye className="w-3.5 h-3.5 text-amber-500 mx-auto mb-0.5" />
                  <div className="text-[11px] font-extrabold text-slate-900 tabular-nums">
                    {isBangla ? pkg.viewsBn : pkg.views.toLocaleString('en-US')}
                  </div>
                  <div className="text-[9px] text-slate-500">Views</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 py-2 px-1 text-center">
                  <Heart className="w-3.5 h-3.5 text-rose-500 mx-auto mb-0.5" />
                  <div className="text-[11px] font-extrabold text-slate-900 tabular-nums">
                    {isBangla ? pkg.likesBn : pkg.likes.toLocaleString('en-US')}
                  </div>
                  <div className="text-[9px] text-slate-500">Likes</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 py-2 px-1 text-center">
                  <MessageCircle className="w-3.5 h-3.5 text-amber-500 mx-auto mb-0.5" />
                  <div className="text-[11px] font-extrabold text-slate-900 tabular-nums">
                    {isBangla ? pkg.commentsBn : pkg.comments.toLocaleString('en-US')}
                  </div>
                  <div className="text-[9px] text-slate-500">Comments</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 py-2 px-1 text-center">
                  <UserPlus className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-0.5" />
                  <div className="text-[11px] font-extrabold text-slate-900 tabular-nums">
                    {isBangla ? pkg.followersBn : pkg.followers.toLocaleString('en-US')}
                  </div>
                  <div className="text-[9px] text-slate-500">Followers</div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>Speed: {pkg.speed}</span>
              </div>

              <button
                type="button"
                onClick={() => (isVip ? onSelectPackage(pkg) : onOpenSubscription())}
                className={`h-8 px-3 rounded-xl font-extrabold text-[11px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  isVip
                    ? 'bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 shadow-sm'
                    : 'bg-slate-100 hover:bg-amber-50 text-slate-700 border border-slate-200'
                }`}
              >
                {isVip ? (
                  <>
                    <Rocket className="w-3 h-3" />
                    <span>BOOST NOW</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-amber-600" />
                    <span>UNLOCK</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
