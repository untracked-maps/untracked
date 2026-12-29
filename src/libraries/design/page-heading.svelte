<script lang="ts">
  import './tokens.css';

  type Props = {
    readonly title: string;
    readonly backHref: string;
    readonly backLabel: string;
  };

  const { title, backHref, backLabel }: Props = $props();
</script>

<a href={backHref}>{backLabel}</a>
<h1>{title}</h1>

<style>
  a {
    gap: var(--space-1);
    min-block-size: 2.75rem;
    text-decoration: none;
  }

  a::before {
    content: "‹" / "";
  }

  h1 {
    margin-block: 0.375rem 1.25rem;
    font-size: 1.75rem;
    font-weight: var(--font-weight-bold);
  }
</style>
