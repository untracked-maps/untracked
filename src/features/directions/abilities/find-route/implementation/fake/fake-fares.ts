import type { Fare, LineKind } from '../../domain/itinerary';

type Network = 'rail' | 'surface';

const NETWORKS: Readonly<Record<LineKind, Network>> = { subway: 'rail', rail: 'rail', tram: 'surface', bus: 'surface' };

const CENTS: Readonly<Record<Network, number>> = { rail: 255, surface: 205 };

const CENTS_PER_EURO = 100;

type Paid = { readonly network?: Network; readonly cents: number };

const ride = (paid: Paid, kind: LineKind): Paid => {
  const network = NETWORKS[kind];
  return network === paid.network ? paid : { network, cents: paid.cents + CENTS[network] };
};

const fareOf = (kinds: readonly LineKind[]): Fare => ({
  amount: kinds.reduce(ride, { cents: 0 }).cents / CENTS_PER_EURO,
  currency: 'EUR'
});

export { fareOf };
