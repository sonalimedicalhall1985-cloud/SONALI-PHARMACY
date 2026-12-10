import React from 'react';
import { Lock, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import type { AppLanguage } from '../../../types';
import {
  formatCurrency,
  formatGroupedNumber,
  toLocaleDigits,
} from '../../../utils/formatters';
import { useCountUp } from '../hooks/useCountUp';
import { tHome } from '../i18n';
import type { DailySalesChartPoint } from '../types';

interface HeroSalesCardProps {
  language: AppLanguage;
  todaySales: number;
  percentChange: number | null;
  billsTodayCount: number;
  cashInHandToday: number;
  totalDue: number;
  canViewCashInHand: boolean;
  chart7d: DailySalesChartPoint[];
}

export const HeroSalesCard: React.FC<HeroSalesCardProps> = ({
  language,
  todaySales,
  percentChange,
  billsTodayCount,
  cashInHandToday,
  totalDue,
  canViewCashInHand,
  chart7d,
}) => {
  const animSales = useCountUp(todaySales);
  const animBills = useCountUp(billsTodayCount, 380);
  const animCash = useCountUp(canViewCashInHand ? cashInHandToday : 0);
  const animDue = useCountUp(totalDue);

  const isPositive = percentChange !== null && percentChange >= 0;

  return (
    <section
      aria-label={tHome(language, 'heroTodaySales')}
      className="home-fade-up rounded-3xl p-5 sm:p-6 text-white relative overflow-hidden"
      style={{
        animationDelay: '50ms',
        background: 'linear-gradient(135deg, #0f5132 0%, #198754 100%)',
        boxShadow:
          'inset 0 1px 1px rgba(255, 255, 255, 0.24), 0 14px 32px rgba(15, 81, 50, 0.28)',
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Revenue Readout + Yesterday Gold Delta */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-white/90">
              {tHome(language, 'heroTodaySales')}
            </p>
            {percentChange !== null ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FCD34D] text-[#1A1300] text-xs font-mono font-bold tabular-nums">
                {isPositive ? (
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {isPositive ? '+' : ''}
                  {toLocaleDigits(percentChange, language)}%{' '}
                  {tHome(language, 'heroVsYesterday')}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
                {tHome(language, 'heroNoYesterday')}
              </span>
            )}
          </div>

          <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-white">
            {formatCurrency(animSales, language)}
          </p>

          {/* Mobile Sparkline (No Axes, White Line + Soft Fill) */}
          <div
            className="lg:hidden h-14 w-full pt-1"
            aria-label={tHome(language, 'hero7dTrendLabel')}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart7d} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
                <defs>
                  <linearGradient id="heroSparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#ffffff"
                  strokeWidth={2.2}
                  fill="url(#heroSparkFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Desktop 7-Day Bar Chart */}
        <div className="hidden lg:block lg:col-span-6 space-y-1.5 lg:border-l lg:border-white/20 lg:pl-5">
          <p className="text-xs font-semibold text-white/85">
            {tHome(language, 'hero7dTrendLabel')}
          </p>
          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart7d} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'rgba(255,255,255,0.88)', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.10)' }}
                  contentStyle={{
                    backgroundColor: '#0B1220',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '10px',
                    color: '#ffffff',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [
                    formatCurrency(Number(value) || 0, language),
                    tHome(language, 'heroTodaySales'),
                  ]}
                />
                <Bar
                  dataKey="amount"
                  fill="#FCD34D"
                  fillOpacity={0.92}
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom 3 Mini Stats Row */}
      <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-white/20">
        <div className="min-w-0">
          <p className="text-xs font-medium text-white/85 truncate">
            {tHome(language, 'heroBillsToday')}
          </p>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-white mt-0.5">
            {formatGroupedNumber(animBills, language)}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium text-white/85 truncate">
            {tHome(language, 'heroCashInHand')}
          </p>
          {canViewCashInHand ? (
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-white mt-0.5 truncate">
              {formatCurrency(animCash, language)}
            </p>
          ) : (
            <p
              title={tHome(language, 'heroCashMaskedHint')}
              className="text-sm font-semibold text-white/90 inline-flex items-center gap-1 mt-1"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{tHome(language, 'heroCashMasked')}</span>
            </p>
          )}
        </div>

        <div className="min-w-0 text-right">
          <p className="text-xs font-medium text-white/85 truncate">
            {tHome(language, 'heroTotalDue')}
          </p>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#FDE68A] mt-0.5 truncate">
            {formatCurrency(animDue, language)}
          </p>
        </div>
      </div>
    </section>
  );
};
