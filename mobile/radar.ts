import sources from "./sources.json";
import seed from "./seed.json";
import bankRecords from "./sbi.json";
export const sbiRecords = bankRecords as Role[];
export const portals: Record<string, string> = sources;
export const nowDay = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export const days = (a: string, b: string) =>
  Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
export const iso = (x: string) =>
  /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x;
export const fmt = (s?: string) =>
  s && iso(s)
    ? new Date(s).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Not confirmed";
export type Role = {
  stream?: "General" | "IT" | "Specialist";
  ref?: string;
  secondary?: boolean;
  refs?: string[][];
  degreeDate?: string;
  plannedMonth?: string;
  minMarks?: number;
  fallbackScore?: number;
  org: string;
  title: string;
  url: string;
  note: string;
  seen?: string;
  start?: string;
  end?: string;
  notice?: string;
  exam?: string;
  estimate?: string;
  until?: string;
  watch?: boolean;
  terms?: string;
  posts?: number;
  obc?: number;
  pay?: string;
  fee?: string;
  location?: string;
  selection?: string;
  degree?: string;
  cut?: string;
  min?: number;
  max?: number;
  relax?: number;
  months?: number;
  apply?: string;
  kind?: string;
};
export type Feed = {
  checked: string;
  sources: Record<string, string>;
  jobs: Role[];
};
export const sebi: Role = {
  ...seed.jobs[0],
  title: "Grade A · Assistant Manager, IT",
  notice: "2027-01-29",
  cut: "2026-12-31",
  max: 30,
  degree:
    "Engineering degree in any branch, or graduation with a 2-year or longer postgraduate qualification in CS, IT or computer applications.",
  posts: 10,
  pay: "₹62,500 starting basic per month",
  fee: "₹1,000 + applicable taxes for UR, EWS and OBC. Check concessions in the notice.",
  location: "Across India · department may vary",
  selection: "Phase I and II online exams, then interview",
  terms: "Regular",
  note: "Advance notice only. SEBI plans to release the detailed advertisement and application link on 29 January. Check again before applying.",
};
export const so: Role = {
  org: "IBPS",
  title: "Specialist Officer · IT Scale I, XVI",
  url: "https://ibps.in/wp-content/uploads/Detailed-Notification-CRP-SPL-XVI_Final_V1_30.06.2026.pdf",
  start: "2026-07-01",
  end: "2026-07-21",
  cut: "2026-07-01",
  min: 20,
  max: 30,
  relax: 3,
  terms: "Regular",
  degree:
    "Four-year CSE or IT engineering degree accepted. Other listed engineering, postgraduate and DOEACC routes have separate conditions.",
  selection: "Prelims, mains and interview",
  note: "Original 2026 registration window. Check IBPS for amendments and bank-wise vacancies.",
};
export const generalSEBI: Role = {
  ...sebi,
  stream: "General",
  title: "Grade A · Assistant Manager, General",
  posts: 125,
  minMarks: 60,
  fallbackScore: 6.75,
  degree:
    "Graduate degree of at least three years in any discipline with 60% aggregate for General/OBC/EWS. Alternative postgraduate and professional routes are listed in the notice.",
  note: "General stream advance notice. Detailed advertisement expected 29 January 2027. Confirm the application window, reservation and multiple-stream rules before applying.",
};
export const generalRBI: Role = {
  org: "RBI",
  stream: "General",
  title: "Grade A · General, 2026",
  url: "https://opportunities.rbi.org.in/Scripts/bs_viewcontent.aspx?Id=5241",
  cut: "2026-12-01",
  min: 21,
  max: 28,
  relax: 3,
  start: "2026-12-04",
  end: "2026-12-24",
  exam: "2027-01-18",
  posts: 40,
  obc: 10,
  terms: "Regular",
  minMarks: 55,
  fallbackScore: 6.25,
  pay: "₹62,500 starting basic per month",
  fee: "₹850 + 18% GST for General, OBC and EWS",
  degree:
    "Recognised graduate degree in any discipline, at least three years, with 55% aggregate for OBC or a pass in post-graduation. See the notice for alternatives.",
  selection: "Online test and personal interaction",
  note: "Registration closed at 6 pm IST on 24 December 2026. The January test is for existing applicants only. Age 21 to under 28 before applicable relaxations.",
};
const rbiCalendar =
  "https://opportunities.rbi.org.in/downloads/Class_I_(Officers)_Annual_Recruitment_Calendar_2027.pdf";
export const plannedRoles: Role[] = [
  {
    org: "RBI",
    stream: "General",
    title: "Grade B · General, 2027",
    plannedMonth: "2027-02",
    url: rbiCalendar,
    note: "Indicative notification in February. Phase I in April and Phase II in May or June. Wait for the 2027 notice to confirm eligibility.",
  },
  {
    org: "RBI",
    stream: "General",
    title: "Grade A · General, 2027",
    plannedMonth: "2027-07",
    url: rbiCalendar,
    note: "Indicative notification in July and single-phase exam in September. No exact date or 2027 eligibility rules yet.",
  },
];
export const monthLabel = (j: Role) =>
  j.plannedMonth
    ? new Date(j.plannedMonth + "-01").toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";
