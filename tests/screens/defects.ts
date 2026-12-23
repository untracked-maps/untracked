type Measured = { readonly element: Element; readonly box: DOMRect };

type Point = readonly [x: number, y: number];

const LEAST_TARGET = 24;

const ROUNDING = 1;

const WITHIN_EDGE = 3;

const LONGEST_NAME = 50;

const TARGETS = ['a[href]', 'button', 'input', 'select', 'textarea', 'summary', '[role=option]'].join();

const HOLDERS = ['button', 'a', 'li', 'div'].join();

const SHEET = '[data-sheet-open]';

const FOLD = `${SHEET}, ${SHEET} > *`;

const COVERS = [SHEET, '[data-list-open]', 'dialog'].join();

const nameOf = (element: Element): string =>
  `« ${(element.getAttribute('aria-label') ?? element.textContent).trim().replaceAll(/\s+/gu, ' ').slice(0, LONGEST_NAME)} »`;

const measured = (element: Element): Measured => ({ element, box: element.getBoundingClientRect() });

const ancestorsOf = ({ parentElement }: Element): readonly Element[] =>
  parentElement === null ? [] : [parentElement, ...ancestorsOf(parentElement)];

const isDrawn = (element: Element): boolean =>
  element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
  element.getBoundingClientRect().width > ROUNDING &&
  element.closest('.maplibregl-map, [aria-hidden=true]') === null &&
  [element, ...ancestorsOf(element)].every((each) => getComputedStyle(each).clipPath === 'none');

const isOpen = (dialog: HTMLDialogElement): boolean => dialog.open || dialog.matches(':popover-open');

const inFront = (): Element => [...document.querySelectorAll('dialog')].findLast(isOpen) ?? document.body;

const inFrontAll = (selector: string): readonly Element[] => [...inFront().querySelectorAll(selector)];

const isUnderFold = (element: Element): boolean =>
  ancestorsOf(element).some(
    (scroller) =>
      scroller.matches(FOLD) &&
      getComputedStyle(scroller).overflowY === 'hidden' &&
      element.getBoundingClientRect().bottom > scroller.getBoundingClientRect().bottom + ROUNDING
  );

const targets = (): readonly Element[] =>
  [...new Set(inFrontAll(TARGETS).map((target) => target.closest('label') ?? target))].filter(
    (target) => isDrawn(target) && !isUnderFold(target)
  );

const scrolledTo = (element: Element): (() => void) => {
  const places = ancestorsOf(element).map((scroller) => ({ scroller, top: scroller.scrollTop, left: scroller.scrollLeft }));
  element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  return (): void => {
    places.map(({ scroller, top, left }) => scroller.scrollTo({ top, left, behavior: 'instant' }));
  };
};

const screenBox = (): Element => document.documentElement;

const isOffScreen = ({ box: { left, top, right, bottom } }: Measured): boolean =>
  Math.min(left, top) < -ROUNDING || right > screenBox().clientWidth + ROUNDING || bottom > screenBox().clientHeight + ROUNDING;

const isCoverOver = (element: Element, over: Element): boolean => {
  const cover = over.closest(COVERS);
  return cover !== null && !cover.contains(element);
};

const overAt =
  (element: Element) =>
  ([x, y]: Point): readonly Element[] =>
    document
      .elementsFromPoint(x, y)
      .slice(0, 1)
      .filter((over) => !(element.contains(over) || over.contains(element)));

const isPartlyHidden = ({ element, box: { left, top, right, bottom } }: Measured): boolean => {
  const middle: Point = [(left + right) / 2, (top + bottom) / 2];
  const points: readonly Point[] = [
    middle,
    [middle[0], top + WITHIN_EDGE],
    [middle[0], bottom - WITHIN_EDGE],
    [left + WITHIN_EDGE, middle[1]],
    [right - WITHIN_EDGE, middle[1]]
  ];
  const over = points.flatMap(overAt(element));
  const isWhollyCovered = over.length === points.length && over.every((each) => isCoverOver(element, each));
  return over.length > 0 && !isWhollyCovered;
};

const isSmall = ({ box: { width, height } }: Measured): boolean => Math.round(Math.min(width, height)) < LEAST_TARGET;

const FAULTS: readonly (readonly [fault: string, isFaulty: (target: Measured) => boolean])[] = [
  ['off the screen', isOffScreen],
  ['partly hidden', (target): boolean => !isOffScreen(target) && isPartlyHidden(target)],
  [`under ${LEAST_TARGET} px`, isSmall]
];

const faultsOf = (element: Element): readonly string[] => {
  const scrollBack = scrolledTo(element);
  const target = measured(element);
  const faults = FAULTS.filter(([, isFaulty]) => isFaulty(target)).map(([fault]) => `${nameOf(element)}: ${fault}`);
  scrollBack();
  return faults;
};

const wordsOf = (element: Element): DOMRect => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
};

const holdsText = ({ childNodes }: Element): boolean =>
  [...childNodes].some(({ nodeType, nodeValue }) => nodeType === Node.TEXT_NODE && nodeValue?.trim() !== '');

const clipping = (element: Element, axis: 'overflowX' | 'overflowY'): string => getComputedStyle(element)[axis];

const clippersOf = (element: Element, axis: 'overflowX' | 'overflowY'): readonly DOMRect[] => {
  const around = [element, ...ancestorsOf(element)];
  const scroller = around.findIndex((each) => !each.matches(FOLD) && ['auto', 'scroll'].includes(clipping(each, axis)));
  return around
    .slice(0, scroller === -1 ? around.length : scroller)
    .filter((each) => clipping(each, axis) !== 'visible')
    .filter((each) => axis === 'overflowX' || !each.matches(FOLD))
    .map((each) => each.getBoundingClientRect());
};

const isToldWhole = (element: Element): boolean =>
  element.closest('button') !== null || element.nextElementSibling?.matches('button') === true;

const isShortened = ({ textOverflow, webkitLineClamp }: CSSStyleDeclaration): boolean =>
  textOverflow === 'ellipsis' || webkitLineClamp !== 'none';

const isCut = (element: Element): boolean => {
  const words = wordsOf(element);
  const holder = (element.closest(HOLDERS) ?? element).getBoundingClientRect();
  const isCutAside = [holder, ...clippersOf(element, 'overflowX')].some(
    ({ left, right }) => words.left < left - ROUNDING || words.right > right + ROUNDING
  );
  const isCutBelow = clippersOf(element, 'overflowY').some(({ bottom }) => words.bottom > bottom + WITHIN_EDGE);
  return (isCutAside || isCutBelow) && !(isShortened(getComputedStyle(element)) && isToldWhole(element));
};

const cutNames = (): readonly string[] =>
  inFrontAll('*')
    .filter((element) => isDrawn(element) && holdsText(element) && isCut(element))
    .map((element) => `${nameOf(element)}: cut`);

const overflowOfPage = ({ scrollWidth, scrollHeight, clientWidth, clientHeight }: Element): readonly string[] =>
  scrollWidth > clientWidth || scrollHeight > clientHeight ? [`The page: ${scrollWidth} × ${scrollHeight} px`] : [];

Reflect.set(globalThis, 'defectsOnScreen', (): readonly string[] => [
  ...overflowOfPage(document.documentElement),
  ...targets().flatMap(faultsOf),
  ...cutNames()
]);
