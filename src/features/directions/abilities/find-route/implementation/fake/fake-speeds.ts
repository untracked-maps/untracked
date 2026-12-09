import type { Mode } from '../../../../domain/mode';
import type { PlanQuery } from '../../domain/itinerary';

const METRES_PER_MINUTE: Readonly<Record<Mode, number>> = { walk: 80, bike: 250, transit: 330, car: 300 };
const SECONDS_PER_MINUTE = 60;

const metresPerMinute = (mode: Mode, { cyclingSpeed }: PlanQuery): number =>
  mode === 'bike' && cyclingSpeed !== undefined ? cyclingSpeed * SECONDS_PER_MINUTE : METRES_PER_MINUTE[mode];

export { metresPerMinute };
