// Sample pantry for first-time users and the demo video.
import { addDays, todayISO } from "@/lib/expiry";
import { newId, type PantryItem } from "@/lib/storage";

export function demoItems(): PantryItem[] {
  const today = todayISO();
  const make = (name: string, qty: string, days: number | null): PantryItem => ({
    id: newId(),
    name,
    qty,
    addedOn: today,
    expiresOn: days === null ? null : addDays(today, days),
  });
  return [
    make("spinach", "1 bunch", 1),
    make("eggs", "6", 10),
    make("tofu", "1 block", 2),
    make("tomato", "3", 4),
    make("chicken breast", "300 g", 3),
    make("rice", "1 kg", null),
    make("garlic", "1 bulb", 20),
  ];
}
