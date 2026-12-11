import { categories, categoryGroups, divisions, integrations, packages, pricePoints } from "./base";
import { moneySolutions } from "./solutions-money";
import { customerSolutions } from "./solutions-customers";
import { operationsSolutions } from "./solutions-operations";
import { peopleSolutions } from "./solutions-people";
import { sectorSolutions } from "./solutions-sector";
import { platformSolutions } from "./solutions-platform";
import { transformationSolutions } from "./solutions-transformation";
import { industries } from "./industries";
import { packs } from "./packs";
import { templates, resources, examples } from "./library";
import { defaultSettings } from "./settings";

export const seed = {
  divisions,
  categoryGroups,
  categories,
  integrations,
  pricePoints,
  packages,
  solutions: [
    ...moneySolutions,
    ...customerSolutions,
    ...operationsSolutions,
    ...peopleSolutions,
    ...sectorSolutions,
    ...platformSolutions,
    ...transformationSolutions,
  ],
  industries,
  packs,
  templates,
  resources,
  examples,
  settings: defaultSettings,
};

export type Seed = typeof seed;
