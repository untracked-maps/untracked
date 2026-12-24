type Touch = {
  readonly timeStamp: number;
  readonly clientX: number;
  readonly clientY: number;
};

const MOST_APART = 30;

const isSecondTouch = (first: Touch, second: Touch, within: number): boolean =>
  second.timeStamp - first.timeStamp < within &&
  Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY) <= MOST_APART;

export { isSecondTouch, type Touch };
