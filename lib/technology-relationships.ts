import { techGroups } from "./portfolio";

const pairings: Record<string, string[]> = {
  HTML5: ["CSS3", "JavaScript", "React.js"],
  CSS3: ["HTML5", "Tailwind CSS"],
  JavaScript: ["HTML5", "TypeScript", "Node.js"],
  TypeScript: ["React.js", "Next.js", "Angular", "Node.js"],
  "React.js": ["HTML5", "TypeScript", "Next.js", "Tailwind CSS"],
  "Next.js": ["React.js", "TypeScript", "Node.js", "Tailwind CSS", "REST APIs", "Vercel"],
  Angular: ["TypeScript", "REST APIs"],
  "Tailwind CSS": ["CSS3", "React.js", "Next.js"],
  "Node.js": ["Express.js", "TypeScript", "MongoDB", "MySQL", "PM2"],
  "Express.js": ["Node.js", "REST APIs", "MongoDB"],
  "REST APIs": ["Express.js", "Next.js", "Angular", "Flutter"],
  MongoDB: ["Node.js", "Express.js"],
  MySQL: ["Node.js", "REST APIs"],
  Git: ["GitHub"],
  GitHub: ["Git", "Vercel"],
  Docker: ["Ubuntu", "Nginx", "Node.js"],
  Ubuntu: ["Docker", "Nginx", "PM2"],
  Nginx: ["Ubuntu", "Docker", "PM2"],
  PM2: ["Node.js", "Ubuntu", "Nginx"],
  Vercel: ["Next.js", "GitHub"],
  Stripe: ["Node.js", "REST APIs"],
  Tipalti: ["REST APIs"],
  Whop: ["REST APIs"],
  SendGrid: ["Node.js", "REST APIs"],
  Firebase: ["Flutter", "React.js"],
  "Google Cloud Storage": ["Node.js", "REST APIs"],
  Flutter: ["Firebase", "REST APIs"],
};

export const technologyLocations = new Map(
  techGroups.flatMap((group, category) =>
    Object.keys(group.tools).map((name, index) => [name, { category, index }] as const),
  ),
);

export function relatedTechnologies(name: string) {
  return pairings[name] ?? [];
}

const uses: Record<string, string> = {
  HTML5: "Page landmarks and accessible forms.",
  CSS3: "Responsive layouts and interaction states.",
  JavaScript: "Client-side interaction and data fetching.",
  TypeScript: "Typed service boundaries and component props.",
  "React.js": "Interactive product screens and reusable controls.",
  "Next.js": "Public sites, routed applications and server-rendered pages.",
  Angular: "Structured applications with forms and routed views.",
  "Tailwind CSS": "Responsive UI patterns and design tokens.",
  "Node.js": "API services, background jobs and integration handlers.",
  "Express.js": "HTTP middleware, routing and request validation.",
  "REST APIs": "Exchanging resources between a frontend and backend services.",
  MongoDB: "Flexible records with changing document fields.",
  MySQL: "Related data, joins and transactional updates.",
  Git: "Branching, reviewing changes and restoring revisions.",
  GitHub: "Shared repositories, pull requests and continuous integration.",
  Docker: "Repeatable development and deployment environments.",
  Ubuntu: "Hosting and maintaining application services.",
  Nginx: "Proxying HTTP traffic and serving static files.",
  PM2: "Keeping Node.js processes running and monitoring restarts.",
  Vercel: "Preview and production deployments for web applications.",
  Stripe: "Checkout and payment status updates.",
  Tipalti: "Payee onboarding, payouts and reconciliation.",
  Whop: "Hosted checkout and payment confirmation.",
  SendGrid: "Sending transactional email and delivery notifications.",
  Firebase: "Application authentication, notifications and managed data.",
  "Google Cloud Storage": "Storing and retrieving application files.",
  Flutter: "Building mobile interfaces from a shared codebase.",
};

export const technologyUse = (name: string) => uses[name];

export const technologyProjects: Record<string, { label: string; href: string }> = {
  Tipalti: { label: "BEIGE AI", href: "/projects/beige-ai" },
  Whop: { label: "BEIGE AI", href: "/projects/beige-ai" },
  "Next.js": { label: "This portfolio", href: "/#top" },
  "React.js": { label: "This portfolio", href: "/#top" },
  TypeScript: { label: "This portfolio", href: "/#top" },
  "Tailwind CSS": { label: "This portfolio", href: "/#top" },
};
