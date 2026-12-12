import type { Fare, LineKind } from '../../domain/itinerary';

type Network = 'rail' | 'surface';

const NETWORKS: Readonly<Record<LineKind, Network>> = { subway: 'rail', rail: 'rail', tram: 'surface', bus: 'surface' };

const CENTS: Readonly<Record<Network, number>> = { rail: 255, surface: 205 };

const CENTS_PER_EURO = 100;

const fareOf = (kinds: readonly LineKind[]): Fare => {
  const networks = kinds.map((kind) => NETWORKS[kind]);
  const tickets = networks.filter((network, index) => network !== networks[index - 1]);
  return { amount: tickets.reduce((cents, network) => cents + CENTS[network], 0) / CENTS_PER_EURO, currency: 'EUR' };
};

export { fareOf };
