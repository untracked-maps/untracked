type Examples = {
  readonly tableBody: readonly unknown[];
};

type Scenario = {
  readonly keyword: string;
  readonly name: string;
  readonly location: { readonly line: number };
  readonly examples: readonly Examples[];
};

type ScenarioHolder = {
  readonly scenario?: Scenario;
};

type FeatureChild = ScenarioHolder & {
  readonly rule?: { readonly children: readonly ScenarioHolder[] };
};

type GherkinDocument = {
  readonly uri: string;
  readonly feature?: { readonly children: readonly FeatureChild[] } | undefined;
};

type CucumberMessage = {
  readonly gherkinDocument?: GherkinDocument;
};

const OUTLINE_KEYWORDS: readonly string[] = ['Scenario Outline', 'Scenario Template'];

const lacksExamples = ({ keyword, examples }: Scenario): boolean =>
  examples.length === 0 ? OUTLINE_KEYWORDS.includes(keyword) : examples.some(({ tableBody }) => tableBody.length === 0);

const holdersOf = (child: FeatureChild): readonly ScenarioHolder[] =>
  child.rule === undefined ? [child] : child.rule.children;

const scenariosOf = (child: FeatureChild): readonly Scenario[] => holdersOf(child).flatMap(({ scenario }) => scenario ?? []);

const describeOutlines = ({ uri, feature }: GherkinDocument): readonly string[] =>
  feature === undefined
    ? []
    : feature.children
        .flatMap(scenariosOf)
        .filter(lacksExamples)
        .map(({ location, name }) => `${uri}:${location.line} ${name}`);

const outlinesWithoutExamples = (messages: readonly CucumberMessage[]): readonly string[] =>
  messages.flatMap(({ gherkinDocument }) => (gherkinDocument === undefined ? [] : describeOutlines(gherkinDocument)));

export { type CucumberMessage, type Examples, outlinesWithoutExamples, type Scenario };
