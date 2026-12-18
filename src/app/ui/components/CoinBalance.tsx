import { useEffect, useRef, useState } from 'react';
import { itemIconUrl, uiIconUrl } from '@render/index';
import { useApp } from '@app/ui/context';
import { formatCoins } from '@app/ui/combatHud';

/** Coins gained since the previous balance (0 when equal or lower). */
export const coinGain = (prev: number, next: number): number => Math.max(0, next - prev);

/** Presentational: "Coins: 1,234" with a small coin glyph; `gain` shows a brief "+N". */
export function CoinBalanceView({
  coins,
  gain = 0,
  animate = true,
}: {
  coins: number;
  gain?: number;
  animate?: boolean;
}) {
  const icon = uiIconUrl('coins') ?? itemIconUrl('coins');
  return (
    <div
      className="coin-balance"
      aria-label={`Coins: ${formatCoins(coins)}`}
      data-gain={gain > 0 && animate ? true : undefined}
    >
      {icon ? <img src={icon} alt="" width={16} height={16} draggable={false} /> : null}
      <span>Coins: {formatCoins(coins)}</span>
      {gain > 0 ? <span className="coin-gain">+{formatCoins(gain)}</span> : null}
    </div>
  );
}

export function CoinBalance() {
  const coins = useApp((s) => s.game.wallet.coins);
  const animate = useApp((s) => s.prefs.visuals.animations) !== 'off';
  const prev = useRef(coins);
  const [gain, setGain] = useState(0);
  useEffect(() => {
    const g = coinGain(prev.current, coins);
    prev.current = coins;
    if (g <= 0) return;
    setGain(g);
    const t = window.setTimeout(() => setGain(0), 1800);
    return () => window.clearTimeout(t);
  }, [coins]);
  return <CoinBalanceView coins={coins} gain={gain} animate={animate} />;
}
