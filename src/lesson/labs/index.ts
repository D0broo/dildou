import { functional } from "./functional";
import { limits } from "./limits";
import { derivatives } from "./derivatives";
import { integrals } from "./integrals";
import { algebra } from "./algebra";
import { geometry } from "./geometry";
import { space } from "./space";
import type { Lab } from "./plot";

export const labs: Record<string, Lab> = {
  ...limits,
  ...derivatives,
  ...integrals,
  ...algebra,
  ...geometry,
  ...space,
  ...functional,
};
