import { mkdir, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

type ShippedLicense = {
  readonly name: string;
  readonly version: string;
  readonly license?: string | undefined;
  readonly text: string;
};

type Shipped = {
  readonly modules: readonly string[];
  readonly besides: readonly string[];
  readonly holdingTheirDependencies: readonly string[];
};

const LIST = '.vite/licenses.json';

const PACKAGE_OF_A_MODULE = /^[^\0].*\/node_modules\/(?:@[^/]+\/)?[^/]+(?=\/)/u;

const LICENSE_FILE = /^(?:licen[cs]e|copying)/iu;

const LICENSE_IN_A_README = /#+ licen[cs]e.*/isu;

const TYPES_ALONE = '@types/';

const readText = async (...path: readonly string[]): Promise<string> => readFile(join(...path), 'utf8');

const packagesOf = (modules: readonly string[]): readonly string[] =>
  modules.flatMap((module) => PACKAGE_OF_A_MODULE.exec(module) ?? []);

const dependenciesOf = async (folder: string): Promise<readonly string[]> => {
  const { name, dependencies }: { readonly name: string; readonly dependencies: Readonly<Record<string, string>> } = JSON.parse(
    await readText(folder, 'package.json')
  );
  const installed = (await realpath(folder)).slice(0, -name.length);
  return Object.keys(dependencies)
    .filter((dependency) => !dependency.startsWith(TYPES_ALONE))
    .map((dependency) => join(installed, dependency));
};

const textInReadme = async (folder: string): Promise<string> => {
  const [text] = LICENSE_IN_A_README.exec(await readText(folder, 'README.md')) ?? [];
  if (text === undefined) {
    throw new Error(`${folder} ships without the text of its licence`);
  }
  return text;
};

const textIn = async (folder: string, license: string | undefined): Promise<string> => {
  const entries = await readdir(folder, { withFileTypes: true });
  const file = entries.find((entry) => entry.isFile() && LICENSE_FILE.test(entry.name))?.name;
  return readText(folder, file ?? `LICENSES/${license}.txt`).catch(() => textInReadme(folder));
};

const licenseIn = async (folder: string): Promise<ShippedLicense> => {
  const { name, version, license }: Omit<ShippedLicense, 'text'> = JSON.parse(await readText(folder, 'package.json'));
  return { name, version, license, text: await textIn(folder, license) };
};

const onceEach = (licenses: readonly ShippedLicense[]): readonly ShippedLicense[] => [
  ...new Map(licenses.map((license) => [`${license.name} ${license.version}`, license])).values()
];

const listLicenses = async (output: string, shipped: Shipped): Promise<void> => {
  const held = await Promise.all(shipped.holdingTheirDependencies.map(dependenciesOf));
  const folders = new Set([...packagesOf(shipped.modules), ...shipped.besides, ...held.flat()]);
  const licenses = onceEach(await Promise.all([...folders].map(licenseIn)));
  const list = join(output, LIST);
  await mkdir(dirname(list), { recursive: true });
  await writeFile(list, JSON.stringify(licenses.toSorted((one, other) => one.name.localeCompare(other.name, 'en'))));
};

const licensesListedIn = async (output: string): Promise<readonly ShippedLicense[]> => {
  const licenses: readonly ShippedLicense[] = JSON.parse(await readText(output, LIST));
  return licenses;
};

export { licensesListedIn, listLicenses, type ShippedLicense };
