import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS } from "../src/augments.js";
import {
  PRICES, START_CREDITS, SHOP_BASE, priceOf, shopPrice, rerollCost,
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
});

const ofRarity = (r) => AUGMENTS.find((a) => a.tier === r).id;
const RARITIES = ["common", "rare", "prismatic", "mythic"];

test("shopPrice rises every tier and keeps rising past tier 8", () => {
  for (const r of RARITIES) {
    const id = ofRarity(r);
    for (let t = 1; t <= 20; t++) assert.ok(shopPrice(id, t + 1) > shopPrice(id, t), `${r} tier ${t}`);
  }
});

test("shopPrice at tier 1 equals SHOP_BASE for each rarity", () => {
  for (const r of RARITIES) assert.equal(shopPrice(ofRarity(r), 1), SHOP_BASE[r]);
  assert.equal(shopPrice("no-such-augment", 1), undefined);
});

test("rerollCost(1) is 10 and rises with tier", () => {
  assert.equal(rerollCost(1), 10);
  for (let t = 1; t <= 20; t++) assert.ok(rerollCost(t + 1) > rerollCost(t));
});

test("earn adds to coins and earned; spending lowers coins only", () => {
  const wallet = createRunWallet();
  earn(wallet, 100);
  earn(wallet, 25);
  assert.deepEqual(wallet, { coins: 125, earned: 125 });
  assert.equal(shopBuy(wallet, new Map(), ofRarity("common"), 1), true);
  assert.equal(wallet.coins, 125 - SHOP_BASE.common);
  assert.equal(wallet.earned, 125);
  assert.equal(reroll(wallet, 1), true);
  assert.equal(wallet.coins, 125 - SHOP_BASE.common - 10);
  assert.equal(wallet.earned, 125);
});

test("reroll refuses without enough coins and changes nothing", () => {
  const wallet = createRunWallet();
  earn(wallet, rerollCost(3) - 1);
  assert.equal(reroll(wallet, 3), false);
  assert.equal(wallet.coins, rerollCost(3) - 1);
});

test("shopBuy refuses when coins < shopPrice(id, tier) and changes nothing", () => {
  const id = ofRarity("rare");
  const wallet = createRunWallet();
  earn(wallet, shopPrice(id, 3) - 1);
  const owned = new Map();
  assert.equal(shopBuy(wallet, owned, id, 3), false);
  assert.deepEqual(wallet, { coins: shopPrice(id, 3) - 1, earned: shopPrice(id, 3) - 1 });
  assert.equal(owned.has(id), false);
  assert.equal(shopBuy(wallet, owned, id, 1), true); // cheaper at tier 1
});

test("shopBuy: three buys reach level 3; a fourth is refused for free", () => {
  const id = ofRarity("common");
  const wallet = createRunWallet();
  earn(wallet, shopPrice(id, 2) * 3);
  const owned = new Map();
  for (let i = 0; i < 3; i++) assert.equal(shopBuy(wallet, owned, id, 2), true);
  assert.equal(owned.get(id), 3);
  const before = wallet.coins;
  assert.equal(shopBuy(wallet, owned, id, 2), false);
  assert.equal(wallet.coins, before);
});

test("shop prices rise with rarity at every tier, prismatic at least 1.25x rare", () => {
  for (let tier = 1; tier <= 20; tier++) {
    const [c, r, p, m] = ["common", "rare", "prismatic", "mythic"].map((t) => shopPrice(ofRarity(t), tier));
    assert.ok(c < r && r < p && p < m, `tier ${tier}: ${c} ${r} ${p} ${m}`);
    assert.ok(p >= 1.25 * r, `tier ${tier}: prismatic ${p} vs rare ${r}`);
  }
});
