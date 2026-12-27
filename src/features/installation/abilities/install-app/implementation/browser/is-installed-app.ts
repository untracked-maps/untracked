type Host = {
  readonly navigator: Pick<Navigator, 'userAgent'> & { readonly standalone?: boolean };
  readonly matchMedia: (query: string) => Pick<MediaQueryList, 'matches'>;
};

const isInstalledApp = (host: Host): boolean =>
  host.navigator.standalone === true || host.matchMedia('(display-mode: standalone)').matches;

export { isInstalledApp };
