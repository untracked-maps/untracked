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
  { besides = [], holding = [] }: { readonly besides?: readonly string[]; readonly holding?: readonly string[] } = {}
): Promise<readonly ShippedLicense[]> => {
  const app = await folderWith(files);
  const inApp = (path: string): string => join(app, path);
  await listLicenses(inApp('output'), {
    modules: modules.map(inApp),
    besides: besides.map(inApp),
    holdingTheirDependencies: holding.map(inApp)
  });
  return licensesListedIn(inApp('output'));
};

describe('the list of what ships', () => {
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
    await listLicenses(output, {
      modules: ['\0/app/node_modules/streams/index.js'],
      besides: [],
      holdingTheirDependencies: []
    });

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
      { besides: ['font'] }
    );

    expect(licenses.map(({ name }) => name)).toEqual(['font', 'streams']);
  });

  it('name the dependencies held by the files of a package, but not its types', async () => {
    const licenses = await listed(
      {
        'node_modules/@maps/map/package.json':
          '{"name":"@maps/map","version":"6.0.0","dependencies":{"streams":"^7.0.0","@types/streams":"^7.0.0"}}',
        'node_modules/streams/package.json': STREAMS,
        'node_modules/streams/LICENSE': 'The text'
      },
      [],
      { holding: ['node_modules/@maps/map'] }
    );

    expect(licenses.map(({ name }) => name)).toEqual(['streams']);
  });

  it('name once a version installed twice', async () => {
    const licenses = await listed(
      {
        'one/node_modules/streams/package.json': STREAMS,
        'one/node_modules/streams/LICENSE': 'The text',
        'two/node_modules/streams/package.json': STREAMS,
        'two/node_modules/streams/LICENSE': 'The text'
      },
      ['one/node_modules/streams/index.js', 'two/node_modules/streams/index.js']
    );

    expect(licenses).toHaveLength(1);
  });
});

describe('the texts of the licences', () => {
  it.each(['LICENSE', 'license.md', 'LICENCE.txt', 'COPYING'])('come from the file %s of each package', async (file) => {
    expect(
      await listed({ 'node_modules/streams/package.json': STREAMS, [`node_modules/streams/${file}`]: 'The text' }, [
        'node_modules/streams/index.js'
      ])
    ).toEqual([{ name: 'streams', version: '7.1.0', license: 'MIT', text: 'The text' }]);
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

  it('come from the end of the README when the package has no other text', async () => {
    const licenses = await listed(
      {
        'node_modules/streams/package.json': STREAMS,
        'node_modules/streams/README.md': '# Streams\n\n## License (MIT)\n\nThe text'
      },
      ['node_modules/streams/index.js']
    );

    expect(licenses.map(({ text }) => text)).toEqual(['## License (MIT)\n\nThe text']);
  });

  it('stop the build when a text is missing', async () => {
    await expect(
      listed(
        {
          'node_modules/streams/package.json': STREAMS,
          'node_modules/streams/README.md': '# Streams\nNo licence',
          'node_modules/streams/UNLICENSED.md': 'Not a licence'
        },
        ['node_modules/streams/index.js']
      )
    ).rejects.toThrow('node_modules/streams ships without the text of its licence');
  });
});
