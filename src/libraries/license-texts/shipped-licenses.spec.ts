import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { licensesListedIn, listLicenses, type ShippedLicense } from './shipped-licenses';

const STREAMS = '{"name":"streams","version":"7.1.0","license":"MIT","main":"index.js"}';

const folderWith = async (files: Readonly<Record<string, string>>): Promise<string> => {
  const folder = await mkdtemp(join(tmpdir(), 'app-'));
  await Promise.all(
    Object.entries(files).map(async ([name, text]) => {
      await mkdir(dirname(join(folder, name)), { recursive: true });
      await writeFile(join(folder, name), text);
    })
  );
  return folder;
};

const listed = async (
  files: Readonly<Record<string, string>>,
  modules: readonly string[],
  besides: readonly string[] = []
): Promise<readonly ShippedLicense[]> => {
  const app = await folderWith(files);
  const inApp = (path: string): string => join(app, path);
  await listLicenses(inApp('output'), modules.map(inApp), besides.map(inApp));
  return licensesListedIn(inApp('output'));
};

describe('the licences of what ships', () => {
  it.each(['LICENSE', 'license.md', 'LICENCE.txt', 'COPYING'])('come from the file %s of each package', async (file) => {
    expect(
      await listed({ 'node_modules/streams/package.json': STREAMS, [`node_modules/streams/${file}`]: 'The text' }, [
        'node_modules/streams/index.js'
      ])
    ).toEqual([{ name: 'streams', version: '7.1.0', license: 'MIT', text: 'The text' }]);
  });

  it('name once a package of several modules', async () => {
    expect(
      await listed({ 'node_modules/streams/package.json': STREAMS, 'node_modules/streams/LICENSE': 'The text' }, [
        'node_modules/streams/index.js',
        'node_modules/streams/lib/flow.js'
      ])
    ).toHaveLength(1);
  });

  it('name the package that holds the module, however deep it is installed', async () => {
    const folder = 'node_modules/.pnpm/set@1.0.0/node_modules/@icons/set';

    expect(
      await listed(
        { [`${folder}/package.json`]: '{"name":"@icons/set","version":"1.0.0"}', [`${folder}/LICENSE`]: 'The text' },
        [`${folder}/bold/one.svg?raw`]
      )
    ).toStrictEqual([{ name: '@icons/set', version: '1.0.0', text: 'The text' }]);
  });

  it('leave out the code of the app', async () => {
    expect(await listed({}, ['src/map.ts'])).toEqual([]);
  });

  it('leave out the modules that a tool makes up', async () => {
    const output = await folderWith({});
    await listLicenses(output, ['\0/app/node_modules/streams/index.js'], []);

    expect(await licensesListedIn(output)).toEqual([]);
  });

  it('come with what ships beside the modules, in the order of the names', async () => {
    const licenses = await listed(
      {
        'node_modules/streams/package.json': STREAMS,
        'node_modules/streams/LICENSE': 'Of the streams',
        'font/package.json': '{"name":"font","version":"4.1.0"}',
        'font/LICENSE': 'Of the font'
      },
      ['node_modules/streams/index.js'],
      ['font']
    );

    expect(licenses.map(({ name }) => name)).toEqual(['font', 'streams']);
  });

  it('come from the folder of the REUSE standard, by the identifier of the package', async () => {
    const licenses = await listed(
      {
        'node_modules/streams/package.json': STREAMS,
        'node_modules/streams/LICENSES/CC0-1.0.txt': 'Of the data',
        'node_modules/streams/LICENSES/MIT.txt': 'Of the code'
      },
      ['node_modules/streams/index.js']
    );

    expect(licenses.map(({ text }) => text)).toEqual(['Of the code']);
  });

  it('stop the build when a text is missing', async () => {
    await expect(
      listed({ 'node_modules/streams/package.json': STREAMS, 'node_modules/streams/UNLICENSED.md': 'Not a licence' }, [
        'node_modules/streams/index.js'
      ])
    ).rejects.toThrow('MIT.txt');
  });
});
