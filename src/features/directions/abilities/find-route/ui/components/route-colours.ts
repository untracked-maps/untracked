import type { Leg } from '../../domain/itinerary';

const ROUTE_BLUE = '#1F66E5';
const EDGE_BLUE = '#3F86F6';
const WALK_GREY = '#6F7A88';
const EDGE_SHADE = 0.7;
const HEX = 16;
const CHANNEL = /../gu;

const darker = (color: string): string =>
  color.replaceAll(CHANNEL, (channel) =>
    Math.round(Number.parseInt(channel, HEX) * EDGE_SHADE)
      .toString(HEX)
      .padStart(2, '0')
  );

const edgeOf = (ride: Leg['ride']): string => (ride === undefined ? EDGE_BLUE : `#${darker(ride.line.color)}`);

const stepColourOf = ({ mode, ride }: Leg): string => {
  if (ride !== undefined) {
    return `#${ride.line.color}`;
  }
  return mode === 'walk' ? WALK_GREY : ROUTE_BLUE;
};

export { edgeOf, ROUTE_BLUE, stepColourOf, WALK_GREY };
