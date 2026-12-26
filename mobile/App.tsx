import React, { useEffect, useState } from "react";
import {
  View as V,
  Text as T,
  ScrollView,
  Pressable as P,
  TextInput,
  Linking,
  Alert,
  StatusBar,
  AppState,
  BackHandler,
  RefreshControl,
  ActivityIndicator,
  Share,
} from "react-native";
import { Ionicons as Icon } from "@expo/vector-icons";
import * as N from "expo-notifications";
import * as Secure from "expo-secure-store";
import * as Picker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import {
  initial,
  read,
  save,
  download,
  schedule,
  updates,
  ask,
} from "./device";
import {
  Role,
  nowDay,
  days,
  iso,
  fmt,
  portals,
  roles,
  status,
  key,
  report,
  events,
  tasks,
  historyRows,
} from "./radar";
import guides from "./guides.json";
const tabs = ["Home", "Jobs", "Calendar", "Prepare", "Profile"];
const icons = ["home", "briefcase", "calendar", "book", "person"] as const;
const row = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 10,
};
const wrap = { ...row, flexWrap: "wrap" as const, gap: 7 };
const navy = "#102954",
  mint = "#65e7ba";
const open = (u: string) =>
  Linking.openURL(u).catch(() => Alert.alert("Could not open link"));
