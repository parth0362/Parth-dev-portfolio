const whatsappNumber = "919510300945";
const whatsappInquiry =
  "Hello Parth! I came across your developer portfolio and would like to discuss a project or professional opportunity. Please let me know when you're available to connect. Thank you!";

export function whatsappLink(message: string) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const personal = {
  name: "Parth Panchal",
  title: "Full-Stack Developer",
  location: "Ahmedabad, Gujarat, India",
  email: "parthpanchal.tech@gmail.com",
  phone: "+91 9510300945",
  telephone: `+${whatsappNumber}`,
  whatsapp: whatsappLink(whatsappInquiry),
  github: "https://github.com/parth0362",
  linkedin: "https://www.linkedin.com/in/parth-panchal-542b15310/",
} as const;

export const experience = [
  {
    id: "shambhavi",
    company: "Shambhavi Technovation",
    designation: "MERN Stack Developer",
    status: "Present",
    summary:
      "I build MERN applications, from responsive interfaces to backend APIs and database integrations.",
    areas: ["MERN stack", "Frontend development", "Backend APIs", "Database integration"],
    project: "ayumanager-pro",
    projectName: "AyuManager Pro",
    projectContext:
      "I’m a Developer & Product Owner for AyuManager Pro, a Shambhavi Technovation product.",
  },
  {
    id: "revurge",
    company: "Revurge",
    designation: "Full-Stack Developer",
    status: "Present",
    website: "https://revurge.com/",
    summary:
      "I work on frontend and backend development for BEIGE AI, including payment integrations, analytics and workflow automation.",
    areas: ["Full-stack development", "Payment integrations", "Analytics", "Workflow automation"],
    project: "beige-ai",
    projectName: "BEIGE AI",
    projectContext: "My work on BEIGE AI supports creative production and project operations.",
  },
] as const;

export type Project = {
  slug: string;
  name: string;
  card: string;
  category: string;
  industry: string;
  role: string;
  organization?: (typeof experience)[number]["id"];
  url: string;
  domain: string;
  tone: string;
  summary: string;
  problem: string;
  built: string;
  brief: string;
  focus: string[];
  publicFeatures: string[];
  screenshot?: { src: string; alt: string; caption: string };
};

