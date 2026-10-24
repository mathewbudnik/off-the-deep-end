import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS } from "../src/augments.js";
import {
  PRICES, START_CREDITS, REROLL_COST, priceOf,
  createLabWallet, labBuy, endLab,
  createRunWallet, earn, shopBuy, reroll,
} from "../src/economy.js";

// Pick augments by price rather than hard-coded ids.
const byPrice = (tier, price) => AUGMENTS.find((a) => a.tier === tier && priceOf(a.id) === price);
const prismatic6 = byPrice("prismatic", 6);
const common2 = byPrice("common", 2);
const rare3 = byPrice("rare", 3);
assert.ok(prismatic6, "fixture: no prismatic augment priced 6");
assert.ok(common2, "fixture: no common augment priced 2");
assert.ok(rare3, "fixture: no rare augment priced 3");

test("priceOf uses the augment's own price, else its tier default", () => {
  assert.deepEqual(PRICES, { common: 2, rare: 3, prismatic: 6, mythic: 250 });
  const own = AUGMENTS.find((a) => a.price !== undefined);
  assert.ok(own, "fixture: no augment with its own price");
  assert.equal(priceOf(own.id), own.price);
  const plain = AUGMENTS.find((a) => a.price === undefined && a.tier === "common");
  assert.ok(plain, "fixture: no common augment on the tier default");
  assert.equal(priceOf(plain.id), PRICES.common);
});

test("lab: buying spends credits and raises the owned level", () => {
  const wallet = createLabWallet();
  assert.equal(wallet.credits, START_CREDITS);
  const owned = new Map();
  assert.equal(labBuy(wallet, owned, prismatic6.id), true);
  assert.equal(wallet.credits, 4);
  assert.equal(owned.get(prismatic6.id), 1);
  assert.equal(labBuy(wallet, owned, common2.id), true);
  assert.equal(wallet.credits, 2);
});

test("lab: an unaffordable buy is refused and costs nothing", () => {
  const wallet = createLabWallet();
  const owned = new Map();
  labBuy(wallet, owned, prismatic6.id);
  labBuy(wallet, owned, common2.id);
  assert.equal(labBuy(wallet, owned, rare3.id), false);
  assert.equal(wallet.credits, 2);
  assert.equal(owned.has(rare3.id), false);
});

test("endLab zeroes credits; unspent credits never become coins", () => {
  const wallet = createLabWallet();
  assert.equal(labBuy(wallet, new Map(), common2.id), true);
  assert.ok(wallet.credits > 0, "precondition: some credits left unspent");
  endLab(wallet);
  const run = createRunWallet();
  assert.equal(wallet.credits, 0);
  assert.equal(run.coins, 0);
  assert.equal(REROLL_COST, 1);
});

test("shop: reroll spends coins and refuses at zero without going negative", () => {
  const wallet = createRunWallet();
  earn(wallet, 2);
  assert.equal(reroll(wallet), true);
  assert.equal(wallet.coins, 1);
  assert.equal(reroll(wallet), true);
  assert.equal(wallet.coins, 0);
  assert.equal(reroll(wallet), false);
  assert.equal(wallet.coins, 0);
});

test("shop: a buy with fewer coins than the price is refused and changes nothing", () => {
  const wallet = createRunWallet();
  earn(wallet, priceOf(rare3.id) - 1);
  const owned = new Map();
  const before = wallet.coins;
  assert.equal(shopBuy(wallet, owned, rare3.id), false);
  assert.equal(wallet.coins, before);
  assert.ok(wallet.coins >= 0);
  assert.equal(owned.has(rare3.id), false);
});

test("shop: buying the same augment three times reaches level 3; a fourth is refused for free", () => {
  const wallet = createRunWallet();
  earn(wallet, priceOf(common2.id) * 3);
  const owned = new Map();
  assert.equal(shopBuy(wallet, owned, common2.id), true);
  assert.equal(shopBuy(wallet, owned, common2.id), true);
  assert.equal(shopBuy(wallet, owned, common2.id), true);
  assert.equal(owned.get(common2.id), 3);
  const before = wallet.coins;
  assert.equal(shopBuy(wallet, owned, common2.id), false);
  assert.equal(owned.get(common2.id), 3);
  assert.equal(wallet.coins, before);
});
