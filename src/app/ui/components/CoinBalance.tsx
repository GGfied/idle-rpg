import { itemIconUrl, uiIconUrl } from '@render/index';
import { useApp } from '@app/ui/context';
import { formatCoins } from '@app/ui/combatHud';

/** Presentational: "Coins: 1,234" with a small coin glyph. */
export function CoinBalanceView({ coins }: { coins: number }) {
  const icon = uiIconUrl('coins') ?? itemIconUrl('coins');
  return (
    <div className="coin-balance" aria-label={`Coins: ${formatCoins(coins)}`}>
      {icon ? <img src={icon} alt="" width={16} height={16} draggable={false} /> : null}
      <span>Coins: {formatCoins(coins)}</span>
    </div>
  );
}

export function CoinBalance() {
  const coins = useApp((s) => s.game.wallet.coins);
  return <CoinBalanceView coins={coins} />;
}
