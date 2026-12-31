import satisfies from 'spdx-satisfies';

type InstalledLicense = {
  readonly name: string;
  readonly version: string;
  readonly license: string;
};

type ListedPackage = {
  readonly name: string;
  readonly versions: readonly string[];
  readonly license: string;
};

type LicenseList = Readonly<Record<string, readonly ListedPackage[]>>;

const installedIn = (list: LicenseList): readonly InstalledLicense[] =>
  Object.values(list)
    .flat()
    .flatMap(({ name, versions, license }) => versions.map((version) => ({ name, version, license })));

const isAllowed = (license: string, allowed: readonly string[]): boolean => {
  try {
    return satisfies(license, allowed);
  } catch {
    return false;
  }
};

const sameAs =
  (one: InstalledLicense) =>
  (other: InstalledLicense): boolean =>
    one.name === other.name && one.version === other.version && one.license === other.license;

const describeInstalled = ({ name, version, license }: InstalledLicense): string => `${name}@${version} under ${license}`;

const licenseRefusals = (
  list: LicenseList,
  allowed: readonly string[],
  exceptions: readonly InstalledLicense[]
): readonly string[] =>
  installedIn(list)
    .filter(({ license }) => !isAllowed(license, allowed))
    .filter((installed) => !exceptions.some(sameAs(installed)))
    .map((installed) => `${describeInstalled(installed)}: a licence outside the allow-list, without an exception`);

export { type InstalledLicense, type LicenseList, licenseRefusals };
