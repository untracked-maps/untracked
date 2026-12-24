type WithFragment = Pick<URL, 'hash'>;

type LinkClick = { readonly currentTarget: WithFragment };

const keepFragment =
  (page: Readonly<WithFragment>, kept: boolean) =>
  ({ currentTarget }: LinkClick): void => {
    if (kept) {
      currentTarget.hash = page.hash;
    }
  };

export { keepFragment };
