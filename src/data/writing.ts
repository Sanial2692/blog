// Centralised writing data — imported by writing.astro and [slug].astro

export interface Post {
  title:       string;
  date:        string;
  readingTime: string;
  href:        string;
}

export interface Section {
  topic:       string;
  slug:        string;
  description: string;
  posts:       Post[];
}

export const sections: Section[] = [
  {
    topic: 'Process', slug: 'process',
    description: 'On how things get made.',
    posts: [
      { title: 'On making things slowly',    date: 'April 2026',   readingTime: '4 min', href: '/writing/process/making-things-slowly'   },
      { title: 'The discipline of finishing', date: 'January 2026', readingTime: '3 min', href: '/writing/process/discipline-of-finishing' },
    ],
  },
  {
    topic: 'Design', slug: 'design',
    description: 'Aesthetics, systems, restraint.',
    posts: [
      { title: 'The aesthetics of restraint', date: 'March 2026',    readingTime: '6 min', href: '/writing/design/aesthetics-of-restraint' },
      { title: 'Generative ornament',         date: 'February 2026', readingTime: '5 min', href: '/writing/design/generative-ornament'     },
    ],
  },
  {
    topic: 'Food', slug: 'food',
    description: 'Eating slowly, thinking about it.',
    posts: [
      { title: 'On eating alone, well', date: 'March 2026', readingTime: '4 min', href: '/writing/food/eating-alone' },
    ],
  },
  {
    topic: 'Music', slug: 'music',
    description: 'Listening as a practice.',
    posts: [
      { title: 'What silence sounds like', date: 'February 2026', readingTime: '5 min', href: '/writing/music/what-silence-sounds-like' },
    ],
  },
];

export const sectionMap: Record<string, Section> =
  Object.fromEntries(sections.map(s => [s.slug, s]));
