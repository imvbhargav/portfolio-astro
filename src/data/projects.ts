import type { MarkdownInstance } from 'astro';
import work from './work.json';

interface ProjectFields {
  name: string;
  category: string;
  order?: number;
  repo?: string;
  source?: string;
  stack?: string[];
  image?: { src: string; alt: string };
  live?: string;
  tone?: string;
  featured?: boolean;
}

export interface Project extends ProjectFields {
  slug: string;
  storyHtml: string;
}

const entries = import.meta.glob<MarkdownInstance<ProjectFields>>('../content/projects/*.md', { eager: true });

export async function loadProjects(): Promise<Project[]> {
  const projects = await Promise.all(Object.entries(entries).map(async ([path, entry]) => {
    const { repo, source, ...fields } = entry.frontmatter;
    return {
      ...fields,
      source: source ?? (repo ? `${work.githubProfile.replace(/\/$/, '')}/${repo}` : undefined),
      slug: path.slice(path.lastIndexOf('/') + 1, -3),
      storyHtml: await entry.compiledContent()
    };
  }));

  return projects.sort((first, second) =>
    (first.order ?? Number.MAX_SAFE_INTEGER) - (second.order ?? Number.MAX_SAFE_INTEGER) ||
    first.slug.localeCompare(second.slug)
  );
}
