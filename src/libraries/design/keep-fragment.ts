type WithFragment = Pick<URL, 'hash'>;

type LinkClick = { readonly currentTarget: WithFragment };

const keepFragment =
  (page: Readonly<WithFragment>) =>
  ({ currentTarget }: LinkClick): void => {
    currentTarget.hash = page.hash;
  };

export { keepFragment };
