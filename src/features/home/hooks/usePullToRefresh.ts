import { useCallback, useRef, useState } from 'react';

export function usePullToRefresh(onRefresh: () => void) {
  const startYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY > 4) {
      startYRef.current = null;
      return;
    }
    startYRef.current = e.touches[0]?.clientY ?? null;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null || window.scrollY > 4) return;
    const currentY = e.touches[0]?.clientY ?? startYRef.current;
    const delta = currentY - startYRef.current;
    if (delta > 0) {
      setPullDistance(Math.min(72, Math.round(delta * 0.45)));
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (pullDistance >= 48 && !isRefreshing) {
      setIsRefreshing(true);
      onRefresh();
      window.setTimeout(() => setIsRefreshing(false), 550);
    }
    startYRef.current = null;
    setPullDistance(0);
  }, [isRefreshing, onRefresh, pullDistance]);

  return {
    pullDistance,
    isRefreshing,
    touchHandlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
    },
  };
}
