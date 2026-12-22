const APP_STARTED = 'started';

const RECOVER_BEFORE_START: string = `addEventListener('error', ({ target: { rel, href } }) => {
  const state = document.documentElement.dataset;
  if (rel !== 'modulepreload' || '${APP_STARTED}' in state || 'recovering' in state) return;
  state.recovering = '';
  const file = href.split('/').pop();
  const askAgain = () => fetch(location.pathname, { cache: 'reload' })
    .then((answer) => (answer.ok ? answer.text() : file), () => file)
    .then((page) => (page.includes(file) ? setTimeout(askAgain, 10000) : location.reload()));
  askAgain();
}, true);`;

export { APP_STARTED, RECOVER_BEFORE_START };
