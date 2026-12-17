import React, { useState } from 'react';
import { Clock, ExternalLink, Play, Plus, Rocket } from 'lucide-react';
import { PACKAGES, UIStrings } from '../data/catalog';
import { CampaignItem, UserProfile } from '../types';
import { FacebookLogo, TikTokLogo } from './BrandIcons';

interface CampaignsViewProps {
  user: UserProfile | null;
  campaigns: CampaignItem[];
  t: UIStrings;
  isBangla: boolean;
  onOpenNewCampaign: () => void;
  onBoostAgain?: (campaign: CampaignItem) => void;
  onOpenSubscription: () => void;
}

function getFallbackTitle(camp: CampaignItem, isBangla: boolean): string {
  if (camp.videoTitle && camp.videoTitle.trim()) return camp.videoTitle.trim();
  if (camp.authorHandle && camp.authorHandle.trim()) {
    const clean = camp.authorHandle.replace(/^@+/, '').trim();
    return isBangla ? `@${clean}-এর ভিডিও` : `@${clean}'s video`;
  }
  try {
    const parsed = new URL(camp.link);
    const match = parsed.pathname.match(/\/@([a-zA-Z0-9._]+)/);
    if (match?.[1]) {
      return isBangla ? `@${match[1]}-এর ভিডিও` : `@${match[1]}'s video`;
    }
  } catch {
    // Ignore malformed link
  }
  return camp.packageName;
}

