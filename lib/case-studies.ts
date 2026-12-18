export type StudyEntry = { title: string; description: string };

export type CaseStudy = {
  headline: string;
  audience: string;
  context: string;
  role: string;
  work: StudyEntry[];
  workflow: {
    title: string;
    caption: string;
    steps: StudyEntry[];
  };
  engineering: StudyEntry[];
  tools?: string[];
  opportunity?: string;
};

export const caseStudies: Record<string, CaseStudy> = {
  "beige-ai": {
    headline: "From the first lead to final delivery",
    audience:
      "Brands and creators booking photo or video shoots, plus production teams, creative partners, editors and clients.",
    context:
      "A production can start with a sales conversation and run through scheduling, the shoot itself, editing, client review and delivery. Each handoff changes who needs to act and what information they need. Beige’s public platform brings booking, production and editing together. My work at Revurge focuses on the software behind those operations.",
    role: "As a Full-Stack Developer at Revurge, I contribute across frontend implementation, backend APIs, database work, analytics, payments and workflow automation for BEIGE AI. The scope below includes development work, integration work and research. Release status varies by feature.",
    work: [
      {
        title: "Leads and quotes",
        description:
          "Work on the unified leads and quotes dashboard covered frontend implementation, backend support, search and filtering. Communication history and the Book a Shoot lead flow were separate research and exploration areas.",
      },
      {
        title: "Shoot operations",
        description:
          "My work spans shoot details and analytics, operational visibility, and follow-ups for creative partners, editors, uploads and delivery. The challenge is making the next action easy to find among several active productions.",
      },
      {
        title: "Editor assignments and review",
        description:
          "Editor workflows include internal assignments, delivery dates, revisions, approvals and related notifications. Timeline improvements help production teams follow which work is ready and which decisions are still pending.",
      },
      {
        title: "Client file management",
        description:
          "Work covers previews, downloads, file approvals and revision requests. Review controls need to account for already reviewed files, duplicate actions and concurrent decisions while preserving a visitor’s place in the interface.",
      },
      {
        title: "Project conversations",
        description:
          "I work on grouped project conversations, participant mapping, clickable links and notification behavior. The interface needs to keep a conversation associated with the right people and project.",
      },
      {
        title: "Payments",
        description:
          "My integration work includes Tipalti partner onboarding, payout preparation and reconciliation, plus Whop checkout and confirmation. It also covers tracking payment status, handling failures, validating webhook events and preventing duplicate processing.",
      },
    ],
    workflow: {
      title: "An editorial map of a shoot",
      caption:
        "Simplified conceptual workflow. The steps describe business handoffs and omit internal platform architecture.",
      steps: [
        {
          title: "Lead",
          description: "Capture a production opportunity and the details available at intake.",
        },
        {
          title: "Quote",
          description:
            "Organize the scope and follow-up so sales and production teams share the same context.",
        },
        {
          title: "Shoot",
          description:
            "Bring scheduling, production details, creative partner coordination and upload follow-ups into view.",
        },
        {
          title: "Edit",
          description:
            "Assign editorial work, set delivery expectations and track changes through revisions.",
        },
        {
          title: "Review",
          description:
            "Give the client a way to preview files and record an approval or a revision request.",
        },
        {
          title: "Deliver",
          description:
            "Make approved assets easy to locate and download, with delivery status visible to the team.",
        },
      ],
    },
    engineering: [
      {
        title: "Keep decisions consistent",
        description:
          "The frontend can communicate whether a decision is still available. Backend validation also needs to account for a repeated request or a decision made in another session.",
      },
      {
        title: "Make payment state understandable",
        description:
          "Checkout confirmation and partner payouts have different lifecycles. The product needs clear status and failure handling while reconciliation keeps external payment records and internal operations aligned.",
      },
      {
        title: "Validate across the workflow",
        description:
          "API and database changes are part of the same work as UI implementation, bug fixes, workflow automation, testing and deployment-related development.",
      },
    ],
    tools: ["Tipalti", "Whop"],
  },
  "ayurved-college-management": {
    headline: "One place to coordinate academic work",
    audience:
      "Administrators, faculty, students, office teams and library staff at an Ayurvedic educational institution.",
    context:
      "Academic work crosses department boundaries. Schedules, teaching plans, attendance and administrative decisions often involve different teams working from the same academic calendar. A college management system provides a shared place to coordinate that work and gives each role a relevant entry point.",
    role: "I worked as a Developer on the college management system. The portfolio shows the public sign-in screen and uses a conceptual model to explain common academic and administrative workflows. The model describes the domain without asserting specific private modules or a particular implementation.",
    work: [
      {
        title: "Academic workflows",
        description:
          "My development work contributes to the software that supports academic and administrative operations at the institution.",
      },
      {
        title: "Role-oriented entry points",
        description:
          "The public sign-in page offers routes for administrators, faculty, students, office staff and the library. Those entry points show the range of users the institution needs to serve.",
      },
      {
        title: "Planning across roles",
        description:
          "Course and year information, timetable changes, academic calendars and teaching plans illustrate the kinds of coordination an educational ERP can bring together.",
      },
    ],
    workflow: {
      title: "The academic ecosystem",
      caption:
        "Conceptual college ERP model. Roles shown on the public sign-in are verifiable. The surrounding academic steps illustrate the domain.",
      steps: [
        {
          title: "Administration",
          description:
            "Establish the academic structure and coordinate institutional policies and processes.",
        },
        {
          title: "Departments",
          description: "Organize faculty and teaching responsibilities by course or year.",
        },
        {
          title: "Faculty",
          description: "Work with scheduled classes and academic teaching plans.",
        },
        {
          title: "Students",
          description: "Access the academic information relevant to their course or year.",
        },
        {
          title: "Attendance",
          description: "Connect class activity to academic reporting in a conceptual ERP workflow.",
        },
        {
          title: "Reporting",
          description:
            "Summarize activity for the staff responsible for administering the academic term.",
        },
      ],
    },
    engineering: [
      {
        title: "Role boundaries",
        description:
          "Academic, office and student views serve different purposes. The interface should make the relevant tasks clear and avoid exposing information outside the user’s role.",
      },
      {
        title: "Schedules and dependencies",
        description:
          "Changing a timetable can affect teachers, students and rooms. An ERP should make those relationships visible before users make changes.",
      },
    ],
    opportunity:
      "A future demo could follow a synthetic semester from timetable planning through attendance and reporting. Synthetic records would let visitors explore the workflow without exposing real student or staff data.",
  },
  "ayumanager-pro": {
    headline: "Software built around the clinic’s day",
    audience: "Ayurveda doctors, outpatient teams, Panchakarma centres, clinics and hospitals.",
    context:
      "A clinic visit creates work for several people. Appointments, clinical notes, therapy schedules, pharmacy and billing all have their own pace and staff responsibilities. AyuManager Pro supports these connected workflows for Ayurvedic clinics and hospitals.",
    role: "I work as Developer & Product Owner for AyuManager Pro, a product of Shambhavi Technovation. I translate user requirements into product priorities, coordinate implementation, evaluate workflow changes, and use demonstrations and client feedback to guide improvements.",
    work: [
      {
        title: "Requirements and prioritization",
        description:
          "I work through clinic and administrative requirements to decide which improvements should come first and what the software needs to support.",
      },
      {
        title: "Software implementation",
        description:
          "I contribute to development and coordinate implementation against product requirements. My work spans application functionality, workflow improvements and the experience of the people who operate it.",
      },
      {
        title: "Demonstrations and feedback",
        description:
          "I use product demonstrations and client feedback to see where staff need clearer steps or better handoffs, then bring those observations back into feature planning.",
      },
      {
        title: "Published product capabilities",
        description:
          "The public product describes OPD appointments, digital case papers, Panchakarma plans, pharmacy and inventory, billing and operational reports. These are platform capabilities across the team’s product work.",
      },
    ],
    workflow: {
      title: "A conceptual clinic visit",
      caption:
        "Illustrative workflow based on the software’s public capabilities. It contains no patient records.",
      steps: [
        {
          title: "Appointment",
          description: "Organize the visit and give reception a way to coordinate the schedule.",
        },
        {
          title: "Consultation",
          description:
            "Let the clinical team work with the digital case paper and record its decisions.",
        },
        {
          title: "Therapy",
          description:
            "When the care plan calls for it, coordinate Panchakarma sessions, staff and schedules.",
        },
        {
          title: "Pharmacy",
          description: "Connect medicine dispensing with stock and inventory where applicable.",
        },
        {
          title: "Billing",
          description: "Close the visit with the relevant charges, receipts and payment records.",
        },
        {
          title: "Follow-up",
          description:
            "Use the visit history and operational reporting to support the next interaction.",
        },
      ],
    },
    engineering: [
      {
        title: "Design around the handoff",
        description:
          "Reception, clinicians, therapy staff and pharmacy teams need different details from the same visit. Workflow changes should make the next responsibility clear without asking each team to repeat entry.",
      },
      {
        title: "Prioritize operational fit",
        description:
          "A proposed improvement needs to work in the clinic’s daily routine. Feedback helps assess whether it resolves a practical bottleneck and belongs in the current scope.",
      },
    ],
    opportunity:
      "Potential improvements can be assessed around fewer repeated steps, clearer handoffs and better visibility for staff. Proposed improvements are evaluated through product planning and feedback before release.",
  },
  "shreeji-furniture": {
    headline: "A digital showroom for a family business",
    audience:
      "Homeowners and prospective clients exploring custom furniture and interior contracting in Ahmedabad, Gujarat.",
    context:
      "I built the website for my father’s furniture and interior contracting business. A homeowner should be able to understand what the business makes, see the kind of work it does and start a conversation before booking a consultation.",
    role: "I developed the public website, organized service descriptions and project examples, and designed the responsive path from browsing to an inquiry. The emphasis is on a clear digital identity and a useful starting point for prospective customers.",
    work: [
      {
        title: "Services and project work",
        description:
          "The site presents complete home furniture, custom pieces, modular kitchens, bedroom furniture, wardrobes and TV units. It also introduces interior contracting and turnkey projects.",
      },
      {
        title: "Responsive presentation",
        description:
          "The content needs to work on a phone as well as a large screen. Service labels, portfolio imagery and contact actions are organized so visitors can find the same information across layouts.",
      },
      {
        title: "Customer inquiries",
        description:
          "The public site offers a WhatsApp link, so visitors can go from browsing examples to asking about their own project. The site helps that conversation start with context about the room, the work and the client’s goals.",
      },
    ],
    workflow: {
      title: "From browsing to an inquiry",
      caption: "Illustrative visitor journey for the public business website.",
      steps: [
        {
          title: "Discover",
          description:
            "Understand the business, its service area and the types of spaces it works on.",
        },
        {
          title: "Explore",
          description:
            "Find a relevant service, such as a modular kitchen, fitted wardrobe or complete home interior.",
        },
        {
          title: "Compare",
          description: "Look at previous work to get a sense of materials, arrangements and scope.",
        },
        {
          title: "Ask",
          description:
            "Use the public contact path to share what the project needs and start a conversation.",
        },
      ],
    },
    engineering: [
      {
        title: "Show the work clearly",
        description:
          "Furniture photography needs room to explain the business. Responsive composition keeps images useful while preserving readable service text and accessible contact actions.",
      },
      {
        title: "Support the first conversation",
        description:
          "The structure helps visitors move from a broad idea to a specific service without having to work through a complicated intake form.",
      },
    ],
    opportunity:
      "An expanded portfolio could organize approved project photos by room and service so homeowners can find examples closer to the project they have in mind.",
  },
};
