import React from 'react';

export const HomeSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading">
    {/* Header skeleton */}
    <div className="app-card h-[76px] animate-pulse" />

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 8 cols */}
      <div className="lg:col-span-8 space-y-4">
        <div className="rounded-3xl h-[230px] bg-app-card border border-app-border animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="app-card h-[72px] animate-pulse" />
          <div className="app-card h-[72px] animate-pulse" />
          <div className="app-card h-[72px] animate-pulse" />
          <div className="app-card h-[72px] animate-pulse" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="app-card h-[108px] animate-pulse" />
          <div className="app-card h-[108px] animate-pulse" />
        </div>
        <div className="app-card h-[240px] animate-pulse" />
      </div>

      {/* Right 4 cols */}
      <div className="lg:col-span-4 space-y-4">
        <div className="app-card h-[220px] animate-pulse" />
        <div className="app-card h-[180px] animate-pulse" />
        <div className="hidden lg:block app-card h-[180px] animate-pulse" />
      </div>
    </div>
  </div>
);
