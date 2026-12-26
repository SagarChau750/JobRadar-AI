import {
  Role,
  Profile,
  status,
  fmt,
  monthLabel,
  report,
  portals,
} from "./radar";

export function dateLine(j: Role, day: string) {
  const s = status(j, day);
  if (j.plannedMonth) return monthLabel(j) + " · Indicative notification month";
  if (j.estimate) return "Jul–Aug 2027 · Historical estimate";
  if (j.end)
    return (
      (s === "Past"
        ? "Closed "
        : j.secondary
          ? "Reported deadline "
          : "Apply by ") + fmt(j.end)
    );
  if (j.notice) return "Notice expected " + fmt(j.notice);
  return j.kind || "Check the latest notice";
}

export function explain(j: Role, p: Profile) {
  const r = report(j, p);
  const fail = r.checks.filter((s) => s.startsWith("×")).map((s) => s.slice(2));
  if (fail.length) return fail.join(" · ");
  if (j.ref?.endsWith("/37"))
    return "Age 27–35 · Postgraduate degree with 60% · 3 years of relevant work";
  if (j.ref?.endsWith("/35"))
    return "15 years in information security required";
  if (j.ref?.endsWith("/31"))
    return "3 years of work, including 2 years in analytics or AI";
  if (j.plannedMonth || j.estimate)
    return "Eligibility pending the detailed notice.";
  if (r.label === "Likely match")
    return "Your entered details pass the available checks.";
  return (
    r.checks.find((s) => s.startsWith("?"))?.slice(2) ||
    "Check the full advertisement."
  );
}

