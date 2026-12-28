import { type ParseHours, parsedHours } from '../../domain/read-week';

const readableHours: ParseHours = (value, country): ReturnType<ParseHours> => {
  try {
    return parsedHours(value, country);
  } catch {
    return undefined;
  }
};

export { readableHours };
