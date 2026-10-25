// Economy: lab credits, run coins, prices, shop buys and rerolls.
// Unspent lab credits are lost at endLab; only run coins carry through the run.
// Lab prices (priceOf) are flat. Shop prices and rerolls rise with the tier (uncapped, so they keep rising in endless)
// and enemy kill gold scales by coinScale(tier). wallet.earned is the run's lifetime gold (spending never lowers it).
import { getAugment } from "./augments.js";

export const PRICES = { common: 2, rare: 3, prismatic: 6, mythic: 250 };
export const START_CREDITS = 10;
export const SHOP_BASE = { common: 70, rare: 100, prismatic: 100, mythic: 250 };
export const PRICE_GROWTH = 1.15, COIN_GROWTH = 1.2;
const MAX_LEVEL = 3;

export const priceScale = (tier) => PRICE_GROWTH ** Math.max(0, tier - 1);
export const coinScale = (tier) => COIN_GROWTH ** Math.max(0, tier - 1);
export function shopPrice(id, tier) {
  const a = getAugment(id);
  if (!a) return undefined;
  return Math.round(SHOP_BASE[a.tier] * priceScale(tier));
}
export const rerollCost = (tier) => Math.round(10 * priceScale(tier));

export function priceOf(id) {
  const a = getAugment(id);
  if (!a) return undefined;
  return a.price ?? PRICES[a.tier];
}

// Shared buy: spends `wallet[field]` and raises the owned level by 1.
function purchase(wallet, field, owned, id, price) {
  const level = owned.get(id) || 0;
  if (price === undefined || level >= MAX_LEVEL || wallet[field] < price) return false;
  wallet[field] -= price;
  owned.set(id, level + 1);
  return true;
}

export const createLabWallet = () => ({ credits: START_CREDITS });
export const labBuy = (wallet, owned, id) => purchase(wallet, "credits", owned, id, priceOf(id));
export function endLab(wallet) {
  wallet.credits = 0;
}

export const createRunWallet = () => ({ coins: 0, earned: 0 });
export function earn(wallet, n) {
  wallet.coins += n;
  wallet.earned += n;
}
export const shopBuy = (wallet, owned, id, tier) => purchase(wallet, "coins", owned, id, shopPrice(id, tier));
export function reroll(wallet, tier) {
  const cost = rerollCost(tier);
  if (wallet.coins < cost) return false;
  wallet.coins -= cost;
  return true;
}
