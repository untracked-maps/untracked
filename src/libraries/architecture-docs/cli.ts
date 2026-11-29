import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import dependencyCruiserConfig from '../../../.dependency-cruiser';
import { renderPage } from './page';
import { toRules } from './rules';
import { type AlintConfig, toStructureRules } from './structure';

const [outputDirectory = 'build/docs'] = process.argv.slice(2);

const alint: AlintConfig = parse(readFileSync('.alint.yml', 'utf8'));

mkdirSync(outputDirectory, { recursive: true });
writeFileSync(
  join(outputDirectory, 'index.html'),
  renderPage({
    rules: toRules(dependencyCruiserConfig.forbidden ?? []),
    structure: toStructureRules(alint),
    links: [
      { href: 'features.html', label: 'Features and their scenarios' },
      { href: 'https://github.com/untracked-maps/untracked/tree/main/docs/decisions', label: 'Architecture decisions' }
    ]
  })
);
