// All placeholder copy/data for Infinitus. Swap real content here — one file.

export const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Cosmos", href: "#cosmos" },
  { label: "Work", href: "#work" },
  { label: "Journal", href: "#journal" },
  { label: "Reach Us", href: "#contact" },
];

export const HERO = {
  subtext:
    "Signals, markets, machines, and design — Infinitus is a space for deep thinkers and quiet rebels building at the edge of what circuits and curiosity can do.",
  cta: "Begin Journey",
};

export const MANIFESTO = [
  "We believe a market is a circuit,",
  "a signal is a story,",
  "and every interface is a small act of astronomy —",
  "pointing instruments at the noise until meaning appears.",
];

export const ABOUT = {
  heading: "The being behind Infinitus.",
  paragraphs: [
    "Neil is an Electronics & Instrumentation undergrad who reads order books like circuit diagrams. By day: sensors, control loops, and signal chains. By night: quant strategies, applied AI, and interfaces designed with the patience of an instrument panel.",
    "Infinitus is the lab notebook made public — a place where finance, engineering, and design stop being separate subjects and start being one continuous experiment.",
  ],
};

export type ProjectCategory =
  | "Quant & Finance"
  | "AI & ML"
  | "Hardware"
  | "Design";

export interface Project {
  title: string;
  description: string;
  category: ProjectCategory;
}

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  "Quant & Finance",
  "AI & ML",
  "Hardware",
  "Design",
];

export const PROJECTS: Project[] = [
  {
    title: "Order-Book Visualizer",
    description:
      "A live depth-of-market view that renders liquidity like a night sky — every resting order a star.",
    category: "Quant & Finance",
  },
  {
    title: "Arbitrage Scanner",
    description:
      "Cross-exchange spread detection with latency-aware alerts. Patient code hunting impatient prices.",
    category: "Quant & Finance",
  },
  {
    title: "Sentiment Signal Model",
    description:
      "An NLP pipeline that distills market chatter into a single tradeable pulse.",
    category: "AI & ML",
  },
  {
    title: "Kalman Notes Tool",
    description:
      "Interactive notebook for state estimation — watch the filter believe, doubt, and converge.",
    category: "AI & ML",
  },
  {
    title: "PID Temperature Controller",
    description:
      "A bench-built control loop with hand-tuned gains and a live response plot. Hardware that listens.",
    category: "Hardware",
  },
  {
    title: "Instrument Panel Design System",
    description:
      "A component library that treats dashboards like cockpit instruments — legible at a glance, calm under load.",
    category: "Design",
  },
];

export const STATS = [
  { label: "experiments logged", value: 47 },
  { label: "hours of research", value: 1200 },
  { label: "signals traced", value: 312 },
  { label: "cups of chai", value: 861 },
];

export const JOURNAL_POSTS = [
  {
    title: "Reading order flow like a circuit diagram",
    date: "June 2026",
    excerpt:
      "Current follows the path of least resistance; so does liquidity. Notes on treating a limit-order book as a network of impedances.",
  },
  {
    title: "First Kalman filter, honestly explained",
    date: "May 2026",
    excerpt:
      "What finally made state estimation click: stop thinking prediction, start thinking humility with a covariance matrix.",
  },
  {
    title: "Interfaces as instrumentation panels",
    date: "April 2026",
    excerpt:
      "Why the best dashboards borrow from cockpit design — glanceability, calm alarms, and the discipline of a single source of truth.",
  },
];

export const CONTACT_TOPICS = [
  "Collaboration",
  "Internship",
  "Quant talk",
  "Design",
  "Just saying hi",
];

export const TIMELINE = [
  {
    year: "2022",
    title: "First circuit",
    text: "A breadboard, a 555 timer, and the discovery that blinking an LED feels like magic.",
  },
  {
    year: "2024",
    title: "Electronics & Instrumentation",
    text: "Undergrad begins. Sensors, signals, and control theory become a native language.",
  },
  {
    year: "2025",
    title: "First backtest",
    text: "A moving-average crossover loses money beautifully — and teaches more than any textbook.",
  },
  {
    year: "2026",
    title: "Infinitus",
    text: "The threads converge: finance, AI, hardware, and design under one night sky.",
  },
];
