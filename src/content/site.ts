// All visible copy lives here. Everything is factual: no invented clients, numbers or quotes.

import projectData from './projects.json';

export const BASE_TINT = '#ff4a1c';

export interface Project {
  slug: string;
  title: string;
  kind: string;
  year: string;
  /** The colour the 3D letters and the title take while this project is in view. */
  tint: string;
  /** Only featured projects appear on the page. The rest stay in projects.json for later. */
  featured: boolean;
  summary: string;
  links: { label: string; href: string }[];
}

// Edit projects.json to add a project or change what is featured. The type check fails the build if a field is missing.
const allProjects: Project[] = projectData;

export const projects = allProjects.filter((project) => project.featured);

export const links = {
  github: 'https://github.com/tamtrann',
  linkedin: 'https://www.linkedin.com/in/tamtrann/',
  facebook: 'https://www.facebook.com/tamtrannnnn',
  tiktok: 'https://www.tiktok.com/@heytamtran',
};

export const operatingPrinciple = [
  'Everything you build ultimately becomes part of who you are.',
  'You are not doing it only for a company or for someone else.',
  'Do it with everything you have — and take full responsibility for the result.',
];
