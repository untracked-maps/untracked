const PATH = / d="(?<path>[^"]+)"/u;

const pictogramPathIn = (svg: string | undefined): string | undefined => PATH.exec(svg ?? '')?.groups?.['path'];

export { pictogramPathIn };
