import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

type ShippedLicense = {
  readonly name: string;
  readonly version: string;
  readonly license?: string | undefined;
  readonly text: string;
};

const LIST = '.vite/licenses.json';

const PACKAGE_OF_A_MODULE = /^[^\0].*\/node_modules\/(?:@[^/]+\/)?[^/]+(?=\/)/u;

const LICENSE_FILE = /^(?:licen[cs]e|copying)/iu;

const packagesOf = (modules: readonly string[]): readonly string[] => [
  ...new Set(modules.flatMap((module) => PACKAGE_OF_A_MODULE.exec(module) ?? []))
];

const textIn = async (folder: string, license: string | undefined): Promise<string> => {
  const entries = await readdir(folder, { withFileTypes: true });
  const file = entries.find((entry) => entry.isFile() && LICENSE_FILE.test(entry.name))?.name;
  return readFile(join(folder, file ?? `LICENSES/${license}.txt`), 'utf8');
};

const licenseIn = async (folder: string): Promise<ShippedLicense> => {
  const { name, version, license }: Omit<ShippedLicense, 'text'> = JSON.parse(
    await readFile(join(folder, 'package.json'), 'utf8')
  );
  return { name, version, license, text: await textIn(folder, license) };
};

const listLicenses = async (output: string, modules: readonly string[], besides: readonly string[]): Promise<void> => {
  const licenses = await Promise.all([...packagesOf(modules), ...besides].map(licenseIn));
  const list = join(output, LIST);
  await mkdir(dirname(list), { recursive: true });
  await writeFile(list, JSON.stringify(licenses.toSorted((one, other) => one.name.localeCompare(other.name, 'en'))));
};

const licensesListedIn = async (output: string): Promise<readonly ShippedLicense[]> => {
  const licenses: readonly ShippedLicense[] = JSON.parse(await readFile(join(output, LIST), 'utf8'));
  return licenses;
};

export { licensesListedIn, listLicenses, type ShippedLicense };
