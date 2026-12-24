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

<section class="panel" aria-label={m.guidance_label()} data-guiding {@attach closedWhenAsked(closings, onFinish)}>
  <div class="now">
    <GuidanceSign sign={view.panel.sign} badge={view.panel.badge} />
    <p aria-live="polite">
      <strong class="distance">{view.panel.distance}</strong>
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
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 35rem;
    overflow: hidden;
    color: rgb(255 255 255);
    pointer-events: auto;
    background: rgb(31 32 35);
    border-radius: 1.5rem;
    box-shadow: var(--shadow-float);
  }

  .now {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-3) var(--space-4);
  }

  p {
    margin: 0;
  }

  .now p {
    display: grid;
    flex: 1;
  }

  .distance {
    font-size: 2.5rem;
    line-height: 1.05;
  }

  .instruction {
    font-size: 1.3125rem;
    line-height: var(--line-height-tight);
  }

  .detail,
  .alert {
    font-size: 1rem;
    color: rgb(214 216 221);
  }

  .alert {
    font-weight: 700;
    color: rgb(255 196 87);
  }

  .next {
    padding: var(--space-2) var(--space-4);
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 1rem;
    white-space: nowrap;
    background: rgb(43 45 49);
  }

  .then {
    font-weight: 700;
  }

  @media (height < 27rem) {
    .panel {
      --lowered-bar: calc(5rem + max(var(--space-4), env(safe-area-inset-bottom)));

      max-block-size: calc(100dvh - max(var(--edge), env(safe-area-inset-top)) - var(--lowered-bar) - var(--space-2));
      overflow-y: auto;
    }

    .now {
      padding-block: var(--space-2);
    }

    .distance {
      font-size: 1.5rem;
    }

    .instruction {
      font-size: var(--font-size-lead);
    }

    .detail,
    .alert {
      font-size: var(--font-size-body);
    }
  }
</style>