export function CampaignsView({
  user,
  campaigns,
  t,
  isBangla,
  onOpenNewCampaign,
  onBoostAgain,
  onOpenSubscription,
}: CampaignsViewProps) {
  const [filter, setFilter] = useState<'all' | 'running' | 'completed' | 'pending'>('all');
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const isVip = user?.vipStatus === 'active';
  const runningCount = campaigns.filter((c) => c.status === 'running').length;
  const completedCount = campaigns.filter((c) => c.status === 'completed').length;
  const pendingCount = campaigns.filter((c) => c.status === 'pending').length;

  const filtered = campaigns.filter((c) => (filter === 'all' ? true : c.status === filter));

  const tabs: { id: typeof filter; label: string; count: number }[] = [
    { id: 'all', label: t.allFilter, count: campaigns.length },
    { id: 'running', label: t.runningFilter, count: runningCount },
    { id: 'completed', label: t.doneFilter, count: completedCount },
    { id: 'pending', label: t.pendingFilter, count: pendingCount },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">{t.campaignsTitle}</h1>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
            Real-time delivery monitor and algorithmic tracking
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewCampaign}
          className="h-9 px-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs flex items-center gap-1 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>New Boost</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = filter === tab.id;
          const isActiveTab = tab.id === 'running';
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-8 px-3 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? isActiveTab
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-[#F59E0B] text-slate-950 shadow-sm'
                  : isActiveTab
                  ? 'bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums ${
                  active
                    ? isActiveTab
                      ? 'bg-white/25 text-white'
                      : 'bg-white/40 text-slate-950'
                    : isActiveTab
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border-2 border-dashed border-slate-200 p-7 sm:p-10 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center mb-3">
            <Rocket className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900">No campaigns found</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            {isVip ? 'Launch your first viral boost campaign below.' : 'Subscribe to start promoting your content.'}
          </p>
          <button
            type="button"
            onClick={isVip ? onOpenNewCampaign : onOpenSubscription}
            className="mt-4 h-9 px-5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs shadow-sm transition-colors cursor-pointer"
          >
            {isVip ? 'New Boost' : t.buySubBtn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((camp) => {
            const rawPct = Math.round(
              (camp.deliveredViews / Math.max(1, camp.targetViews)) * 100,
            );
            const pct =
              camp.status === 'completed'
                ? 100
                : camp.status === 'running'
                ? Math.min(99, Math.max(1, rawPct))
                : 0;
            const speedText =
              camp.speedLabel ||
              PACKAGES.find((p) => p.id === camp.packageId)?.speed ||
              '';

            const locale = isBangla ? 'bn-BD' : 'en-US';
            const titleLabel = getFallbackTitle(camp, isBangla);
            const hasThumb = Boolean(camp.thumbnailUrl && !brokenThumbs[camp.id]);
            const statusText =
              camp.status === 'completed'
                ? isBangla
                  ? 'সম্পন্ন হয়েছে'
                  : 'Completed'
                : camp.status === 'running'
                ? isBangla
                  ? 'সক্রিয়'
                  : 'Active'
                : isBangla
                ? 'পেন্ডিং'
                : 'Pending';

            return (
              <div
                key={camp.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-sm space-y-2.5"
              >
                {/* Top Header Row: Status left + Package & Time right */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                      camp.status === 'completed'
                        ? 'text-emerald-700'
                        : camp.status === 'running'
                        ? 'text-emerald-600'
                        : 'text-slate-600'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        camp.status === 'completed'
                          ? 'bg-emerald-500'
                          : camp.status === 'running'
                          ? 'bg-emerald-500 animate-pulse'
                          : 'bg-slate-400'
                      }`}
                    />
                    <span>{statusText}</span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 truncate text-right">
                    {camp.packageName}
                    {speedText ? ` • ${speedText}` : ''}
                  </span>
                </div>

                {/* Middle Row: Real Video Background Preview + Key-Value Metrics */}
                <div className="flex items-stretch gap-3">
                  <a
                    href={camp.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative w-[76px] h-[94px] rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-200/80 group"
                  >
                    {hasThumb ? (
                      <img
                        src={camp.thumbnailUrl}
                        alt={titleLabel}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenThumbs((prev) => ({ ...prev, [camp.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div
                        className={`w-full h-full flex flex-col items-center justify-center ${
                          camp.platform === 'tiktok'
                            ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white'
                            : 'bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 text-white'
                        }`}
                      >
                        {camp.platform === 'tiktok' ? (
                          <TikTokLogo className="w-6 h-6 opacity-90" />
                        ) : (
                          <FacebookLogo className="w-6 h-6 opacity-90" />
                        )}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
                    <div
                      className={`absolute top-1.5 left-1.5 w-5 h-5 rounded-md flex items-center justify-center shadow-sm ${
                        camp.platform === 'tiktok'
                          ? 'bg-black/70 text-white'
                          : 'bg-blue-600/90 text-white'
                      }`}
                    >
                      {camp.platform === 'tiktok' ? (
                        <TikTokLogo className="w-3 h-3" />
                      ) : (
                        <FacebookLogo className="w-3 h-3" />
                      )}
                    </div>
                    <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[9px] font-bold text-white/95">
                      <Play className="w-2.5 h-2.5 fill-white" />
                      <span className="tabular-nums">
                        {camp.deliveredViews.toLocaleString(locale)}
                      </span>
                    </div>
                  </a>

                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Views</span>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          {camp.deliveredViews.toLocaleString(locale)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Likes</span>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          {camp.deliveredLikes.toLocaleString(locale)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Comments</span>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          {camp.deliveredComments.toLocaleString(locale)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Followers</span>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          {(camp.deliveredFollowers ?? 0).toLocaleString(locale)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold mb-1 tabular-nums">
                        {camp.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-bold truncate">
                            <Clock className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                            <span className="truncate">
                              {isBangla ? 'পর্যালোচনার অধীনে প্রচার' : 'Promotion under review'}
                            </span>
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="font-extrabold text-slate-800 shrink-0">
                          {pct.toLocaleString(locale)}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            camp.status === 'completed' || camp.status === 'running'
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Video Title + Action Button */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2.5">
                  <a
                    href={camp.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={titleLabel}
                    className="min-w-0 flex-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-amber-700 transition-colors"
                  >
                    <span className="truncate">{titleLabel}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                  </a>

                  {onBoostAgain && (
                    <button
                      type="button"
                      onClick={() => onBoostAgain(camp)}
                      className="h-7 px-2.5 rounded-lg bg-[#FE2C55] hover:bg-[#e11d48] text-white font-bold text-[11px] whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer"
                    >
                      {isBangla ? 'আবার প্রচার করুন' : 'Boost Again'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
