import type { NamedCategory } from '../../domain/named-category';

const isAsked = ({ when, active, dish }: NamedCategory): boolean =>
  when !== undefined || active !== undefined || dish !== undefined;

export { isAsked };
