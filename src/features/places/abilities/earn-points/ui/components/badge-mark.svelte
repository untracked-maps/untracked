<script lang="ts" module>
  import type { Badge } from '../../domain/badges';

  type Drawing = {
    readonly disc: string;
    readonly ink: string;
    readonly strokes: readonly string[];
    readonly fills: readonly string[];
  };

  const DRAWINGS: Readonly<Record<Badge, Drawing>> = {
    guardian: {
      disc: '#fdf0d3',
      ink: '#9a6a00',
      strokes: ['M11.5 24a12.5 12.5 0 1 0 25 0a12.5 12.5 0 1 0 -25 0', 'M24 16.5V24l5 3'],
      fills: []
    },
    sentinel: {
      disc: '#fbe1e1',
      ink: '#b42b2b',
      strokes: ['M13 21.5a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0', 'm27.8 27.8 8 8', 'M21.5 17.5v4.5M21.5 25v.3'],
      fills: []
    },
    cartographer: {
      disc: '#dff1f1',
      ink: '#1f6f73',
      strokes: ['m10 15 9-3.5 10 3.5 9-3.5v21.5l-9 3.5-10-3.5-9 3.5z', 'M19 11.5V33M29 15v21.5'],
      fills: []
    },
    gourmet: {
      disc: '#fde4d6',
      ink: '#b9502a',
      strokes: [
        'M15.5 25a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0',
        'M19.5 25a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0',
        'M11 14v6.5a2.2 2.2 0 0 0 4.4 0V14M13.2 14v22',
        'M36.5 14c-2.6 1.6-3.2 5.4-3.2 9.5h3.2V36'
      ],
      fills: []
    },
    explorer: {
      disc: '#dce7fb',
      ink: '#2a5bd7',
      strokes: ['M12 24a12 12 0 1 0 24 0a12 12 0 1 0 -24 0', 'M24 9.5v3M24 35.5v3M9.5 24h3M35.5 24h3'],
      fills: ['m28.8 19.2-3.2 6.4-6.4 3.2 3.2-6.4z']
    },
    neighbourhood: {
      disc: '#dcf1e3',
      ink: '#2a7a4b',
      strokes: ['M9 36V24l7-6 7 6v12M23 36V20l8-6 8 6v16M7 36h34', 'M14 36v-5h4v5M29 25h4M29 30h4'],
      fills: []
    },
    culture: {
      disc: '#ebe5fb',
      ink: '#6a46c8',
      strokes: ['M10 19 24 11l14 8zM11 36h26M10 39h28', 'M14 22v11M21 22v11M27 22v11M34 22v11'],
      fills: []
    },
    coffee: {
      disc: '#f2e6d8',
      ink: '#87582a',
      strokes: [
        'M12 21h20v7a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z',
        'M32 23.5h2.5a3.5 3.5 0 0 1 0 7H31',
        'M18 11c-1.5 2 1.5 3.5 0 5.5M24 10c-1.5 2 1.5 3.5 0 5.5'
      ],
      fills: []
    },
    night: {
      disc: '#e2e5f3',
      ink: '#34437f',
      strokes: [
        'M30.5 32.5A11 11 0 0 1 22 13a11 11 0 1 0 13.5 15.6 11 11 0 0 1-5 3.9z',
        'M32 12.5v4M30 14.5h4M37 19.5v2.6M35.7 20.8h2.6'
      ],
      fills: []
    }
  };
</script>

<script lang="ts">
  type Props = {
    readonly badge: Badge;
    readonly earned: boolean;
  };

  const { badge, earned }: Props = $props();

  const drawing = $derived(DRAWINGS[badge]);
</script>

<svg class={['mark', { earned }]} viewBox="0 0 48 48" aria-hidden="true">
  <circle cx="24" cy="24" r="23" fill={earned ? drawing.disc : 'var(--surface-sunken)'} />
  <g
    fill="none"
    stroke={earned ? drawing.ink : 'var(--text-muted)'}
    stroke-width="2.4"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    {#each drawing.strokes as stroke, index (index)}
      <path d={stroke} />
    {/each}
    {#each drawing.fills as fill, index (index)}
      <path d={fill} fill={earned ? drawing.ink : 'var(--text-muted)'} />
    {/each}
  </g>
</svg>

<style>
  .mark {
    inline-size: 3rem;
    block-size: 3rem;
    opacity: 0.55;
  }

  .earned {
    opacity: 1;
  }
</style>
