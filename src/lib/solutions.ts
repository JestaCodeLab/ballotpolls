import {
  Award,
  BarChart3,
  Briefcase,
  Church,
  GraduationCap,
  ImageIcon,
  Link2,
  ListChecks,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  Ticket,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

// The marketing pages under /solutions. One entry per audience; the page template (pages/site/Solution.tsx) is shared.
// A feature marked `soon` is shown with a "Coming soon" tag until it ships; remove the flag when it does.
export interface SolutionFeature {
  icon: LucideIcon;
  title: string;
  body: string;
  soon?: boolean;
}

export interface Solution {
  slug: string;
  // Short name for menus and cards.
  name: string;
  // One line for the menu and the home page card.
  blurb: string;
  // The link on the home page card and banner: "Explore awards".
  explore: string;
  icon: LucideIcon;
  // The home page card: a soft background tint, the icon tile's colours, and the colour of its example vote button.
  tone: { bg: string; tile: string; fg: string; button: string };
  // A photo for the card, in public/assets/solutions. The card still looks right until the file is added.
  image: string;
  // The photo already has a voting screen in it, so the home card does not add its own.
  pictureHasCard?: boolean;
  // Which part of the photo the home card keeps when it crops it, as a horizontal position (0% left, 100% right).
  focus: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  headline: string;
  lead: string;
  cta: string;
  usesTitle: string;
  usesLead: string;
  uses: [string, string][];
  featuresTitle: string;
  featuresLead: string;
  features: SolutionFeature[];
  stepsTitle: string;
  stepsLead: string;
  steps: [string, string][];
  closing: string;
  closingLead: string;
}

const F = {
  link: {
    icon: Link2,
    title: "Contestant registration link",
    body: "Share one link and contestants submit their own name, photo and category. You approve each entry before it goes live.",
    soon: true,
  },
  flyer: {
    icon: ImageIcon,
    title: "Promotional graphics for every nominee",
    body: "Each contestant gets a ready-to-share flyer with their photo, category, voting code and a QR code.",
  },
  rules: {
    icon: ListChecks,
    title: "Voting rules you choose",
    body: "Pick one vote per position, or allow multiple votes. Every vote is paid by mobile money.",
    soon: true,
  },
  certs: {
    icon: Award,
    title: "Winner certificates",
    body: "When voting closes, open the design studio, pick a template and produce certificates for your winners.",
    soon: true,
  },
  tickets: {
    icon: Ticket,
    title: "Sell tickets to the ceremony",
    body: "Sell seats to your event from the same account that runs the vote.",
    soon: true,
  },
  results: {
    icon: BarChart3,
    title: "Live results",
    body: "Watch every category as votes arrive, with a countdown to closing and the revenue earned.",
  },
  team: {
    icon: Users,
    title: "Team management",
    body: "Invite administrators, an electoral commission and results checkers, each with permissions that fit their work.",
  },
  sms: {
    icon: MessageSquare,
    title: "Integrated SMS",
    body: "Announce the vote and share results by text, from your dashboard.",
    soon: true,
  },
  phone: {
    icon: Smartphone,
    title: "Vote from any phone",
    body: "Voters dial a short code. Nobody needs a smartphone or data.",
  },
  money: {
    icon: Wallet,
    title: "Withdraw what you raise",
    body: "Request a payout from your dashboard and confirm it with an SMS code.",
  },
  shield: {
    icon: ShieldCheck,
    title: "Results checkers",
    body: "Give teachers and observers a view of live results, with no power to change the ballot.",
  },
};

export const SOLUTIONS: Solution[] = [
  {
    slug: "awards",
    explore: "Explore awards",
    name: "Awards & Competitions",
    blurb: "Public voting for awards, pageants and contests.",
    icon: Trophy,
    tone: {
      bg: "linear-gradient(120deg, #fff7e3 0%, #fdeabd 100%)",
      tile: "#f9e2a8",
      fg: "#7a5200",
      button: "#0b7a5b",
    },
    image: "/assets/solutions/awards.jpg",
    focus: "82%",
    seoTitle:
      "Run awards and competitions with paid public voting | BallotPolls",
    seoDescription:
      "Set up categories and nominees, let contestants register themselves, and collect paid votes by mobile money. Live results and flyers for every nominee.",
    eyebrow: "Awards & Competitions",
    headline: "Let the public crown your winners.",
    lead: "Run an awards night, pageant or talent contest where every vote is paid and counted live. Contestants register themselves, fans share their flyers, and the results are yours to announce.",
    cta: "Start your awards",
    usesTitle: "Built for competitions with a crowd",
    usesLead:
      "Whatever you are crowning, the same setup works: categories, nominees and a voting window.",
    uses: [
      [
        "Music and entertainment awards",
        "Artiste, song and producer categories with a public page for every nominee.",
      ],
      [
        "Pageants and talent shows",
        "Open a registration link, approve contestants and let fans vote through the finale.",
      ],
      [
        "Industry and community honours",
        "Recognise businesses, teachers, athletes or volunteers with a vote people trust.",
      ],
    ],
    featuresTitle: "Everything an awards night needs",
    featuresLead:
      "From the first nomination to the winners’ certificates, in one dashboard.",
    features: [F.link, F.flyer, F.rules, F.certs, F.tickets, F.results],
    stepsTitle: "From idea to winners in three steps",
    stepsLead: "Voters need no app and no internet.",
    steps: [
      [
        "Set up categories and nominees",
        "Add them yourself, import a spreadsheet, or send contestants your registration link.",
      ],
      [
        "Open voting",
        "Share flyers and the voting code. Fans dial the code and pay by mobile money.",
      ],
      [
        "Announce and celebrate",
        "Close voting, read the results and download certificates for the winners.",
      ],
    ],
    closing: "Ready to crown your winners?",
    closingLead:
      "Create an account with your phone number and set up your first category in minutes.",
  },
  {
    slug: "schools",
    explore: "Explore school elections",
    name: "School & Campus Elections",
    blurb: "SRC and student body elections run by an electoral commission.",
    icon: GraduationCap,
    tone: {
      bg: "linear-gradient(120deg, #eaf4fc 0%, #d2e7f6 100%)",
      tile: "#c3e3dc",
      fg: "#0b5a43",
      button: "#0b7a5b",
    },
    image: "/assets/solutions/schools.jpg",
    focus: "88%",
    seoTitle:
      "School and campus elections with an electoral commission | BallotPolls",
    seoDescription:
      "Choose your SRC, prefects and student leaders with a clear ballot for every position. Your electoral commission manages the vote, and every result is recorded.",
    eyebrow: "School & Campus Elections",
    headline: "Simplify SRC, Prefect and Student Council Elections.",
    lead: "Organise SRC elections, prefect selections and student council contests with BallotPolls. Set up positions, present candidates and give students a convenient way to choose their next leaders.",
    cta: "Set up an election",
    usesTitle: "For every kind of student vote",
    usesLead:
      "One account can run several elections at once, each with its own positions and dates.",
    uses: [
      [
        "SRC and student council",
        "President, vice president, secretary and more, each as its own position.",
      ],
      [
        "Prefects and class captains",
        "Shorter ballots for a single class, house or year group.",
      ],
      [
        "Hall, club and society elections",
        "Give every association on campus its own election and voting window.",
      ],
    ],
    featuresTitle: "Clear rules and clear roles",
    featuresLead:
      "The people who run the vote get the access they need and nothing more.",
    features: [
      F.rules,
      {
        ...F.team,
        title: "Electoral commission access",
        body: "Invite commission members as administrators. They manage elections, candidates and categories without seeing your revenue.",
      },
      F.shield,
      {
        ...F.link,
        title: "Candidate registration link",
        body: "Aspirants submit their own details through one link. The commission approves each one.",
      },
      {
        ...F.flyer,
        title: "Campaign graphics",
        body: "Every candidate gets a flyer with their photo and voting code to share on class groups.",
      },
      F.phone,
    ],
    stepsTitle: "How a student election runs",
    stepsLead: "Set it up once, then let the commission take over.",
    steps: [
      [
        "Create positions and invite the commission",
        "Add each position and bring in your electoral commission as team members.",
      ],
      [
        "Approve aspirants",
        "Share the registration link, review each entry and publish the ballot.",
      ],
      [
        "Vote and declare",
        "Voting opens and closes on schedule. Results are live to the people you choose.",
      ],
    ],
    closing: "Ready to run your next election?",
    closingLead: "Create an account and add your first position in minutes.",
  },
  {
    slug: "church",
    explore: "Explore church voting",
    name: "Church Voting & Awards",
    blurb: "Awards, leadership polls and anniversary events for congregations.",
    icon: Church,
    tone: {
      bg: "linear-gradient(120deg, #f3eefc 0%, #dfd2f5 100%)",
      tile: "#e1d6f6",
      fg: "#4b2f8f",
      button: "#5b3fa6",
    },
    image: "/assets/solutions/church.jpg",
    focus: "78%",
    seoTitle: "Church voting, awards and fundraising events | BallotPolls",
    seoDescription:
      "Run church awards, leadership polls and anniversary celebrations that members can join from any phone. Raise funds with every vote.",
    eyebrow: "Church Voting & Awards",
    headline: "Organise Church Elections, Awards and Member Voting Online",
    lead: "Run church awards, leadership polls and anniversary celebrations that members can join from any phone. Raise funds with every vote and keep your committee in control.",
    cta: "Start a church vote",
    usesTitle: "Moments your church already celebrates",
    usesLead: "Give members a way to take part, wherever they are.",
    uses: [
      [
        "Church awards",
        "Honour choirs, ushers, youth, men’s and women’s groups, and long-serving members.",
      ],
      [
        "Fundraising votes",
        "Every vote is paid, so the contest raises money for a project you name.",
      ],
      [
        "Anniversary and harvest events",
        "Sell tickets to the programme and keep the vote and the event in one place.",
      ],
    ],
    featuresTitle: "Made for committees and congregations",
    featuresLead:
      "Share the work across your leaders and keep members informed.",
    features: [
      {
        ...F.team,
        title: "Multiple administrators",
        body: "Invite the pastor’s office, the secretary and the finance team, each with a role that fits their work.",
      },
      {
        ...F.sms,
        title: "Text your members",
        body: "Send results and reminders to your congregation by SMS from your dashboard.",
      },
      {
        ...F.flyer,
        title: "Flyers for every nominee",
        body: "Members share a flyer with the nominee’s photo and voting code on WhatsApp and social media.",
      },
      {
        ...F.certs,
        body: "Print or share certificates for award winners when the vote closes.",
      },
      {
        ...F.tickets,
        title: "Tickets for the programme",
        body: "Sell seats to your anniversary dinner or concert alongside the vote.",
      },
      F.money,
    ],
    stepsTitle: "How a church vote works",
    stepsLead: "Simple enough for every age group in the congregation.",
    steps: [
      [
        "Name the award and the nominees",
        "Add categories and nominees, or share the registration link with each group.",
      ],
      [
        "Announce it to the church",
        "Send flyers and an SMS. Members dial the code and vote by mobile money.",
      ],
      [
        "Celebrate the winners",
        "Share the results at service and hand out certificates.",
      ],
    ],
    closing: "Ready to start your church vote?",
    closingLead:
      "Create an account with your phone number and set up your first award in minutes.",
  },
  {
    slug: "corporate",
    explore: "Explore corporate voting",
    name: "Corporate Voting",
    blurb: "Staff awards and internal polls with clear admin roles.",
    icon: Briefcase,
    tone: {
      bg: "linear-gradient(120deg, #fdeff0 0%, #f9d9de 100%)",
      tile: "#f8d3d8",
      fg: "#9b2c3b",
      button: "#0b7a5b",
    },
    image: "/assets/solutions/corporate.jpg",
    focus: "100%",
    pictureHasCard: true,
    seoTitle: "Corporate Voting Platform for Company Elections | BallotPolls",
    seoDescription:
      "Run company elections, employee awards and workplace polls with BallotPolls. Simplify staff voting and organise corporate voting events online.",
    eyebrow: "Corporate Voting",
    headline: "A Better Way to Run Company Elections and Awards.",
    lead: "From electing staff representatives to recognising outstanding employees, BallotPolls helps your organisation run structured voting events with clear voting processes and reliable results.",
    cta: "Start a Corporate Vote",
    usesTitle: "Votes that suit the workplace",
    usesLead:
      "Run one programme for the whole company or one poll for a single team.",
    uses: [
      [
        "Employee recognition awards",
        "Employee, team and values awards with nominations from across the business.",
      ],
      [
        "Internal polls and elections",
        "Staff welfare committees, union representatives and working-group chairs.",
      ],
      [
        "Customer and partner awards",
        "Open the vote to the public for a brand-wide award with a ticketed ceremony.",
      ],
    ],
    featuresTitle: "Control for the people who run it",
    featuresLead: "Give each team member the access their role needs.",
    features: [
      F.team,
      F.rules,
      {
        ...F.link,
        title: "Nomination link",
        body: "Let staff put themselves or colleagues forward through one link, then approve the entries.",
      },
      {
        ...F.certs,
        body: "Produce branded certificates for each winner from a template when voting closes.",
      },
      {
        ...F.sms,
        title: "Integrated SMS",
        body: "Announce the vote and share results with staff by text.",
      },
      {
        ...F.tickets,
        title: "Awards dinner tickets",
        body: "Sell tickets to your staff awards or annual dinner from the same account.",
      },
    ],
    stepsTitle: "How a company vote runs",
    stepsLead: "Fast to set up, simple to audit.",
    steps: [
      [
        "Define the awards and roles",
        "Add categories and invite HR, finance and managers with the right access.",
      ],
      [
        "Collect nominations and open voting",
        "Share the nomination link, approve entries and open the vote.",
      ],
      [
        "Announce and recognise",
        "Close the vote, share results and issue certificates to winners.",
      ],
    ],
    closing: "Ready to recognise your people?",
    closingLead: "Create an account and set up your first award in minutes.",
  },
];

export const solutionBySlug = (slug: string) =>
  SOLUTIONS.find((s) => s.slug === slug);
