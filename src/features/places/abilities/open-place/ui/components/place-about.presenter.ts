type About = {
  readonly long: boolean;
};

const aboutCut = (about: About | undefined, place: string, whole: string | undefined): boolean =>
  about?.long === true && whole !== place;

export { aboutCut };
