import { readFileSync } from 'node:fs';
import { type CucumberMessage, outlinesWithoutExamples } from './outlines-without-examples';
import { type StepUsage, unusedSteps } from './unused-steps';

const [usageFile = 'cucumber-usage.json', messagesFile = 'cucumber-messages.ndjson'] = process.argv.slice(2);

const usage: readonly StepUsage[] = JSON.parse(readFileSync(usageFile, 'utf8'));

const messageLines: readonly string[] = readFileSync(messagesFile, 'utf8').trim().split('\n');

const messages: readonly CucumberMessage[] = JSON.parse(`[${messageLines.join(',')}]`);

const defects = [
  ...unusedSteps(usage).map((step) => `Unused step definition: ${step}`),
  ...outlinesWithoutExamples(messages).map(
    (outline) => `Scenario Outline without examples, whose table belongs under a list item: ${outline}`
  )
];

process.stdout.write(defects.map((defect) => `${defect}\n`).join(''));
process.exitCode = defects.length === 0 ? 0 : 1;
