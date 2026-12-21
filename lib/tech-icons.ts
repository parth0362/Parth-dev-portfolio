import {
  siAngular,
  siCss,
  siDocker,
  siExpress,
  siFirebase,
  siFlutter,
  siGit,
  siGithub,
  siGooglecloud,
  siHtml5,
  siJavascript,
  siMongodb,
  siMysql,
  siNextdotjs,
  siNginx,
  siNodedotjs,
  siPm2,
  siReact,
  siStripe,
  siTailwindcss,
  siTypescript,
  siUbuntu,
  siVercel,
} from "simple-icons";
import type { SimpleIcon } from "simple-icons";

export const techIcons: Partial<Record<string, SimpleIcon>> = {
  HTML5: siHtml5,
  CSS3: siCss,
  JavaScript: siJavascript,
  TypeScript: siTypescript,
  "React.js": siReact,
  "Next.js": siNextdotjs,
  Angular: siAngular,
  "Tailwind CSS": siTailwindcss,
  "Node.js": siNodedotjs,
  "Express.js": siExpress,
  MongoDB: siMongodb,
  MySQL: siMysql,
  Git: siGit,
  GitHub: siGithub,
  Docker: siDocker,
  Ubuntu: siUbuntu,
  Nginx: siNginx,
  PM2: siPm2,
  Vercel: siVercel,
  Stripe: siStripe,
  Firebase: siFirebase,
  "Google Cloud Storage": siGooglecloud,
  Flutter: siFlutter,
};

export function techColor(name: string) {
  return "#" + (techIcons[name]?.hex ?? "dfb37d");
}

export function techBadge(name: string) {
  const hex = techIcons[name]?.hex;
  if (!hex) return null;
  const red = Number.parseInt(hex.slice(0, 2), 16);
  const green = Number.parseInt(hex.slice(2, 4), 16);
  const blue = Number.parseInt(hex.slice(4, 6), 16);
  return 0.213 * red + 0.715 * green + 0.072 * blue < 82 ? "#f1ece2" : null;
}