export const projects: Project[] = [
  {
    slug: "beige-ai",
    name: "BEIGE AI",
    card: "BEIGE AI",
    category: "Production management & workflows",
    industry: "Creative production",
    role: "Full-Stack Developer",
    organization: "revurge",
    url: "https://beige.app/",
    domain: "beige.app",
    tone: "clay",
    screenshot: {
      src: "/projects/beige-ai.webp",
      alt: "Public Beige AI homepage for creative production services",
      caption: "BEIGE AI public homepage",
    },
    summary:
      "A platform that supports creative production, project management and day-to-day operations.",
    problem:
      "Creative production spans sales, shoot coordination, editing and delivery, where each handoff changes who needs to act and what information they need.",
    built:
      "Frontend interfaces and backend services connecting leads and quotes, shoot management, editor workflows, client file management, project messaging and payment integrations.",
    brief:
      "Creative production spans sales, shoot coordination, editing and delivery. At Revurge, my work on BEIGE AI connects these workflows across frontend interfaces and backend services, from leads and quotes to the files and conversations associated with a project.",
    publicFeatures: [
      "Videography and photography booking",
      "AI-assisted editing",
      "Creative work and production use cases",
    ],
    focus: [
      "Leads and quotes workflows",
      "Shoot management and analytics",
      "Editor workflows and client file management",
      "Project messaging and role-based permissions",
      "Payment integrations with Tipalti and Whop, and workflow automation",
    ],
  },
  {
    slug: "ayurved-college-management",
    name: "Ayurved College Management System",
    card: "Ayurved College",
    category: "Educational ERP",
    industry: "Higher education",
    role: "Developer",
    url: "https://apm.nextgengurukul.com/",
    domain: "apm.nextgengurukul.com",
    tone: "sage",
    screenshot: {
      src: "/projects/ayurved-college-management.webp",
      alt: "Public sign-in page for Ayurved Mahavidyalaya and Seth R. V. Ayurved Hospital",
      caption: "Public sign-in screen",
    },
    summary:
      "A college management system that supports academic and administrative workflows at an Ayurvedic educational institution.",
    problem:
      "Academic teams and administrators need a shared system for coordinating work across department boundaries.",
    built:
      "College management software supporting academic and administrative workflows with role-oriented sign-in entry points.",
    brief:
      "Academic teams and administrators need a shared system for coordinating their work. This project brings academic planning and day-to-day administration into a dedicated college management platform.",
    publicFeatures: [
      "Dedicated sign-in for administrators, faculty and students",
      "Separate access for office and library staff",
    ],
    focus: ["Academic and administrative workflows", "College management software development"],
  },
  {
    slug: "ayumanager-pro",
    name: "AyuManager Pro",
    card: "AyuManager Pro",
    category: "Healthcare management software",
    industry: "Healthcare",
    role: "Developer & Product Owner",
    organization: "shambhavi",
    url: "https://www.ayumanagerpro.com/",
    domain: "ayumanagerpro.com",
    tone: "clinic",
    screenshot: {
      src: "/projects/ayumanager-pro.webp",
      alt: "Public AyuManager Pro homepage introducing its Ayurveda clinic software",
      caption: "AyuManager Pro public homepage",
    },
    summary:
      "Healthcare management software built around the clinical and administrative workflows of Ayurveda clinics and hospitals.",
    problem:
      "Clinic staff juggle appointments, care records, therapy schedules and billing, each with its own pace and staff responsibilities.",
    built:
      "Software development and product ownership spanning application functionality, workflow improvements and user experience for Ayurvedic clinics and hospitals.",
    brief:
      "Clinic staff juggle appointments, care records, therapy schedules and billing. AyuManager Pro is a product of Shambhavi Technovation, where I combine software development and product ownership to translate user needs and operational requirements into product improvements.",
    publicFeatures: [
      "OPD appointments and electronic case papers",
      "Panchakarma plans and therapy scheduling",
      "Pharmacy inventory, billing and reports",
    ],
    focus: [
      "Software development and product ownership",
      "Feature planning and requirements analysis",
      "Clinical and administrative workflow improvements",
      "Application functionality and user experience",
    ],
  },
  {
    slug: "shreeji-furniture",
    name: "Shreeji Furniture",
    card: "Shreeji Furniture",
    category: "Website · Meta Ads · Creative Design",
    industry: "Furniture and interiors",
    role: "Website Development & Digital Growth",
    url: "https://shreeji-furniture-xi.vercel.app/",
    domain: "shreeji-furniture-xi.vercel.app",
    tone: "umber",
    screenshot: {
      src: "/projects/shreeji-furniture.webp",
      alt: "Public Shreeji Furniture homepage with an interior photograph and services introduction",
      caption: "Shreeji Furniture public homepage",
    },
    summary:
      "For my father’s furniture and interior contracting business in Ahmedabad, I built the website, designed bilingual advertising creatives and managed Meta campaigns that generated customer inquiries and contributed revenue.",
    problem:
      "The business needed a place for homeowners in Ahmedabad to explore its furniture and interior services and get in touch.",
    built:
      "A responsive website with a direct WhatsApp inquiry path, bilingual advertising creatives, and Meta campaigns targeting local homeowners.",
    brief:
      "The business needed a place for homeowners to explore its services and get in touch. I built the site around the work the business does, from individual furniture pieces to complete interiors.",
    publicFeatures: [
      "Home furniture and interior services",
      "Project and portfolio browsing",
      "Project enquiries",
    ],
    focus: [
      "Custom furniture and complete home furniture",
      "Modular kitchens, wardrobes and media units",
      "Interior contracting and turnkey projects",
      "Clear service information and inquiry paths",
    ],
  },
];

export const techGroups = [
  {
    name: "Frontend",
    tools: {
      HTML5: "Semantic markup that gives content a clear, accessible structure.",
      CSS3: "Responsive layouts, modern styling and interface motion.",
      JavaScript: "Application logic and interactive browser experiences.",
      TypeScript: "Static types for clearer contracts and safer refactoring.",
      "React.js": "Reusable components and state-driven interfaces.",
      "Next.js": "React applications with routing and server rendering.",
      Angular: "Structured frontend applications with TypeScript.",
      "Tailwind CSS": "Utility classes for consistent, responsive design.",
    },
  },
  {
    name: "Backend",
    tools: {
      "Node.js": "JavaScript services, integrations and background tasks.",
      "Express.js": "HTTP routing and middleware for Node.js services.",
      "REST APIs": "Resource-oriented interfaces between applications and services.",
    },
  },
  {
    name: "Databases",
    tools: {
      MongoDB: "Document storage for flexible application data.",
      MySQL: "Relational data modeling and SQL queries.",
    },
  },
  {
    name: "DevOps",
    tools: {
      Git: "Version control and collaborative change history.",
      GitHub: "Repository collaboration and code review.",
      Docker: "Consistent application environments with containers.",
      Ubuntu: "Linux environments for development and deployment.",
      Nginx: "Web serving and reverse proxy configuration.",
      PM2: "Process management for Node.js applications.",
      Vercel: "Managed hosting and deployment workflows for web applications.",
    },
  },
  {
    name: "Integrations",
    tools: {
      Stripe: "Payment processing integrations.",
      Tipalti: "Payables and payout workflows.",
      Whop: "Payment and platform integrations.",
      SendGrid: "Transactional email delivery.",
      Firebase: "Managed services for application development.",
      "Google Cloud Storage": "Object storage for application files and assets.",
    },
  },
  {
    name: "Mobile Development",
    tools: { Flutter: "Cross-platform mobile application development." },
  },
];