export const cycles: Role[] = [
  sebi,
  so,
  {
    org: "IBPS",
    title: "IT Officer · Scale I, next cycle",
    url: portals.IBPS,
    estimate: "2027-07-01",
    until: "2027-08-31",
    note: "Watch July–August 2027. Registration started in August 2024, July 2025 and July 2026. This is a planning estimate only. See Prepare for sources.",
  },
  generalSEBI,
  generalRBI,
  ...plannedRoles,
];
export const watches = Object.entries(portals).map(([org, url]): Role => ({
  org,
  url,
  title:
    (
      {
        IBPS: "RRB · IT Officer Scale II",
        SBI: "Specialist cadre · Systems",
        SEBI: "Grade A · Information Technology",
        RBI: "Technology & data specialists",
        SIDBI: "Specialist stream · IT",
        NABARD: "Grade A · IT",
        BOB: "Bank of Baroda · IT",
        BOI: "Bank of India · IT",
        IFSCA: "Grade A · IT",
        IRDAI: "Assistant Manager · IT",
        PFRDA: "Grade A · IT",
      } as Record<string, string>
    )[org] || "IT specialist recruitment",
  watch: true,
  note: "Watch target only. Check the recruitment portal for a current advertisement.",
}));
export const key = (r: Role) =>
  r.watch
    ? "watch:" + r.org
    : r.estimate
      ? "forecast:" + r.org
      : r.plannedMonth
        ? "rbi-calendar:" + r.plannedMonth
        : r.stream === "General"
          ? r.url + "#general"
          : r.url;
