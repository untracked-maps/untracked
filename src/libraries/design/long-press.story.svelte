<script lang="ts">
  import { longPress } from './long-press';

  const told: string[] = $state([]);

  const pressed = (): void => {
    told.push('pressed');
  };

  const vibrated = (milliseconds: number): void => {
    told.push(`vibrated ${milliseconds} ms`);
  };
</script>

<p {@attach longPress({ onPress: pressed, vibrate: vibrated })}>Hold me</p>
<output>{told.join(', ')}</output>
