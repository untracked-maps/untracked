import type { Fare } from '../../domain/itinerary';

const priceText = (fare: Fare | undefined, locale: string): string =>
  fare === undefined ? '' : new Intl.NumberFormat(locale, { style: 'currency', currency: fare.currency }).format(fare.amount);

export { priceText };
