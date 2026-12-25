<script lang="ts">
  import { type Closable, closedWhenAsked, NEVER_ASKED, toggleTold } from '#libraries/design/closable';
  import CloseIcon from '#libraries/design/close-icon.svelte';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import type { Filters } from '../../domain/filtered-places';
  import type { TableFilter } from '../../domain/list-filters';
  import { DAY_CHOICES, dayAndHourOf, hourChoicesWith, type MomentChoice, type WallClock } from '../../domain/moments';
  import { dayChoiceOf, filterNameOf, hourOf, momentLabelOf } from './list-filters.presenter';

  type Props = {
    readonly filters: Filters;
    readonly clock: WallClock;
    readonly onToggle: (filter: TableFilter) => void;
    readonly onMoment: (choice: MomentChoice | undefined) => void;
    readonly closable?: Closable;
  };

  const { filters, clock, onToggle, onMoment, closable = NEVER_ASKED }: Props = $props();

  const uid = $props.id();

  const menuId = `${uid}-moments`;

  const QUICK: readonly { readonly choice: MomentChoice; readonly label: () => string }[] = [
    { choice: 'noon', label: m.search_by_type_noon },
    { choice: 'tonight', label: m.search_by_type_tonight },
    { choice: 'tomorrow-night', label: m.search_by_type_tomorrow_night }
  ];

  const chosen = $derived(dayAndHourOf(filters.when));

  const hours = $derived(hourChoicesWith(chosen.minutes));

  const isNow = $derived(filters.when?.kind === 'now');

  const isLater = $derived(filters.when !== undefined && !isNow);

  const menuOf = (): HTMLElement | null => document.querySelector(`#${CSS.escape(menuId)}`);

  const opener = (): HTMLElement | null => document.querySelector(`[popovertarget="${menuId}"]`);

  const toggled = (event: ToggleEvent): void => {
    toggleTold(closable)(event);
    const menu = menuOf();
    if (event.newState === 'open') {
      menu?.querySelector<HTMLElement>('button')?.focus();
    }
  };

  const hidden = (): void => {
    menuOf()?.hidePopover();
    opener()?.focus();
  };

  const quick = (choice: MomentChoice) => (): void => {
    onMoment(choice);
    hidden();
  };

  const atHour = (day: number, minutes: number | undefined): MomentChoice =>
    minutes === undefined ? { day } : { day, minutes };

  const dayChosen = (event: Event & { readonly currentTarget: HTMLSelectElement }): void =>
    onMoment(atHour(event.currentTarget.selectedIndex, chosen.minutes));

  const hourChosen = (event: Event & { readonly currentTarget: HTMLSelectElement }): void =>
    onMoment(atHour(chosen.day, hours[event.currentTarget.selectedIndex - 1]));

  const toggleNow = (): void => onMoment(isNow ? undefined : 'now');
</script>

<fieldset class="filters" aria-label={m.search_by_type_filters()}>
  {#each filters.active as filter (filter)}
    <button
      type="button"
      class="pill on"
      aria-label={m.search_by_type_remove_filter({ nom: filterNameOf(filter) })}
      onclick={(): void => onToggle(filter)}
    >
      {filterNameOf(filter)}
      <CloseIcon />
    </button>
  {/each}
  <button type="button" class={isNow ? 'pill on' : 'pill'} aria-pressed={isNow} onclick={toggleNow}>
    {m.search_by_type_open_now()}
  </button>
  <button type="button" class={isLater ? 'pill on opener' : 'pill opener'} popovertarget={menuId} aria-haspopup="dialog">
    {momentLabelOf(filters.when, clock)}
  </button>
  {#if filters.when !== undefined}
    <button
      type="button"
      class="remove"
      aria-label={m.search_by_type_remove_moment()}
      onclick={(): void => onMoment(undefined)}
    >
      <CloseIcon />
    </button>
  {/if}
  {#each filters.offered as filter (filter)}
    <button type="button" class="pill" aria-pressed="false" onclick={(): void => onToggle(filter)}>
      {filterNameOf(filter)}
    </button>
  {/each}
</fieldset>

<div
  id={menuId}
  class="menu"
  popover="auto"
  role="dialog"
  aria-label={m.search_by_type_moments()}
  tabindex="-1"
  ontoggle={toggled}
  {@attach closedWhenAsked(closable.closings, hidden)}
>
  <div class="quick">
    {#each QUICK as { choice, label } (label)}
      <button type="button" class="quick-pill" onclick={quick(choice)}>{label()}</button>
    {/each}
  </div>
  <div class="when">
    <label>
      <span>{m.search_by_type_day()}</span>
      <select onchange={dayChosen}>
        {#each DAY_CHOICES as day (day)}
          <option selected={day === chosen.day}>{dayChoiceOf(clock, day)}</option>
        {/each}
      </select>
    </label>
    <label>
      <span>{m.search_by_type_hour()}</span>
      <select onchange={hourChosen}>
        <option selected={chosen.minutes === undefined}>{m.search_by_type_all_day()}</option>
        {#each hours as minutes (minutes)}
          <option selected={minutes === chosen.minutes}>{hourOf(minutes)}</option>
        {/each}
      </select>
    </label>
  </div>
</div>

<style>
  .filters {
    display: flex;
    gap: var(--space-2);
    min-inline-size: 0;
    padding: 0 var(--space-4) var(--space-2);
    margin: var(--space-2) 0 2px;
    overflow-x: auto;
    pointer-events: auto;
    scrollbar-width: none;
    border: 0;
  }

  .pill,
  .remove,
  .quick-pill {
    display: inline-flex;
    flex: none;
    gap: var(--space-1);
    align-items: center;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
  }

  .pill {
    block-size: 2.125rem;
    padding: 0 var(--space-3);
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 1.0625rem;
  }

  .pill.on {
    color: var(--text-on-accent);
    background: var(--accent-strong);
    border-color: var(--accent-strong);
  }

  .pill :global(svg) {
    inline-size: 0.875rem;
    block-size: 0.875rem;
  }

  .remove {
    justify-content: center;
    inline-size: 2.125rem;
    block-size: 2.125rem;
    padding: 0;
    color: var(--text-muted);
    background: var(--surface-sunken);
    border: 0;
    border-radius: 50%;
  }

  .remove :global(svg) {
    inline-size: 0.9375rem;
    block-size: 0.9375rem;
  }

  .opener {
    anchor-name: --moment-menu;
  }

  .menu {
    position: fixed;
    inset: auto;
    inset-block-end: calc(anchor(top) + var(--space-2));
    inset-inline-start: var(--space-4);
    box-sizing: border-box;
    inline-size: min(22.5rem, 100vw - 2rem);
    padding: var(--space-3);
    margin: 0;
    position-anchor: --moment-menu;
    position-try-fallbacks: flip-block;
    color: var(--text);
    background: var(--surface);
    border: 0;
    border-radius: var(--radius-m);
    box-shadow: var(--shadow-float);
  }

  .quick {
    display: flex;
    gap: var(--space-2);
    margin-block-end: var(--space-3);
  }

  .quick-pill {
    block-size: 2rem;
    padding: 0 var(--space-3);
    color: var(--accent);
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-full);
  }

  .when {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  label {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-1);
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  select {
    padding: var(--space-2);
    font: inherit;
    font-size: 1rem;
    color: var(--text);
    background: var(--surface-sunken);
    border: 0;
    border-radius: 0.625rem;
  }
</style>