const pad = (n: number) => String(n).padStart(2, "0");
const time = (s: string) => s.trim();
export default function App() {
  const [p, set] = useState(read),
    [day, date] = useState(nowDay),
    [tab, go] = useState(0),
    [job, detail] = useState<Role>(),
    [bot, show] = useState(false),
    [exam, pick] = useState(0),
    [section, sectionSet] = useState("Syllabus"),
    [filter, choose] = useState("All"),
    [search, query] = useState(""),
    [term, terms] = useState("Any type"),
    [busy, loading] = useState(false),
    [offline, fail] = useState(false),
    [month, move] = useState(day.slice(0, 7)),
    [question, questionSet] = useState(""),
    [answer, result] = useState(""),
    [token, secret] = useState(""),
    [ai, allow] = useState(false),
    [thinking, think] = useState(false),
    [quiz, respond] = useState<Record<string, string>>({});
  const update = (change: Partial<typeof initial>) =>
    set((old) => ({ ...old, ...change }));
  const toggle = (k: string) =>
    update({ marks: { ...p.marks, [k]: !p.marks[k] } });
  const saved = (j: Role) => !!p.marks[key(j)];
  const record = (j: Role) => p.records[key(j)] || {};
  const stage = (j: Role) =>
    record(j).stage || (p.marks["applied" + j.url] ? "Applied" : "");
  const add = (j: Role, x: (typeof p.records)[string]) =>
    update({ records: { ...p.records, [key(j)]: { ...record(j), ...x } } });
  async function refresh() {
    loading(true);
    try {
      const f = await download();
      const old = read();
      if (old.enabled) updates(old.feed, f).catch(() => {});
      update({ feed: f });
      fail(false);
    } catch {
      fail(true);
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    try {
      save(p);
    } catch {
      Alert.alert("Could not save changes on this device");
    }
  }, [p]);
  useEffect(() => {
    refresh();
    Secure.getItemAsync("gemini")
      .then((x) => allow(!!x))
      .catch(() => {});
    const a = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        date(nowDay());
        refresh();
      }
    });
    const t = setInterval(() => date(nowDay()), 60000);
    return () => {
      a.remove();
      clearInterval(t);
    };
  }, []);
  useEffect(() => {
    const b = BackHandler.addEventListener("hardwareBackPress", () => {
      if (job) detail(undefined);
      else if (bot) show(false);
      else if (tab) go(0);
      else return false;
      return true;
    });
    return () => b.remove();
  }, [job, bot, tab]);
  const list = roles(p.feed),
    active = list.filter(
      (j) =>
        !["Past", "Watch", "Update", "Check update"].includes(status(j, day)),
    ),
    hot = active.filter((j) =>
      ["Closing soon", "Open"].includes(status(j, day)),
    ),
    soon = active.filter((j) => !hot.includes(j)),
    closing = hot.filter((j) => status(j, day) === "Closing soon"),
    matches = active.filter((j) => report(j, p).label === "Likely match"),
    news = list.filter((j) =>
      ["Update", "Check update"].includes(status(j, day)),
    ),
    allDates = events(list);
  const watchKeys = list.filter(saved).map(key).join("|");
  useEffect(() => {
    if (p.enabled) {
      const t = setTimeout(
        () => schedule(p).catch(() => Alert.alert("Check reminder settings")),
        700,
      );
      return () => clearTimeout(t);
    }
  }, [watchKeys, p.feed.checked]);
  const bg = p.dark ? "#0b1628" : "#f2f5fa",
    surface = p.dark ? "#172844" : "white",
    ink = p.dark ? "#f5f8ff" : "#122748",
    muted = p.dark ? "#b7c7dd" : "#546780",
    blue = p.dark ? "#a8c6ff" : "#2356bf",
    soft = p.dark ? "#243959" : "#eaf0fc",
    line = p.dark ? "#304668" : "#e0e7f2";
  const card = {
    backgroundColor: surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: line,
  };
  const h = { fontWeight: "700" as const, fontSize: 18, color: ink },
    body = { color: muted, lineHeight: 21, fontSize: 14 },
    small = { ...body, fontSize: 12, lineHeight: 17 },
    tag = {
      ...small,
      color: blue,
      fontWeight: "700" as const,
      letterSpacing: 0.5,
    };
  const title = (s: string) => (
    <T style={{ ...h, marginTop: 12, marginBottom: 12 }}>{s}</T>
  );
  function button(label: string, on: () => void, onState = false) {
    return (
      <P
        key={label}
        accessibilityRole="button"
        onPress={on}
        style={{
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 11,
          backgroundColor: onState ? "#2557bd" : soft,
        }}
      >
        <T
          style={{
            fontWeight: "700",
            textAlign: "center",
            fontSize: 13,
            color: onState ? "white" : blue,
          }}
        >
          {label}
        </T>
      </P>
    );
  }
  const options = (
    values: string[],
    value: string,
    change: (x: string) => void,
  ) => (
    <V style={wrap}>
      {values.map((v) => button(v, () => change(v), v === value))}
    </V>
  );
  const field = (
    label: string,
    value: string,
    change: (v: string) => void,
    placeholder = "",
    password = false,
  ) => (
    <V style={{ gap: 5 }}>
      <T style={small}>{label}</T>
      <TextInput
        secureTextEntry={password}
        autoCapitalize="none"
        autoCorrect={false}
        value={value}
        onChangeText={change}
        placeholder={placeholder}
        placeholderTextColor={muted}
        style={{
          backgroundColor: bg,
          padding: 12,
          borderRadius: 11,
          color: ink,
          borderWidth: 1,
          borderColor: line,
          fontSize: 15,
        }}
      />
    </V>
  );
  const check = (k: string, label: string) => (
    <P key={k} style={{ ...row, paddingVertical: 6 }} onPress={() => toggle(k)}>
      <Icon
        name={p.marks[k] ? "checkmark-circle" : "ellipse-outline"}
        color={blue}
        size={23}
      />
      <T
        style={{
          ...body,
          color: ink,
          flex: 1,
          textDecorationLine: p.marks[k] ? "line-through" : "none",
        }}
      >
        {label}
      </T>
    </P>
  );
  function navigate(n: number) {
    show(false);
    detail(undefined);
    go(n);
  }
  function browse(f: string) {
    query("");
    terms("Any type");
    choose(f);
    navigate(1);
  }
  const state = (j: Role) => status(j, day);
  function badge(j: Role) {
    const s = state(j),
      ok = ["Open", "Announced"].includes(s),
      warn = ["Expected", "Closing soon"].includes(s);
    return (
      <T
        style={{
          ...small,
          fontWeight: "700",
          alignSelf: "flex-start",
          paddingHorizontal: 9,
          paddingVertical: 4,
          borderRadius: 8,
          color: ok ? "#00624c" : warn ? "#894907" : blue,
          backgroundColor: ok ? "#d6f8ec" : warn ? "#fff0cf" : soft,
        }}
      >
        {s}
      </T>
    );
  }
  function tile(j: Role) {
    return (
      <V style={{ ...card, padding: 0 }} key={key(j)}>
        <V style={{ ...row, paddingHorizontal: 15, paddingTop: 13 }}>
          <T style={{ ...tag, flex: 1 }}>{j.org}</T>
          {badge(j)}
          <P
            accessibilityLabel="Save opportunity"
            hitSlop={9}
            onPress={() => toggle(key(j))}
          >
            <Icon
              name={saved(j) ? "bookmark" : "bookmark-outline"}
              color={blue}
              size={22}
            />
          </P>
        </V>
        <P
          onPress={() => detail(j)}
          style={{ paddingHorizontal: 15, paddingBottom: 15, gap: 8 }}
        >
          <T numberOfLines={3} style={h}>
            {j.title}
          </T>
          <T style={body} numberOfLines={3}>
            {j.notice
              ? fmt(j.notice) + " · Detailed notice expected"
              : j.estimate
                ? "Jul–Aug 2027 · Estimate from 3 cycles"
                : j.end
                  ? "Original deadline · " + fmt(j.end)
                  : j.watch
                    ? p.feed.sources[j.org] || "Check official portal"
                    : (j.kind || "Notice") + " · Seen " + fmt(j.seen)}
          </T>
          <V style={row}>
            <T style={{ ...small, flex: 1 }}>
              {[
                j.posts ? j.posts + " IT posts" : "",
                j.terms,
                j.cut ? report(j, p).label : "",
                stage(j),
              ]
                .filter(Boolean)
                .join("  ·  ") || "Verify with official source"}
            </T>
            <Icon name="arrow-forward" color={blue} size={20} />
          </V>
        </P>
      </V>
    );
  }
  const empty = (text: string) => (
    <V style={card}>
      <T style={body}>{text}</T>
    </V>
  );
  const filters: Record<string, Role[]> = {
    All: [...hot, ...soon, ...news],
    Open: hot,
    Upcoming: soon,
    "Likely matches": matches,
    "Closing soon": closing,
    Updates: news,
    Watchlist: list.filter((j) => j.watch),
    Saved: list.filter(saved),
    Past: list.filter((j) => state(j) === "Past"),
  };
  const selected = filters[filter].filter(
    (j) =>
      (term === "Any type" || j.terms === term) &&
      [j.org, j.title, j.kind, j.note]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  function home() {
    return (
      <>
        <V
          style={{
            ...card,
            backgroundColor: navy,
            borderWidth: 0,
            padding: 19,
            gap: 14,
          }}
        >
          <T style={{ ...tag, color: mint }}>BANKING IT / INDIA</T>
          <T style={{ ...h, color: "white", fontSize: 25 }}>
            {hot.length
              ? hot.length + " open " + (hot.length === 1 ? "role" : "roles")
              : "No verified openings"}
          </T>
          <T style={{ ...body, color: "#d4e3fe" }}>
            {hot.length
              ? "Review the deadline and requirements before you apply."
              : "Check upcoming recruitment and recent notices. Some portals need manual review."}
          </T>
          <V style={row}>
            {[
              ["Upcoming", soon],
              ["Likely matches", matches],
              ["Closing soon", closing],
            ].map(([k, v]) => (
              <P
                key={String(k)}
                style={{
                  flex: 1,
                  borderLeftColor: "#557198",
                  borderLeftWidth: 1,
                  paddingLeft: 9,
                }}
                onPress={() => browse(String(k))}
              >
                <T style={{ ...h, fontSize: 23, color: "white" }}>{v.length}</T>
                <T style={{ ...small, color: "#d4e3fe" }}>{String(k)}</T>
              </P>
            ))}
          </V>
          {button(
            hot.length ? "View open jobs" : "Explore upcoming roles",
            () => browse(hot.length ? "Open" : "Upcoming"),
          )}
        </V>
        {!p.dob && (
          <P style={{ ...row, marginVertical: 4 }} onPress={() => navigate(4)}>
            <Icon name="person-circle-outline" size={22} color={blue} />
            <T style={{ ...body, flex: 1, color: blue }}>
              Set up your private profile to check eligibility →
            </T>
          </P>
        )}
        {title("Priority opportunities")}
        {[...new Set([...closing, ...matches, ...hot, ...soon])]
          .slice(0, 3)
          .map(tile)}
        {!active.length &&
          empty(
            "No verified dates ahead. Follow organisations in the watchlist.",
          )}
        {title("Recruitment updates")}
        {news.length
          ? news.slice(0, 3).map(tile)
          : empty("No recent updates in this feed.")}
        {button("See all notices", () => browse("Updates"))}
        {title("Portal coverage")}
        <V style={card}>
          <T style={body}>
            No matches can mean a portal requires manual review. Check each
            source directly.
          </T>
          {Object.entries(portals).map(([k, v]) => (
            <P key={k} onPress={() => open(v)} style={row}>
              <T style={{ ...tag, flex: 1 }}>{k} ↗</T>
              <T style={small}>{p.feed.sources[k] || "Unchecked"}</T>
            </P>
          ))}
        </V>
      </>
    );
  }
  async function attach(j: Role) {
    try {
      const r = await Picker.getDocumentAsync({ type: "application/pdf" });
      if (!r.canceled) {
        const target = new File(
          Paths.document,
          "receipt-" + Date.now() + ".pdf",
        );
        new File(r.assets[0].uri).copy(target);
        add(j, { doc: target.uri });
      }
    } catch {
      Alert.alert("Could not import PDF");
    }
  }
  function view(j: Role) {
    const r = report(j, p),
      entry = record(j);
    const info = [
      ["IT vacancies", j.posts?.toString()],
      ["OBC vacancies", j.obc?.toString()],
      ["Employment", j.terms],
      ["Pay", j.pay],
      ["Location", j.location],
      ["Eligibility cutoff", j.cut && fmt(j.cut)],
      [
        "Age range",
        j.max
          ? (j.min || "Up to") + (j.min ? "–" : " ") + j.max + " years"
          : "",
      ],
      ["Education", j.degree],
      [
        "Experience",
        j.months ? j.months + " months" : j.cut ? "No minimum listed" : "",
      ],
      ["Fee", j.fee],
      ["Selection", j.selection],
      ["Applications", j.start && fmt(j.start) + " – " + fmt(j.end)],
      ["Exam", j.exam && fmt(j.exam)],
    ];
    return (
      <>
        <V style={card}>
          {badge(j)}
          <T style={tag}>{j.org}</T>
          <T style={{ ...h, fontSize: 23 }}>{j.title}</T>
          <T style={body}>{j.note}</T>
          {j.end && days(j.end, day) >= 0 && (
            <T style={tag}>{days(j.end, day)} days until deadline</T>
          )}
          {button(
            j.watch || j.estimate
              ? "Official recruitment portal ↗"
              : "Official notice ↗",
            () => open(j.url),
            true,
          )}
          {j.apply &&
            hot.includes(j) &&
            button("Apply on official site ↗", () => open(j.apply!), true)}
          {button(saved(j) ? "Remove from saved" : "Save & follow dates", () =>
            toggle(key(j)),
          )}
          <T style={small}>Enable alerts in Profile for saved dates.</T>
        </V>
        <V style={card}>
          <T style={h}>{r.label}</T>
          {r.checks.map((c) => (
            <T key={c} style={body}>
              {c}
            </T>
          ))}
          <T style={small}>
            Preliminary assessment only. Verify the final notice, category
            documents, nationality and qualification equivalence.
          </T>
          {button("Edit profile", () => navigate(4))}
        </V>
        {!j.watch && (
          <V style={card}>
            <T style={h}>Recruitment details</T>
            {info.map(([k, v]) => (
              <V key={k} style={{ gap: 2 }}>
                <T style={small}>{k}</T>
                <T style={{ ...body, color: ink, fontWeight: "600" }}>
                  {v || "Unverified · see source"}
                </T>
              </V>
            ))}
          </V>
        )}
        {["SEBI", "IBPS"].includes(j.org) &&
          button("Explore syllabus & history", () => {
            pick(j.org === "SEBI" ? 0 : j.title.includes("RRB") ? 2 : 1);
            navigate(3);
          })}
        {title("Track application")}
        <V style={card}>
          {options(
            ["Applied", "Exam", "Interview", "Selected", "Closed", "Clear"],
            stage(j),
            (v) => {
              add(j, { stage: v === "Clear" ? "" : v });
              if (v === "Clear" && p.marks["applied" + j.url])
                set((old) => ({
                  ...old,
                  marks: { ...old.marks, ["applied" + j.url]: false },
                }));
            },
          )}
          {field("Application number · local only", entry.id || "", (id) =>
            add(j, { id }),
          )}
          {button("Attach PDF receipt", () => attach(j))}
          {entry.doc && (
            <>
              {button("Share PDF…", async () => {
                const sharing = await import("expo-sharing");
                await sharing.shareAsync(entry.doc!);
              })}
              {button("Delete local receipt", () =>
                Alert.alert("Remove the local copy?", undefined, [
                  { text: "Cancel" },
                  {
                    text: "Remove",
                    onPress: () => {
                      const f = new File(entry.doc!);
                      if (f.exists) f.delete();
                      add(j, { doc: "" });
                    },
                  },
                ]),
              )}
            </>
          )}
        </V>
      </>
    );
  }
  function calendar() {
    const [y, m] = month.split("-").map(Number),
      monthAt = (offset: number) =>
        new Date(Date.UTC(y, m - 1 + offset, 1)).toISOString().slice(0, 7);
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate(),
      start = new Date(month + "-01").getUTCDay();
    const dates = allDates.filter((e) => e.date.startsWith(month));
    return (
      <>
        <V style={card}>
          <V style={{ ...row, justifyContent: "space-between" }}>
            {button("‹", () => move(monthAt(-1)))}
            <T style={h}>
              {new Date(month + "-01").toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </T>
            {button("›", () => move(monthAt(1)))}
          </V>
          <V style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {[
              ..."SMTWTFS",
              ...Array(start).fill(""),
              ...Array.from({ length: n }, (_, i) => i + 1),
            ].map((x, i) => {
              const d = month + "-" + pad(Number(x)),
                e = dates.find((a) => a.date === d);
              return (
                <P
                  key={i}
                  disabled={!e}
                  onPress={() => e && detail(e.j)}
                  style={{
                    width: "14.28%",
                    height: 38,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: e ? "#2659bd" : d === day ? soft : surface,
                    borderRadius: 10,
                  }}
                >
                  <T
                    style={{
                      color: e ? "white" : i < 7 ? muted : ink,
                      fontWeight: d === day ? "900" : "500",
                    }}
                  >
                    {x}
                  </T>
                </P>
              );
            })}
          </V>
          {button("Jump to next event", () =>
            move(
              (allDates.find((e) => e.date >= day)?.date || day).slice(0, 7),
            ),
          )}
        </V>
        {title(dates.length ? "This month" : "Next dates")}
        {!dates.length && (
          <T style={{ ...body, marginBottom: 10 }}>
            No events recorded for this month.
          </T>
        )}
        {(dates.length ? dates : allDates.filter((e) => e.date >= day)).map(
          (e) => (
            <P
              key={key(e.j) + e.label}
              style={card}
              onPress={() => detail(e.j)}
            >
              <T style={tag}>
                {fmt(e.date)} · {e.label}
              </T>
              <T style={h}>
                {e.j.org} · {e.j.title}
              </T>
              {badge(e.j)}
            </P>
          ),
        )}
      </>
    );
  }
  function prepare() {
    const [org, titleText, year, url, analysis, bars, topics] = guides[
      exam
    ] as [
      string,
      string,
      string,
      string,
      string,
      [string, number][],
      [string, string][],
    ];
    const questions = [
      [
        "Which traversal returns sorted keys in a binary search tree?",
        "Inorder",
        "Preorder",
        "Level order",
      ],
      [
        "Which SQL clause filters grouped results?",
        "HAVING",
        "WHERE",
        "ORDER BY",
      ],
      [
        "Which protocol resolves a domain name to an address?",
        "DNS",
        "DHCP",
        "SMTP",
      ],
      [
        "Which scheduling discipline uses a time quantum?",
        "Round robin",
        "FCFS",
        "Shortest job first",
      ],
      ["Which structure follows LIFO?", "Stack", "Queue", "Heap"],
    ];
    const plan = tasks(day),
      progress = plan.reduce((s, [k, v]) => s + (p.marks[day + k] ? v : 0), 0);
    return (
      <>
        {options(["SEBI", "IBPS SO", "IBPS RRB"], org, (v) =>
          pick(["SEBI", "IBPS SO", "IBPS RRB"].indexOf(v)),
        )}
        {title(titleText)}
        {options(
          ["Syllabus", "History", "Practice", "Today"],
          section,
          sectionSet,
        )}
        <V style={{ height: 14 }} />
        {section === "Today" ? (
          <V style={card}>
            <T style={h}>{progress} of 150 minutes</T>
            {plan.map(([k, v]) => check(day + k, k + " · " + v + " min"))}
          </V>
        ) : section === "Practice" ? (
          <>
            <V style={card}>
              <T style={h}>
                IT mini mock ·{" "}
                {questions.filter(([q, a]) => quiz[q] === a).length} / 5
              </T>
              <T style={body}>
                Original practice questions. No previous paper is implied.
              </T>
              {button("Reset answers", () => respond({}))}
            </V>
            {questions.map(([q, a, b, c], i) => (
              <V key={q} style={card}>
                <T style={h}>{q}</T>
                {options(
                  [
                    [b, a, c],
                    [a, c, b],
                    [b, c, a],
                  ][i % 3],
                  quiz[q],
                  (v) => {
                    if (!quiz[q]) respond({ ...quiz, [q]: v });
                  },
                )}
                {quiz[q] && (
                  <T style={tag}>
                    {quiz[q] === a ? "Correct" : "Answer · " + a}
                  </T>
                )}
              </V>
            ))}
            {button("Official RRB sample questions ↗", () =>
              open(historyRows[2][1][3]),
            )}
          </>
        ) : section === "History" ? (
          <>
            <V style={card}>
              <T style={h}>
                {exam === 0
                  ? "IT posts advertised"
                  : exam === 1
                    ? "Registration history"
                    : "Specialist exam sources"}
              </T>
              <T style={small}>Tap a row to verify the official document.</T>
              {historyRows[exam].map(([yr, n, label, u]) => (
                <P
                  key={yr}
                  onPress={() => open(u)}
                  style={{ gap: 6, paddingVertical: 6 }}
                >
                  <T style={tag}>
                    {yr} · {n} · {label} ↗
                  </T>
                  {exam === 0 && (
                    <V
                      style={{
                        height: 9,
                        borderRadius: 6,
                        backgroundColor: blue,
                        width: ((+n / 24) * 100 + "%") as any,
                      }}
                    />
                  )}
                </P>
              ))}
              {!exam && (
                <>
                  <T style={body}>
                    2024 final IT selection minimums · UR 81.40, OBC-NCL 80.55,
                    EWS 78.70, SC 79.70, ST 80.975. These are final scores, not
                    phase cutoffs.
                  </T>
                  {button("Official cutoff report ↗", () =>
                    open(
                      "https://www.sebi.gov.in/sebi_data/careerfiles/jan-2025/1736140485965.pdf",
                    ),
                  )}
                </>
              )}
            </V>
            <V style={card}>
              <T style={h}>
                {year} ·{" "}
                {exam ? "Section marks" : "Phase II indicative weights (%)"}
              </T>
              {bars.map(([k, v]) => (
                <V key={k}>
                  <T style={body}>
                    {k} · {v}
                  </T>
                  <V
                    style={{
                      height: 6,
                      backgroundColor: blue,
                      borderRadius: 5,
                      width: ((100 * v) / bars[0][1] + "%") as any,
                    }}
                  />
                </V>
              ))}
              <T style={body}>{analysis}</T>
              {button("Original pattern ↗", () => open(url))}
            </V>
          </>
        ) : (
          <>
            <V style={card}>
              <T style={h}>
                {topics.filter(([k]) => p.marks[org + k]).length} /{" "}
                {topics.length} units
              </T>
              <T style={body}>
                Study checklist based on earlier patterns. Confirm exact
                coverage in the latest advertisement.
              </T>
              {button(year + " exam notice ↗", () => open(url))}
            </V>
            {topics.map(([k, v]) => (
              <V key={k} style={card}>
                {check(org + k, k)}
                <T style={body}>{v}</T>
                {v
                  .split(". ")
                  .filter(Boolean)
                  .map((s, i) => check(org + k + i, s))}
              </V>
            ))}
          </>
        )}
      </>
    );
  }
  function profile() {
    const tracked = list.filter(
      (j) => stage(j) || saved(j) || record(j).doc || record(j).id,
    );
    return (
      <>
        <V style={card}>
          <T style={h}>Private eligibility profile</T>
          <T style={body}>
            Stored on this phone. Use the degree result date and the first day
            of relevant full-time work.
          </T>
          {field("First name", p.name, (name) => update({ name }))}
          {(["dob", "grad", "joined"] as const).map((k, i) => (
            <V key={k}>
              {field(
                ["Birth date", "Graduation result", "Employment start"][i],
                p[k],
                (v) => update({ [k]: v.trim() }),
                "YYYY-MM-DD",
              )}
              {!!p[k] && !iso(p[k]) && <T style={tag}>Check date format</T>}
            </V>
          ))}
          <T style={small}>Degree</T>
          {options(["B.Tech CSE", "B.Tech IT", "Other"], p.degree, (degree) =>
            update({ degree }),
          )}
          {field("CGPA · for reference", p.score, (score) => update({ score }))}
          <T style={small}>Category</T>
          {options(
            ["General", "OBC-NCL", "SC", "ST", "EWS", "Other"],
            p.category,
            (category) => update({ category }),
          )}
          {button(p.dark ? "Use light theme" : "Use dark theme", () =>
            update({ dark: !p.dark }),
          )}
        </V>
        <V style={card}>
          <T style={h}>Daily alerts</T>
          <T style={body}>
            Device time for daily alerts. Saved deadlines use IST at the
            briefing hour, 7, 3 and 1 day before and on the date. New notices
            appear on refresh.
          </T>
          {field("Morning briefing", p.alertHour, (alertHour) =>
            update({ alertHour }),
          )}
          {field("Study reminder", p.hour, (hour) => update({ hour }))}
          {button(
            p.enabled ? "Update alert times" : "Enable reminders",
            async () => {
              try {
                await schedule(p);
                update({ enabled: true });
                Alert.alert("Reminders scheduled");
              } catch (e) {
                Alert.alert(String(e));
              }
            },
            true,
          )}
          {p.enabled &&
            button("Disable reminders", async () => {
              await N.cancelAllScheduledNotificationsAsync();
              update({ enabled: false });
            })}
        </V>
        <V style={card}>
          <T style={h}>Assistant · {ai ? "Gemini" : "Local"}</T>
          <T style={body}>
            Optional personal Gemini key stored in Android secure storage. With
            Gemini enabled, your question and public listings go to Google. Keep
            personal details out of questions.
          </T>
          {ai ? (
            button("Remove key", async () => {
              await Secure.deleteItemAsync("gemini");
              allow(false);
            })
          ) : (
            <>
              {field("Device API key", token, secret, "Optional", true)}
              {button("Enable Gemini", async () => {
                if (token.trim()) {
                  await Secure.setItemAsync("gemini", token.trim());
                  secret("");
                  allow(true);
                }
              })}
            </>
          )}
        </V>
        {title("My applications · " + tracked.length)}
        {tracked.length
          ? tracked.map(tile)
          : empty(
              "Save a role or add its application number to track it here.",
            )}
      </>
    );
  }
  async function chat(q: string) {
    if (!q.trim()) return;
    questionSet(q);
    think(true);
    try {
      const generated = ai ? await ask(q, list) : "";
      const found = /eligible|match/i.test(q)
        ? matches
        : /upcoming|next|expected/i.test(q)
          ? soon
          : /permanent|regular/i.test(q)
            ? active.filter((j) => j.terms === "Regular")
            : /open|apply/i.test(q)
              ? hot
              : active.filter((j) =>
                  q.toLowerCase().includes(j.org.toLowerCase()),
                );
      result(
        generated ||
          (found.length
            ? found
                .map(
                  (j) =>
                    j.org +
                    " · " +
                    j.title +
                    " · " +
                    state(j) +
                    "\n" +
                    j.note +
                    "\n" +
                    j.url,
                )
                .join("\n\n")
            : "No verified match in the current feed. Check portal coverage on Home, or use the quick questions below."),
      );
    } catch {
      result(
        "Gemini unavailable. Check your personal key or switch to local mode in Profile.",
      );
    } finally {
      think(false);
    }
  }
  const screen = job
    ? "Role details"
    : bot
      ? "Ask JobRadar"
      : tab === 0
        ? p.name
          ? "Hello, " + p.name
          : "JobRadar"
        : tabs[tab];
  return (
    <V
      style={{
        flex: 1,
        backgroundColor: bg,
        paddingTop: (StatusBar.currentHeight || 26) + 8,
      }}
    >
      <StatusBar barStyle={p.dark ? "light-content" : "dark-content"} />
      <V
        style={{
          ...row,
          paddingHorizontal: 18,
          paddingBottom: 14,
          paddingTop: 6,
        }}
      >
        {job || bot ? (
          <P
            onPress={() => {
              if (job) detail(undefined);
              else show(false);
            }}
            hitSlop={12}
          >
            <Icon name="arrow-back" size={24} color={ink} />
          </P>
        ) : (
          <V style={{ padding: 9, borderRadius: 14, backgroundColor: navy }}>
            <Icon name="radio" color={mint} size={23} />
          </V>
        )}
        <V style={{ flex: 1 }}>
          <T style={{ ...h, fontSize: 22 }} numberOfLines={1}>
            {screen}
          </T>
          <T style={small}>
            {offline
              ? "Offline · cached data"
              : busy
                ? "Refreshing…"
                : p.feed.checked
                  ? "Scan · " + p.feed.checked
                  : "Offline starter guide"}
          </T>
        </V>
        <P onPress={refresh} hitSlop={10}>
          {busy ? (
            <ActivityIndicator color={blue} />
          ) : (
            <Icon name="refresh" size={22} color={blue} />
          )}
        </P>
      </V>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        key={job ? key(job) : bot ? "assistant" : tab}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 95 }}
        refreshControl={
          <RefreshControl refreshing={busy} onRefresh={refresh} />
        }
      >
        {job ? (
          view(job)
        ) : bot ? (
          <V style={card}>
            <T style={h}>{ai ? "Gemini · public records" : "Local guide"}</T>
            <T style={body}>
              {ai
                ? "Keep personal details out of questions. Verify answers at the source."
                : "Use a quick question or enter an organisation name. Enable optional Gemini in Profile for free-form questions."}
            </T>
            {field("Question", question, questionSet, "What is upcoming?")}
            {button(
              thinking ? "Checking…" : "Ask",
              () => {
                if (!thinking) chat(question);
              },
              true,
            )}
            {answer && (
              <T selectable style={body}>
                {answer}
              </T>
            )}
            {[
              "Open today",
              "Upcoming IT roles",
              "Likely matches",
              "Regular roles",
            ].map((q) =>
              button(q, () => {
                if (!thinking) chat(q);
              }),
            )}
          </V>
        ) : tab === 0 ? (
          home()
        ) : tab === 1 ? (
          <>
            <V style={card}>
              {field(
                "Search banking & regulatory IT",
                search,
                query,
                "Bank, role or keyword",
              )}
              {options(Object.keys(filters), filter, choose)}
              {options(["Any type", "Regular", "Contract"], term, terms)}
            </V>
            <T style={{ ...small, marginBottom: 10 }}>
              {selected.length} results · Updates may include past recruitment.
              Confirm deadlines at the source.
            </T>
            {selected.length
              ? selected.map(tile)
              : empty(
                  "No matching records. Try the watchlist or clear your search.",
                )}
          </>
        ) : tab === 2 ? (
          calendar()
        ) : tab === 3 ? (
          prepare()
        ) : (
          profile()
        )}
      </ScrollView>
      {!bot && !job && (
        <P
          onPress={() => show(true)}
          accessibilityLabel="Ask JobRadar"
          style={{
            position: "absolute",
            right: 18,
            bottom: 97,
            backgroundColor: "#2057c8",
            padding: 15,
            borderRadius: 28,
            elevation: 4,
          }}
        >
          <Icon name="sparkles" color="white" size={23} />
        </P>
      )}
      <V
        style={{
          ...row,
          gap: 2,
          paddingTop: 12,
          paddingBottom: 32,
          backgroundColor: surface,
          borderTopWidth: 1,
          borderColor: line,
        }}
      >
        {tabs.map((t, i) => (
          <P
            key={t}
            onPress={() => navigate(i)}
            style={{ flex: 1, alignItems: "center", gap: 4 }}
          >
            <Icon name={icons[i]} color={tab === i ? blue : muted} size={22} />
            <T
              style={{
                fontSize: 11,
                color: tab === i ? blue : muted,
                fontWeight: "700",
              }}
            >
              {t}
            </T>
          </P>
        ))}
      </V>
    </V>
  );
}
