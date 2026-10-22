import { autoLayoutOutfit, formatTripDay, type TripPlan } from '@woven/core';

import type { CreateOutfitInput } from '../outfit/outfitRepository';

export type ApplyTripPlanOps = {
  saveOutfit: (input: CreateOutfitInput) => Promise<string>;
  assignDay: (date: string, outfitId: string) => Promise<void>;
  packGarment: (garmentId: string) => Promise<void>;
};

/**
 * Applies an accepted packing plan: one saved look per day (named after the
 * destination and day, laid out automatically), assigned to that day, then the
 * garments not yet in the suitcase are packed. Sequential so a failure stops
 * cleanly with what was done so far.
 * ponytail: not atomic — a mid-way failure leaves earlier days applied; move to
 * a single RPC if partial plans become a problem.
 */
export async function applyTripPlan(
  plan: TripPlan,
  destination: string,
  alreadyPacked: Set<string>,
  ops: ApplyTripPlanOps,
): Promise<void> {
  for (const day of plan.days) {
    const outfitId = await ops.saveOutfit({
      name: `${destination} · ${formatTripDay(day.date)}`,
      items: autoLayoutOutfit(day.garmentIds),
    });
    await ops.assignDay(day.date, outfitId);
  }
  for (const garmentId of plan.packing) {
    if (!alreadyPacked.has(garmentId)) await ops.packGarment(garmentId);
  }
}