export function status(j: Role, d: string) {
  if (j.secondary) return j.end && j.end < d ? "Past" : "Reported";
  if (j.watch) return "Watch";
  if (j.plannedMonth)
    return d.slice(0, 7) > j.plannedMonth ? "Check update" : "Planned";
  if (j.estimate) return j.until && d > j.until ? "Past" : "Expected";
  if (j.end && j.start && iso(j.start) && iso(j.end) && j.start <= j.end)
    return d > j.end
      ? "Past"
      : d < j.start
        ? "Announced"
        : days(j.end, d) <= 7
          ? "Closing soon"
          : "Open";
  if (j.notice) return d > j.notice ? "Check update" : "Announced";
  return "Update";
}
export function roles(feed: Feed) {
  const reviewed = sbiRecords.map((j) => ({ ...j, kind: "SBI notice" }));
  const fresh = feed.jobs.filter(
    (j) =>
      j.url !== generalRBI.url &&
      (j.url !== sebi.url || j.start) &&
      !reviewed.some((r) => r.url === j.url || (r.ref && j.ref === r.ref)),
  );
  const base = [
    ...cycles.filter((c) => !fresh.some((j) => key(j) === key(c))),
    ...watches,
    ...reviewed,
  ];
  return [
    ...base,
    ...fresh.filter((j) => !base.some((b) => key(b) === key(j))),
  ];
}
export type Profile = {
  name: string;
  dob: string;
  category: string;
  degree: string;
  grad: string;
  joined: string;
  score: string;
  percent?: string;
  fallback?: boolean;
};
export function report(j: Role, p: Profile) {
  const checks: string[] = [];
  const bank = sbiRecords.find((r) => r.ref === j.ref && r.url === j.url);
  if (
    !j.cut ||
    !j.max ||
    (!bank && ![sebi.url, so.url, generalRBI.url].includes(j.url))
  )
    return {
      label: "Review notice",
      checks: ["No verified eligibility rules for this listing."],
    };
  if (!iso(p.dob) || p.dob >= j.cut)
    checks.push("? Enter birth date in Profile");
  else {
    const age =
      Number(j.cut.slice(0, 4)) -
      Number(p.dob.slice(0, 4)) -
      Number(p.dob.slice(5) > j.cut.slice(5));
    const plus = p.category === "OBC-NCL" ? j.relax || 0 : 0;
    // The notices specify inclusive dates of birth, even for two people aged 30.
    const earliest = bank
      ? String(Number(j.cut.slice(0, 4)) - j.max - plus) +
        (j.cut.endsWith("04-01")
          ? "-04-02"
          : j.cut.endsWith("10-31")
            ? "-11-01"
            : "-12-01")
      : j.url === generalRBI.url
        ? String(1998 - plus) + "-12-02"
        : j.url === so.url
          ? String(1996 - plus) + "-07-02"
          : "1997-01-01";
    const mark =
      age < (j.min || 0)
        ? "×"
        : p.dob >= earliest
          ? "✓"
          : p.category === "General" || plus
            ? "×"
            : "?";
    checks.push(
      mark +
        " Age " +
        age +
        " on " +
        fmt(j.cut) +
        " · born from " +
        fmt(earliest) +
        (plus ? " with OBC-NCL proof" : ""),
    );
  }
  if (bank?.ref?.endsWith("/37")) {
    checks.push(
      "? Postgraduate qualification with 60% required. A B.Tech alone is insufficient.",
    );
  } else
    checks.push(
      ["B.Tech CSE", "B.Tech IT"].includes(p.degree) &&
        iso(p.grad) &&
        p.grad <= (j.degreeDate || j.cut)
        ? "✓ Degree completed by cutoff · " + p.degree
        : "? Check degree and graduation date",
    );
  if (bank?.ref?.endsWith("/17"))
    checks.push("? Verify state and local-language proficiency");
  if (bank?.stream === "IT")
    checks.push("? Confirm specialist work and qualification requirements");
  if (j.stream === "General" && j.minMarks && j.fallbackScore) {
    const known = ["General", "OBC-NCL", "EWS"].includes(p.category);
    const pct = Number(p.percent),
      score = Number(p.score);
    const meets =
      pct > 0 && pct <= 100
        ? pct >= j.minMarks
        : p.fallback && score > 0 && score <= 10
          ? score >= j.fallbackScore
          : undefined;
    checks.push(
      (known && meets ? "✓" : "?") +
        " Graduate route · " +
        j.minMarks +
        "% aggregate for General/OBC/EWS. " +
        (meets === undefined
          ? "Enter university percentage or confirm no conversion rule."
          : meets
            ? "Check supporting records."
            : "Review alternate qualifications and concessions."),
    );
  }
  if (j.months) {
    const from = [p.joined, p.grad].sort()[1];
    const months =
      iso(p.joined) && iso(p.grad)
        ? (Number(j.cut.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
          Number(j.cut.slice(5, 7)) -
          Number(from.slice(5, 7)) -
          Number(j.cut.slice(8) < from.slice(8))
        : -1;
    checks.push(
      (months < 0 ? "?" : months < j.months ? "×" : "✓") +
        " Relevant experience · " +
        (months < 0 ? "enter dates" : months + " months") +
        " / " +
        j.months +
        " required",
    );
  } else checks.push("No experience minimum listed for this post.");
  return {
    checks,
    label: checks.some((s) => s.startsWith("×"))
      ? "Outside criteria"
      : checks.some((s) => s.startsWith("?"))
        ? "Check profile"
        : "Likely match",
  };
}
export function events(list: Role[]) {
  return list
    .flatMap((j) =>
      [
        [j.notice, "Notice expected"],
        [j.start, "Registration starts"],
        [j.end, "Deadline"],
        [j.exam, "Exam"],
        [j.estimate, "Estimated window begins"],
      ].flatMap(([date, label]) =>
        date && iso(date) && label ? [{ date, label, j }] : [],
      ),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}
export const historyRows: [string, string, string, string][][] = [
  [
    [
      "2022",
      "24",
      "5 OBC including backlog",
      "https://www.sebi.gov.in/sebi_data/careerfiles/jul-2022/1657761158710.pdf",
    ],
    [
      "2024",
      "24",
      "8 OBC",
      "https://www.sebi.gov.in/sebi_data/careerfiles/jun-2024/1718044637098.pdf",
    ],
    [
      "2025",
      "22",
      "Advance count",
      "https://www.sebi.gov.in/sebi_data/careerfiles/oct-2025/1759913819165.pdf",
    ],
    ["2026", "10", "Advance count", sebi.url],
  ],
  [
    [
      "2024",
      "1 Aug",
      "Registration opened",
      "https://www.ibps.in/wp-content/uploads/Corrigendum-for-extension_CRP-XIV_final.pdf",
    ],
    [
      "2025",
      "1 Jul",
      "Registration opened",
      "https://www.ibps.in/wp-content/uploads/Corrigendum-for-extension_CRP-XV.pdf",
    ],
    ["2026", "1 Jul", "Registration opened", so.url],
  ],
  [
    [
      "2025",
      "150 min",
      "240 questions",
      "https://www.ibps.in/wp-content/uploads/CRP-RRBs-XIV_Final_AD-27.09.25.pdf",
    ],
    [
      "2026",
      "Handout",
      "Official question examples",
      "https://www.ibps.in/wp-content/uploads/RRB-CRP-SCALE-II-III-XV-IH-EN-2026.pdf",
    ],
  ],
];
export const tasks = (d: string): [string, number][] => {
  const i = new Date(d).getUTCDay();
  return [
    [
      [
        "Timed IT mock",
        "SQL & indexing",
        "TCP/IP & subnetting",
        "Scheduling & locks",
        "Trees & hashing",
        "OOP & testing",
        "Search & sorting",
      ][i],
      60,
    ],
    [i % 2 ? "Quant & data interpretation" : "Reasoning puzzles", 35],
    ["English comprehension", 25],
    ["Banking & financial news", 15],
    ["Review mistakes", 15],
  ];
};
