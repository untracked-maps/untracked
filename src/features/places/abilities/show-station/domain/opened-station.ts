type OpenedPlace = {
  readonly id: string;
  readonly kind?: string;
};

const openedStationOf = (place: OpenedPlace | undefined): string | undefined =>
  place?.kind === 'station' ? place.id : undefined;

export { openedStationOf };
