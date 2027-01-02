import { readFileSync } from 'node:fs';
import { text } from 'node:stream/consumers';
import { parse } from 'yaml';
import { type InstalledLicense, type LicenseList, licenseRefusals } from './refusals';

const [allowListFile = '.github/dependency-review.yml', exceptionsFile = '.github/license-exceptions.json'] =
  process.argv.slice(2);

const list: LicenseList = JSON.parse(await text(process.stdin));

const { 'allow-licenses': allowed }: { readonly 'allow-licenses': readonly string[] } = parse(
  readFileSync(allowListFile, 'utf8')
);

const exceptions: readonly InstalledLicense[] = JSON.parse(readFileSync(exceptionsFile, 'utf8'));

const refusals = licenseRefusals(list, allowed, exceptions);

process.stdout.write(refusals.map((refusal) => `${refusal}\n`).join(''));
process.exitCode = refusals.length === 0 ? 0 : 1;
