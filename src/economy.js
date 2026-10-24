// Economy: lab credits, run coins, prices, shop buys and rerolls.
// Unspent lab credits are lost at endLab; only run coins carry through the run.
import { getAugment } from "./augments.js";

export const PRICES = { common: 2, rare: 3, prismatic: 6, mythic: 190 };
export const START_CREDITS = 10;
export const REROLL_COST = 1;
const MAX_LEVEL = 3;

export function priceOf(id) {
  const a = getAugment(id);
  if (!a) return undefined;
  return a.price ?? PRICES[a.tier];
}

// Shared buy: spends `wallet[field]` and raises the owned level by 1.
function purchase(wallet, field, owned, id) {
  const price = priceOf(id);
  const level = owned.get(id) || 0;
  if (price === undefined || level >= MAX_LEVEL || wallet[field] < price) return false;
  wallet[field] -= price;
  owned.set(id, level + 1);
  return true;
}

export const createLabWallet = () => ({ credits: START_CREDITS });
export const labBuy = (wallet, owned, id) => purchase(wallet, "credits", owned, id);
export function endLab(wallet) {
  wallet.credits = 0;
}

export const createRunWallet = () => ({ coins: 0 });
export function earn(wallet, n) {
  wallet.coins += n;
}
export const shopBuy = (wallet, owned, id) => purchase(wallet, "coins", owned, id);
export function reroll(wallet) {
  if (wallet.coins < REROLL_COST) return false;
  wallet.coins -= REROLL_COST;
  return true;
}
