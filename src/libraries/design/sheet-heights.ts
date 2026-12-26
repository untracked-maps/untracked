type SheetStop = 'strip' | 'peek' | 'half' | 'full';

type SheetHeights = Readonly<Record<SheetStop, number>>;

type SheetMeasures = {
  readonly content: number;
  readonly viewport: number;
  readonly peekEnd?: number | undefined;
  readonly stripEnd?: number | undefined;
  readonly noticeEnd?: number | undefined;
  readonly coveredTop?: number | undefined;
};

const SHEET_STOPS: readonly SheetStop[] = ['strip', 'peek', 'half', 'full'];

const MAP_STRIP = 80;

const HALF_SHARE = 0.46;

const DEFAULT_PEEK = 150;

const heightAtTop = (viewport: number, coveredTop: number): number => viewport - Math.max(MAP_STRIP, coveredTop);

const fullHeight = (content: number, viewport: number, noticeEnd: number, coveredTop: number): number => {
  const reachingTop = heightAtTop(viewport, coveredTop);
  return content > viewport - noticeEnd ? reachingTop : Math.min(content, reachingTop);
};

const sheetHeights = ({
  content,
  viewport,
  peekEnd = DEFAULT_PEEK,
  stripEnd = peekEnd,
  noticeEnd = 0,
  coveredTop = 0
}: SheetMeasures): SheetHeights => {
  const half = Math.min(content, Math.round(viewport * HALF_SHARE), viewport - noticeEnd);
  const peek = Math.min(half, peekEnd);
  return { strip: Math.min(peek, stripEnd), peek, half, full: fullHeight(content, viewport, noticeEnd, coveredTop) };
};

const stopAbove = (stop: SheetStop, heights: SheetHeights): SheetStop =>
  SHEET_STOPS.find((candidate) => heights[candidate] > heights[stop]) ?? stop;

const stopBelow = (stop: SheetStop, heights: SheetHeights): SheetStop =>
  SHEET_STOPS.findLast((candidate) => heights[candidate] < heights[stop]) ?? stop;

const nearestStop = (height: number, heights: SheetHeights): SheetStop =>
  SHEET_STOPS.reduce((nearest, candidate) =>
    Math.abs(heights[candidate] - height) < Math.abs(heights[nearest] - height) ? candidate : nearest
  );

const reachesTop = (height: number, viewport: number, coveredTop = 0): boolean => height >= heightAtTop(viewport, coveredTop);

const hasGrip = (heights: SheetHeights): boolean => heights.full > heights.peek;

const settledStop = (stop: SheetStop, heights: SheetHeights): SheetStop => {
  if (stop === 'strip' && heights.strip === heights.peek) {
    return 'peek';
  }
  return stop === 'full' && heights.full <= heights.half ? 'half' : stop;
};

export { hasGrip, nearestStop, reachesTop, type SheetHeights, type SheetStop, settledStop, sheetHeights, stopAbove, stopBelow };
