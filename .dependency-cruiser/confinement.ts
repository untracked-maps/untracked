import type { IForbiddenRuleType } from 'dependency-cruiser';
import { CONFINED_PACKAGES } from '#dependency-cruiser/shared';

export const FORBIDDEN_CONFINEMENT: IForbiddenRuleType[] = CONFINED_PACKAGES.map(
  ({ name, places }): IForbiddenRuleType => ({
    name: `confined-${name}`,
    severity: 'error',
    comment: `${name} is imported only from the places its line of CONFINED_PACKAGES names, tests and type imports included: ${places.join(', ')}.`,
    from: { pathNot: [...places] },
    to: { path: `node_modules/${name}/` }
  })
);
