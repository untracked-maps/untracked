type SheetCover =
  | { readonly layout: 'bottom'; readonly height: number }
  | { readonly layout: 'side'; readonly width: number; readonly end: number };

type MapMeasures = {
  readonly width: number;
  readonly height: number;
  readonly zoom: number;
  readonly topBarBottom: number;
  readonly aboveSheet?: number;
  readonly sheet: SheetCover;
};

type Padding = {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
};

type Margins = {
  readonly phone: { readonly block: number; readonly inline: number };
  readonly large: number;
};

const DISTRICT_MARGIN = 40;

const PHONE_MARGIN = { block: 24, inline: 36 };

const LARGE_SCREEN_MARGIN = 60;

const SHEET_MOST_SHARE = 0.6;

const FILLED_SHEET_SHARE = 0.46;

const HALF = 2;

const PLACES_MARGINS: Margins = { phone: PHONE_MARGIN, large: LARGE_SCREEN_MARGIN };

const DISTRICT_MARGINS: Margins = { phone: { block: DISTRICT_MARGIN, inline: DISTRICT_MARGIN }, large: DISTRICT_MARGIN };

const leftCovered = ({ sheet }: MapMeasures): number => (sheet.layout === 'side' ? sheet.end : 0);

const bottomCovered = ({ sheet }: MapMeasures): number => (sheet.layout === 'bottom' ? sheet.height : 0);

const offsetOf = (measures: MapMeasures): { readonly right: number; readonly down: number } => ({
  right: Math.round((leftCovered(measures) + measures.width) / HALF - measures.width / HALF),
  down: Math.round((measures.topBarBottom + measures.height - bottomCovered(measures)) / HALF - measures.height / HALF)
});

const underFilledSheet = (measures: MapMeasures): MapMeasures =>
  measures.sheet.layout === 'side'
    ? measures
    : {
        ...measures,
        sheet: { layout: 'bottom', height: Math.max(measures.sheet.height, Math.round(measures.height * FILLED_SHEET_SHARE)) }
      };

const besideThePanel = (width: number, margin: number): Padding => ({
  top: margin,
  right: margin,
  bottom: margin,
  left: width + margin
});

const aboveTheSheet = (
  { height, topBarBottom, aboveSheet = 0 }: MapMeasures,
  sheetHeight: number,
  margin: { readonly block: number; readonly inline: number }
): Padding => ({
  top: topBarBottom + margin.block,
  right: margin.inline,
  bottom: Math.min(sheetHeight, Math.round(height * SHEET_MOST_SHARE)) + aboveSheet + margin.block,
  left: margin.inline
});

const paddingOf = (measures: MapMeasures, margins: Margins): Padding =>
  measures.sheet.layout === 'side'
    ? besideThePanel(measures.sheet.width, margins.large)
    : aboveTheSheet(measures, measures.sheet.height, margins.phone);

export { DISTRICT_MARGINS, type MapMeasures, offsetOf, type Padding, PLACES_MARGINS, paddingOf, underFilledSheet };
