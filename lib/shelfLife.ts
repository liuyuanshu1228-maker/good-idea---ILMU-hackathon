// P1: how many days a food usually keeps after you buy it, stored the normal way in a Malaysian kitchen
// (fridge for fresh food, cupboard for dry food). Used for "I bought it" on the shopping list,
// and when the photo scan doesn't give a date. Always an ESTIMATE: the user can edit it.
import { addDays } from "./expiry";
import { foodKey } from "./foods";

const DAYS: Record<string, number> = {
  // vegetables
  spinach: 4, kangkung: 3, "choy sum": 4, "bok choy": 5, cabbage: 14, broccoli: 5, carrot: 21, potato: 30,
  "sweet potato": 21, tomato: 6, cucumber: 7, onion: 30, shallot: 30, garlic: 60, ginger: 21, chilli: 10,
  lettuce: 5, "long bean": 5, eggplant: 5, okra: 3, corn: 3, mushroom: 5, "bean sprouts": 2,
  "spring onion": 6, coriander: 5, lemongrass: 14, "bell pepper": 7,
  // fruit
  banana: 5, apple: 21, orange: 14, lime: 14, lemon: 21, papaya: 4, mango: 5, watermelon: 5, avocado: 4,
  // protein (fresh meat and fish: fridge, not freezer)
  egg: 21, chicken: 2, "chicken breast": 2, "chicken thigh": 2, beef: 3, mutton: 3, pork: 3, fish: 2,
  salmon: 2, mackerel: 2, prawn: 2, squid: 2, anchovies: 90, tofu: 4, tempeh: 5, sausage: 7,
  "canned tuna": 365, peanut: 90,
  // dairy
  milk: 7, cheese: 21, butter: 30, yogurt: 10,
  // staples and sauces
  rice: 180, bread: 5, noodles: 4, "rice vermicelli": 180, "kway teow": 3, pasta: 365, oats: 180, flour: 180,
  "instant noodles": 180, "soy sauce": 365, "oyster sauce": 180, ketchup: 180, "chilli sauce": 180,
  sambal: 14, "coconut milk": 3, honey: 365, coffee: 180, tea: 365, "curry powder": 180,
  "turmeric powder": 180, cinnamon: 365, "chicken stock powder": 180,
};

/** Usual days until it goes bad, or null if we don't know this food. */
export function shelfDays(name: string): number | null {
  return DAYS[foodKey(name)] ?? null;
}

/** Estimated expiry date for something bought (or scanned) today, or null if unknown. */
export function estimateExpiry(name: string, today: string): string | null {
  const d = shelfDays(name);
  return d === null ? null : addDays(today, d);
}
