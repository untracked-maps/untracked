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
  readonly phone: { readonly top: number; readonly bottom: number; readonly inline: number };
  readonly large: { readonly around: number; readonly right: number };
};

const DISTRICT_MARGIN = 40;

const PHONE_MARGIN = { top: 24, bottom: 24, inline: 36 };

const LARGE_SCREEN_MARGIN = 60;

const ROUTE_BUBBLE_MARGIN = 40;

const MAP_BUTTONS_MARGIN = 100;

const SHEET_MOST_SHARE = 0.6;

const FILLED_SHEET_SHARE = 0.46;

const HALF = 2;

const PLACES_MARGINS: Margins = {
  phone: PHONE_MARGIN,
  large: { around: LARGE_SCREEN_MARGIN, right: LARGE_SCREEN_MARGIN }
};

const ROUTE_MARGINS: Margins = {
  phone: { ...PHONE_MARGIN, top: ROUTE_BUBBLE_MARGIN },
  large: { around: LARGE_SCREEN_MARGIN, right: MAP_BUTTONS_MARGIN }
};

const DISTRICT_MARGINS: Margins = {
  phone: { top: DISTRICT_MARGIN, bottom: DISTRICT_MARGIN, inline: DISTRICT_MARGIN },
  large: { around: DISTRICT_MARGIN, right: DISTRICT_MARGIN }
};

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

const besideThePanel = (width: number, { around, right }: Margins['large']): Padding => ({
  top: around,
  right,
  bottom: around,
  left: width + around
});

const aboveTheSheet = (
  { height, topBarBottom, aboveSheet = 0 }: MapMeasures,
  sheetHeight: number,
  margin: Margins['phone']
): Padding => ({
  top: topBarBottom + margin.top,
  right: margin.inline,
  bottom: Math.min(sheetHeight, Math.round(height * SHEET_MOST_SHARE)) + aboveSheet + margin.bottom,
  left: margin.inline
});

const paddingOf = (measures: MapMeasures, margins: Margins): Padding =>
  measures.sheet.layout === 'side'
    ? besideThePanel(measures.sheet.width, margins.large)
    : aboveTheSheet(measures, measures.sheet.height, margins.phone);

export {
  DISTRICT_MARGINS,
  type MapMeasures,
  type Margins,
  offsetOf,
  type Padding,
  PLACES_MARGINS,
  paddingOf,
  ROUTE_MARGINS,
  underFilledSheet
};
