type ShareTarget = {
  readonly action: string;
  readonly method: 'POST';
  readonly enctype: 'multipart/form-data';
  readonly params: { readonly title: string; readonly text: string; readonly url: string };
};

const FOLDER = 'share/';

const SHARED_TEXT_KEY = 'shared';

const FOLDER_OF_PAGE = /share\/(?=[^/]*$)/u;

const TITLE = 'title';

const TEXT = 'text';

const LINK = 'url';

const SEE_OTHER = 303;

const shareScope = (home: string): string => `${home}${FOLDER}`;

const shareTarget = (home: string, start: string): ShareTarget => ({
  action: `${shareScope(home)}${start.slice(home.length)}`,
  method: 'POST',
  enctype: 'multipart/form-data',
  params: { title: TITLE, text: TEXT, url: LINK }
});

const withoutRepeats = (parts: readonly string[]): readonly string[] => {
  const distinct = [...new Set(parts)];
  return distinct.filter((part) => !distinct.some((other) => other !== part && other.includes(part)));
};

const sharedTextOf = (form: FormData): string =>
  withoutRepeats(
    [TITLE, TEXT, LINK]
      .map((name) => form.get(name))
      .filter((value) => typeof value === 'string')
      .map((value) => value.trim().replaceAll(/\s+/gu, ' '))
  ).join(' ');

const pageSharedWith = (address: string, text: string): string => {
  const page = address.replace(FOLDER_OF_PAGE, '');
  return text === '' ? page : `${page}#${new URLSearchParams({ [SHARED_TEXT_KEY]: text })}`;
};

const answerToShare = async (request: Request): Promise<Response> =>
  Response.redirect(pageSharedWith(request.url, sharedTextOf(await request.formData())), SEE_OTHER);

const sharedTextIn = (fragment: string): string | undefined => new URLSearchParams(fragment).get(SHARED_TEXT_KEY) ?? undefined;

export { answerToShare, SHARED_TEXT_KEY, sharedTextIn, shareScope, shareTarget };
