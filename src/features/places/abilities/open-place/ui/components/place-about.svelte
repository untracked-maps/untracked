<script lang="ts">
  import { BehaviorSubject, Subject, startWith } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import '#libraries/design/sheet-section.css';
  import '#libraries/design/tokens.css';
  import type { SheetPlace } from '../../domain/open-place';
  import { textOf } from '../../domain/place-text';
  import { aboutCut } from './place-about.presenter';

  type Props = {
    readonly place: SheetPlace;
    readonly locale?: string;
  };

  const { place, locale = getLocale() }: Props = $props();

  const uid = $props.id();

  const about = $derived(textOf(place.tags, locale));

  const asked = new Subject<string>();

  const whole = asked.pipe(startWith(undefined));

  const cut = $derived(aboutCut(about, place.id, $whole));

  const overflowing = new BehaviorSubject(false);

  const measured =
    (_: string | undefined) =>
    (text: HTMLElement): (() => void) => {
      const observer = new ResizeObserver(() => overflowing.next(text.scrollHeight > text.clientHeight));
      observer.observe(text);
      return (): void => observer.disconnect();
    };

  const focusedOnceWhole = (text: HTMLElement): void => {
    asked.subscribe(() => text.focus());
  };
</script>

{#if about !== undefined}
  <section class="sheet-section" aria-labelledby="{uid}-about">
    <h3 id="{uid}-about">{m.place_sheet_about()}</h3>
    <p {@attach focusedOnceWhole} {@attach measured(about.text)} class={cut ? 'cut' : undefined} tabindex="-1">{about.text}</p>
    {#if cut && $overflowing}
      <button type="button" onclick={(): void => asked.next(place.id)}>{m.place_sheet_about_more()}</button>
    {/if}
  </section>
{/if}

<style>
  .sheet-section {
    margin-block-start: 1.125rem;
  }

  h3 {
    margin-block-end: 0.375rem;
  }

  p {
    margin: 0;
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
    color: var(--text);
    text-wrap: pretty;
  }

  p:focus {
    outline: none;
  }

  .cut {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    overflow: hidden;
    -webkit-line-clamp: 4;
    line-clamp: 4;
  }

  button {
    min-block-size: 1.5rem;
    padding: var(--space-1) 0;
    margin-block-start: 0.125rem;
    font: inherit;
    font-size: 1rem;
    font-weight: var(--font-weight-bold);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }
</style>
