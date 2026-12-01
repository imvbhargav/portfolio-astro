<script lang="ts">
  import { onMount } from 'svelte';
  import type { Project } from '../data/projects';

  let { projects, labels }: {
    projects: Project[];
    labels: { technologies: string; source: string; live: string };
  } = $props();
  let root: HTMLDivElement;
  let expanded: HTMLDetailsElement | null = null;
  const animations = new Map<HTMLDetailsElement, Animation>();

  onMount(() => {
    expanded = root.querySelector('.project-entry[open]');
    for (const entry of root.querySelectorAll('details.project-entry')) {
      // Server-rendered entries use the native accordion until hydration.
      entry.removeAttribute('name');
    }

    window.addEventListener('hashchange', openLinkedProject);
    openLinkedProject();

    return () => {
      window.removeEventListener('hashchange', openLinkedProject);
      for (const animation of animations.values()) animation.cancel();
      animations.clear();
    };
  });

  function toggle(event: MouseEvent) {
    const entry = (event.currentTarget as HTMLElement).parentElement;
    if (event.defaultPrevented || !(entry instanceof HTMLDetailsElement)) return;
    event.preventDefault();
    show(entry === expanded ? null : entry);
  }

  function show(next: HTMLDetailsElement | null, animate = true) {
    const previous = expanded;
    if (previous === next) return;

    expanded = next;
    if (previous) setOpen(previous, false, animate);
    if (next) setOpen(next, true, animate);
  }

  function setOpen(entry: HTMLDetailsElement, open: boolean, animate: boolean) {
    const panel = entry.querySelector<HTMLElement>('.project-panel');
    if (!panel) return;
    const active = animations.get(entry);

    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches || !panel.animate) {
      active?.cancel();
      animations.delete(entry);
      entry.open = open;
      panel.inert = !open;
      entry.removeAttribute('data-closing');
      return;
    }

    const startHeight = entry.open ? panel.getBoundingClientRect().height : 0;
    const startOpacity = entry.open ? Number(getComputedStyle(panel).opacity) : 0;
    active?.cancel();
    entry.open = true;
    panel.inert = !open;
    entry.toggleAttribute('data-closing', !open);

    const endHeight = open ? panel.scrollHeight : 0;
    const animation = panel.animate([
      { height: `${startHeight}px`, opacity: startOpacity },
      { height: `${endHeight}px`, opacity: open ? 1 : 0 }
    ], {
      duration: open ? 310 : 240,
      easing: 'cubic-bezier(.22,.72,.2,1)',
      fill: 'both'
    });

    animations.set(entry, animation);
    animation.onfinish = () => {
      if (animations.get(entry) !== animation) return;
      entry.open = open;
      entry.removeAttribute('data-closing');
      animations.delete(entry);
      animation.cancel();
    };
  }

  function openLinkedProject() {
    const project = [...root.querySelectorAll('.project')].find(({ id }) => location.hash === '#' + id);
    const entry = project?.querySelector<HTMLDetailsElement>('.project-entry');
    if (!entry) return;

    show(entry, false);
    project?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
</script>

<div class="project-list" bind:this={root}>
  {#each projects as project, index (project.slug)}
    <article class="project" id={project.slug} data-tone={project.tone} data-featured={project.featured ? '' : undefined}>
      <details class="project-entry" name="work-projects" open={index === 0}>
        <summary onclickcapture={toggle}>
          {#if project.image}
            <span class="project-media">
              <img src={project.image.src} alt={project.image.alt} loading="lazy" decoding="async" />
            </span>
          {:else}
            <span class="project-media" aria-hidden="true"></span>
          {/if}
          <span class="project-heading">
            <span class="project-category">{project.category}</span>
            <span class="project-name">{project.name}</span>
          </span>
          <span class="project-toggle" aria-hidden="true"></span>
        </summary>
        <div class="project-panel">
          <div class="project-copy">
            <div class="project-story">
              {@html project.storyHtml}
            </div>
            {#if project.stack?.length}
              <ul class="tags" aria-label={labels.technologies}>
                {#each project.stack as technology}
                  <li>{technology}</li>
                {/each}
              </ul>
            {/if}
            {#if project.source || project.live}
              <div class="project-links">
                {#if project.source}
                  <a class="text-link" href={project.source} aria-label={`${labels.source} for ${project.name}`}>{labels.source} <span aria-hidden="true">↗</span></a>
                {/if}
                {#if project.live}
                  <a class="text-link" href={project.live} aria-label={`${labels.live} for ${project.name}`}>{labels.live} <span aria-hidden="true">↗</span></a>
                {/if}
              </div>
            {/if}
          </div>
        </div>
      </details>
    </article>
  {/each}
</div>
