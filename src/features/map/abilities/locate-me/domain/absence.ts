const LONG_ABSENCE = 600_000;

const isLongAbsence = (absence: number | undefined): boolean => absence === undefined || absence >= LONG_ABSENCE;

export { isLongAbsence };
