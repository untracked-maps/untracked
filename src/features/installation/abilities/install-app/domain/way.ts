type Steps = 'share button' | 'share menu' | 'firefox menu';

type Elsewhere = 'open in safari' | 'open elsewhere';

type Way = 'browser window' | Steps | Elsewhere;

const WAYS_TO_INSTALL: readonly (Way | undefined)[] = ['browser window', 'share button', 'share menu', 'firefox menu'];

const isWayToInstall = (way: Way | undefined): boolean => WAYS_TO_INSTALL.includes(way);

export { isWayToInstall, type Way };