export function guide(
  q: string,
  all: Role[],
  p: Profile,
  day: string,
  previous = "",
) {
  const norm = q.toLowerCase().trim();
  const banks = Object.keys(portals).filter((k) =>
    new RegExp("\\b" + k.toLowerCase() + "\\b").test(norm),
  );
  if (/state bank|sbi/.test(norm) && !banks.includes("SBI")) banks.push("SBI");
  if (
    !banks.length &&
    /^(and |what about |why |when |how |salary|age|fee|eligib|deadline|which of|those|these)/.test(
      norm,
    ) &&
    previous
  )
    banks.push(previous);
  const wanted = (r: Role) => !banks.length || banks.includes(r.org);
  const now = (j: Role) => status(j, day);
  const upcoming = (j: Role) =>
    ["Announced", "Planned", "Expected"].includes(now(j));
  const open = (j: Role) => ["Open", "Closing soon"].includes(now(j));
  const score = (j: Role) =>
    j.notice || j.start || j.plannedMonth || j.estimate || "9999";
  const records = all.filter((j) => !j.watch && wanted(j));
  const raw = records.filter((j) => {
    if (
      /\bpo\b|probationary/.test(norm) &&
      !/\bpo\b|probationary/i.test(j.title)
    )
      return false;
    if (
      /clerk|junior associate/.test(norm) &&
      !/junior associate|clerk|CSA/i.test(j.title)
    )
      return false;
    if (/analyst/.test(norm) && !/analyst/i.test(j.title)) return false;
    if (/incident|cyber|dgm/.test(norm) && !/incident|cyber|dgm/i.test(j.title))
      return false;
    if (/data scien/.test(norm) && !/data scien/i.test(j.title)) return false;
    if (
      /grade [ab]\b/.test(norm) &&
      !j.title.toLowerCase().includes(norm.match(/grade [ab]/)![0])
    )
      return false;
    if (/\bgeneral\b/.test(norm) && j.stream !== "General") return false;
    if (
      /\bit\b/.test(norm) &&
      !/\bis it\b/.test(norm) &&
      j.stream !== "IT" &&
      !/\bit\b|technology|systems|software|cyber/i.test(j.title)
    )
      return false;
    if (/permanent|regular/.test(norm) && j.terms !== "Regular") return false;
    if (/contract/.test(norm) && j.terms !== "Contract") return false;
    return true;
  });
  const past = /past|closed|previous|history/.test(norm);
  const next = /upcoming|next|expected|future|aane|kab/.test(norm);
  const today = /open|apply|today|closing|abhi/.test(norm);
  const eligibility = /eligib|match|qualify|fit|can i|why|criteria/.test(norm);
  const sort = (j: Role) =>
    open(j)
      ? 0
      : j.secondary && now(j) !== "Past"
        ? 1
        : upcoming(j)
          ? 2
          : now(j) === "Past"
            ? 4
            : 3;
  let jobs = raw
    .filter((j) =>
      past
        ? now(j) === "Past"
        : next
          ? upcoming(j)
          : today
            ? open(j) || now(j) === "Reported"
            : banks.length || open(j) || upcoming(j),
    )
    .sort(
      (a, b) =>
        sort(a) - sort(b) ||
        (sort(a) === 4
          ? score(b).localeCompare(score(a))
          : score(a).localeCompare(score(b))),
    );
  const scoped = banks.length === 1 ? banks[0] : "";
  const count = jobs.filter(open).length;
  const fit = jobs.filter(
    (j) =>
      report(j, p).label === "Likely match" &&
      now(j) !== "Past" &&
      !j.secondary,
  );
  let summary = "";
  if (past)
    summary = "Past recruitment only. These application windows have ended.";
  else if (next)
    summary = jobs.length
      ? "Next up: " +
        jobs[0].org +
        " · " +
        dateLine(jobs[0], day) +
        ". Dates marked as estimates can change."
      : "No upcoming date confirmed for this search.";
  else if (scoped === "SBI" && !count)
    summary =
      "No verified open SBI match in this feed. " +
      (jobs.some((j) => j.secondary && now(j) === "Reported")
        ? "Reported specialist posts need separate checks. "
        : "") +
      "Watch PO and Junior Associate for graduate roles.";
  else if (today)
    summary = count
      ? count + " open in this feed. Check the closing time before applying."
      : "No verified open application window found for this search.";
  else if (eligibility) {
    summary = fit.length
      ? fit.length +
        " likely matches based on your profile. Check each notice before applying."
      : !p.dob || !p.grad
        ? "Complete your birth date and graduation date in Profile for a match check."
        : "No confirmed match from the available rules. Review the requirements below.";
    if (fit.length) jobs = fit;
  } else
    summary = jobs.length
      ? "Here are the relevant records, ordered by application status."
      : "No matching records in this feed.";
  const property: "pay" | "fee" | "degree" | "selection" | undefined =
    /salary|pay|ctc/.test(norm)
      ? "pay"
      : /fee|cost/.test(norm)
        ? "fee"
        : /qualification|degree/.test(norm)
          ? "degree"
          : /selection|selection process/.test(norm)
            ? "selection"
            : undefined;
  if (scoped === "SBI" && !past && !next && !count) {
    const seen = jobs.filter((j) => now(j) === "Reported");
    if (
      seen.length &&
      seen.every((j) => report(j, p).label === "Outside criteria")
    )
      summary =
        "Your profile falls outside the reported requirements for " +
        seen.length +
        " SBI notices. Check the reasons below. PO and Clerk are past cycles.";
    if (jobs.length === 1 && now(jobs[0]) === "Past")
      summary =
        "That SBI registration closed on " +
        fmt(jobs[0].end) +
        ". No new window is verified here.";
  }
  if (property && jobs.length === 1)
    summary =
      jobs[0][property] ||
      "This information is missing from the available notice summary.";
  const supported = !!(
    banks.length ||
    next ||
    today ||
    eligibility ||
    past ||
    property ||
    /roles|jobs|general|regular|banking|recruit|vacan|contract|deadline/.test(
      norm,
    )
  );
  if (!supported) {
    summary =
      "Try a bank and a question, like “SBI PO eligibility” or “RBI upcoming roles”.";
    jobs = [];
  }
  return { summary, jobs, scoped, property, supported };
}
