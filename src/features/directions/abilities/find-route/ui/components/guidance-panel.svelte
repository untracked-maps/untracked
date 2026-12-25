<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { closedWhenAsked } from '#libraries/design/closable';
  import '#libraries/design/tokens.css';
  import type { GuidanceView } from './guidance.presenter';
  import GuidancePasses from './guidance-passes.svelte';
  import GuidanceSign from './guidance-sign.svelte';
  import GuidanceVoice from './guidance-voice.svelte';

  type Props = {
    readonly view: GuidanceView;
    readonly closings: Observable<unknown>;
    readonly onFinish: () => void;
    readonly onPass: (step: number) => void;
    readonly onReroute: (() => void) | undefined;
    readonly voice: Observable<'none' | 'on' | 'off' | undefined>;
    readonly onVoice: ((on: boolean) => void) | undefined;
  };

  const { view, closings, onFinish, onPass, onReroute, voice, onVoice }: Props = $props();
</script>

<section
  class={['panel', { arrived: view.arrived }]}
  aria-label={m.guidance_label()}
  data-guiding
  {@attach closedWhenAsked(closings, onFinish)}
>
  <div class="now">
    <GuidanceSign sign={view.panel.sign} badge={view.panel.badge} round={view.panel.round} />
    <p aria-live="polite">
      {#if view.panel.distance !== ''}
        <strong class="distance">{view.panel.distance}</strong>
      {/if}
      <span class="instruction">{view.panel.instruction}</span>
      {#if view.panel.detail !== undefined}
        <span class="detail">{view.panel.detail}</span>
      {/if}
      {#if view.panel.alert !== undefined}
        <span class="alert">{view.panel.alert.title}</span>
      {/if}
    </p>
    <GuidanceVoice {voice} {onVoice} />
  </div>
  {#if view.panel.next !== undefined}
    <p class="next"><span class="then">{m.guidance_next()}</span> <span>{view.panel.next}</span></p>
  {/if}
  <GuidancePasses
    current={view.current}
    first={view.first}
    last={view.last}
    arrived={view.arrived}
    off={view.off}
    rerouting={view.rerouting}
    walking={view.walking}
    mode={view.mode}
    {onPass}
    onReroute={(): void => onReroute?.()}
  />
</section>

<style>
  .panel {
    --edge-left: max(var(--edge), env(safe-area-inset-left));
    --edge-right: max(var(--edge), env(safe-area-inset-right));

    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 35rem;
    overflow: hidden;
    color: rgb(255 255 255);
    pointer-events: auto;
    background: rgb(31 32 35);
    border-radius: 1.5rem;
    box-shadow: 0 8px 24px rgb(0 0 0 / 28%);
  }

  .arrived {
    background: rgb(30 122 62);
  }

  .now {
    display: flex;
    gap: 0.875rem;
    align-items: center;
    padding: 1.125rem 1.25rem 1.125rem 0.875rem;
  }

  p {
    margin: 0;
  }

  .now p {
    display: grid;
    flex: 1;
    gap: 3px;
    min-inline-size: 0;
  }

  .distance {
    font-size: 2.5rem;
    font-weight: var(--font-weight-bold);
    font-variant-numeric: tabular-nums;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .instruction,
  .arrived .distance {
    font-size: 1.3125rem;
    font-weight: var(--font-weight-strong);
    line-height: var(--line-height-tight);
    letter-spacing: normal;
  }

  .detail,
  .alert {
    font-size: var(--font-size-body);
    color: rgb(255 255 255 / 78%);
  }

  .arrived .instruction {
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-regular);
    color: rgb(255 255 255 / 90%);
  }

  .alert {
    font-weight: 700;
    color: rgb(255 196 87);
  }

  .next {
    padding: 0.6875rem 1.25rem 0.75rem;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 1rem;
    font-weight: var(--font-weight-strong);
    line-height: 1.25;
    white-space: nowrap;
    background: rgb(43 45 49);
  }

  .then {
    margin-inline-end: 0.25rem;
    font-weight: var(--font-weight-medium);
    color: rgb(255 255 255 / 66%);
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    .panel {
      inline-size: calc(
        100% +
        var(--edge-left) +
        var(--edge-right) -
        max(0.5rem, env(safe-area-inset-left)) -
        max(0.5rem, env(safe-area-inset-right))
      );
      margin-block-start: calc(max(0.5rem, env(safe-area-inset-top)) - max(var(--edge-top), env(safe-area-inset-top)));
      margin-inline-start: calc(max(0.5rem, env(safe-area-inset-left)) - var(--edge-left));
    }
  }

  @media (width < 22.5rem) {
    .now {
      gap: 0.375rem;
      padding-inline: 0.5rem 0.75rem;
    }
  }

  @media (height < 27rem) {
    .panel {
      --lowered-bar: calc(5rem + env(safe-area-inset-bottom));

      max-block-size: calc(100dvh - max(var(--edge), env(safe-area-inset-top)) - var(--lowered-bar) - var(--space-2));
      overflow-y: auto;
    }

    .now {
      padding-block: var(--space-2);
    }

    .distance {
      font-size: 1.5rem;
    }

    .instruction,
    .arrived .distance {
      font-size: var(--font-size-lead);
    }

    .next {
      padding-block: var(--space-2);
    }
  }
</style>
