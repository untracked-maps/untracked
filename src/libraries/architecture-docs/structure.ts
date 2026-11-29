type AlintConfig = {
  readonly rules: readonly { readonly id: string; readonly message?: string }[];
};

type StructureRule = {
  readonly id: string;
  readonly message: string;
};

const toStructureRules = ({ rules }: AlintConfig): readonly StructureRule[] =>
  rules.map(({ id, message = '' }) => ({ id, message }));

export { type AlintConfig, type StructureRule, toStructureRules };
