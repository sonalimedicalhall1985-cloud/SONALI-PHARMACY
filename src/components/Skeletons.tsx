import React from 'react';

export const AuthLoadingSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-app-bg flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md app-card p-6 space-y-5 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-app-subtle shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-5 w-44 rounded bg-app-subtle" />
            <div className="h-3.5 w-32 rounded bg-app-subtle" />
          </div>
        </div>
        <div className="h-px bg-app-border" />
        <div className="space-y-3">
          <div className="h-4 w-28 rounded bg-app-subtle" />
          <div className="h-4 w-full rounded bg-app-subtle" />
          <div className="h-12 w-full rounded-[12px] bg-app-subtle" />
        </div>
      </div>
    </div>
  );
};

export const DashboardLoadingSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 animate-pulse" aria-hidden="true">
      {/* Hero Skeleton */}
      <div className="app-card p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-app-subtle" />
            <div className="h-8 w-36 rounded bg-app-subtle" />
          </div>
          <div className="h-4 w-28 rounded bg-app-subtle" />
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-20 pt-2">
          {[1, 2, 3, 4, 5, 6, 7].map((bar) => (
            <div key={bar} className="h-10 rounded-[6px] bg-app-subtle" />
          ))}
        </div>
      </div>

      {/* 2-Column Tiles Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="app-card p-4 space-y-3">
            <div className="w-9 h-9 rounded-[10px] bg-app-subtle" />
            <div className="h-3.5 w-24 rounded bg-app-subtle" />
            <div className="h-6 w-16 rounded bg-app-subtle" />
          </div>
        ))}
      </div>

      {/* Quick Actions Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="h-14 rounded-[14px] bg-app-subtle" />
        <div className="h-14 rounded-[14px] bg-app-subtle" />
      </div>

      {/* Pending List Skeleton */}
      <div className="app-card p-5 space-y-3">
        <div className="h-4 w-32 rounded bg-app-subtle" />
        <div className="h-12 w-full rounded-[10px] bg-app-subtle" />
        <div className="h-12 w-full rounded-[10px] bg-app-subtle" />
      </div>
    </div>
  );
};
