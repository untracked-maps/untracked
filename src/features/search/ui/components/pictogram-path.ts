const PATH = / d="(?<path>[^"]+)"/u;

const pictogramPathIn = (svg: string | undefined): string | undefined => svg?.match(PATH)?.groups?.['path'];

export { pictogramPathIn };
