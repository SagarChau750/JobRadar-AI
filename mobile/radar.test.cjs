const ts = require("typescript");
const assert = require("node:assert/strict");
const test = require("node:test");
require.extensions[".ts"] = (mod, path) =>
  mod._compile(
    ts.transpile(require("fs").readFileSync(path, "utf8"), {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    }),
    path,
  );
const {
  status,
  so,
  sebi,
  generalSEBI,
  generalRBI,
  key,
  plannedRoles,
  report,
  days,
  iso,
  events,
  roles,
  cycles,
  tasks,
} = require("./radar.ts");
const p = {
  degree: "B.Tech CSE",
  grad: "2024-08-01",
  dob: "1995-12-21",
  category: "OBC-NCL",
};
test("OBC relaxation only where supported", () => {
  assert.equal(report(so, p).label, "Likely match");
  assert.equal(
    report(so, { ...p, category: "General" }).label,
    "Outside criteria",
  );
  assert.equal(report(sebi, p).label, "Check profile");
});
test("boundary dates", () => {
  assert.equal(
    report(so, { ...p, dob: "1996-07-01", category: "General" }).label,
    "Outside criteria",
  );
  assert.equal(
    report(so, { ...p, dob: "1996-07-02", category: "General" }).label,
    "Likely match",
  );
  assert.equal(status(so, "2026-06-30"), "Announced");
  assert.equal(status(so, "2026-07-01"), "Open");
  assert.equal(status(so, "2026-07-21"), "Closing soon");
  assert.equal(status(so, "2026-07-22"), "Past");
  assert.equal(status(sebi, "2027-01-30"), "Check update");
  assert.equal(iso("2026-02-29"), false);
});
test("no opening from incomplete or estimated dates", () => {
  assert.equal(status({ end: "2027-03-20" }, "2027-03-01"), "Update");
  assert.equal(status(cycles[2], "2027-07-02"), "Expected");
});
test("dates remain ordered, deduplicated and distinguish estimates", () => {
  const list = roles(require("./seed.json"));
  assert.equal(list.filter((j) => j.url === sebi.url).length, 2);
  assert.notEqual(key(sebi), key(generalSEBI));
  assert.notEqual(key(plannedRoles[0]), key(plannedRoles[1]));
  assert.deepEqual(
    events(list)
      .filter((e) => e.j.org !== "SBI")
      .map((e) => e.date),
    [
      "2026-07-01",
      "2026-07-21",
      "2026-12-04",
      "2026-12-24",
      "2027-01-18",
      "2027-01-29",
      "2027-01-29",
      "2027-07-01",
    ],
  );
  assert.equal(
    tasks("2027-01-29").reduce((s, [, n]) => s + n, 0),
    150,
  );
});
test("general stream requires university marks or explicit fallback", () => {
  const applicant = { ...p, dob: "2001-03-03", score: "8.0" };
  assert.equal(report(generalSEBI, applicant).label, "Check profile");
  assert.equal(
    report(generalSEBI, { ...applicant, percent: "59.99", fallback: true })
      .label,
    "Check profile",
  );
  assert.equal(
    report(generalRBI, { ...applicant, percent: "55" }).label,
    "Likely match",
  );
  assert.equal(
    report(generalSEBI, { ...applicant, fallback: true }).label,
    "Likely match",
  );
  assert.equal(
    report(generalRBI, { ...applicant, score: "6.24", fallback: true }).label,
    "Check profile",
  );
  assert.equal(
    report(generalRBI, { ...applicant, dob: "1995-12-01", percent: "72" })
      .label,
    "Outside criteria",
  );
  assert.equal(
    report(generalRBI, { ...applicant, dob: "1995-12-02", percent: "72" })
      .label,
    "Likely match",
  );
  assert.equal(status(generalRBI, "2026-12-26"), "Past");
  assert.equal(status(plannedRoles[0], "2027-02-01"), "Planned");
  assert.equal(report(plannedRoles[1], applicant).label, "Review notice");
});
test("incomplete profile cannot pass and experience is post-graduation", () => {
  assert.equal(report(so, {}).label, "Check profile");
  assert.equal(
    report({ ...so, months: 24 }, { ...p, joined: "2021-01-01" }).label,
    "Outside criteria",
  );
});
const { guide } = require("./assistant.ts");
const all = roles(require("./seed.json"));
const date = "2026-12-26";
const applicant = {
  ...p,
  dob: "2002-06-28",
  grad: "2025-08-01",
  joined: "2025-06-01",
  percent: "78",
};
test("SBI reported openings are distinct from verified applications", () => {
  const a = guide("SBI eligibility", all, applicant, date);
  assert.equal(a.jobs.length, 5);
  assert.match(a.summary, /outside/);
  assert.equal(a.jobs.filter((j) => status(j, date) === "Reported").length, 2);
  assert.equal(
    a.jobs.filter((j) => report(j, applicant).label === "Outside criteria")
      .length,
    3,
  );
  assert.equal(guide("SBI PO", all, applicant, date).jobs.length, 1);
  assert.equal(guide("SBI upcoming", all, applicant, date).jobs.length, 0);
  assert.equal(
    guide("upcoming roles", all, applicant, date).jobs.some(
      (j) => j.org === "SBI",
    ),
    false,
  );
});
test("assistant respects bank, stream, follow-ups and closed cycles", () => {
  const a = guide("upcoming general roles", all, applicant, date);
  assert.ok(a.jobs.length >= 3);
  assert.ok(a.jobs.every((j) => j.stream === "General"));
  assert.equal(guide("salary", all, applicant, date, "RBI").scoped, "RBI");
  assert.equal(
    guide("SEBI IT eligibility", all, applicant, date).jobs[0].posts,
    10,
  );
  assert.equal(
    guide("SBI Clerk", all, applicant, date).jobs[0].ref,
    "CRPD/CR/2026-27/17",
  );
});
