import { guide, explain, dateLine } from "./assistant";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, G } from "react-native-svg";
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
  monthLabel,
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
    [section, sectionSet] = useState("Today"),
    [more, expand] = useState(false),
    [orgFilter, setOrg] = useState("Any"),
    [edit, editing] = useState(false),
    [agenda, agendaSet] = useState("All dates"),
    [lesson, lessonSet] = useState(false),
    [answerId, answerSet] = useState(""),
    [coverage, coverageSet] = useState(false),
    [filter, choose] = useState("All"),
    [search, query] = useState(""),
    [term, terms] = useState("Any type"),
    [busy, loading] = useState(false),
    [offline, fail] = useState(false),
    [month, move] = useState(day.slice(0, 7)),
    [question, questionSet] = useState(""),
    [asked, setAsked] = useState(""),
    [context, setContext] = useState(""),
    [prior, setPrior] = useState(""),
    [limit, setLimit] = useState(4),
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
        !["Past", "Watch", "Update", "Check update", "Reported"].includes(
          status(j, day),
        ),
    ),
    hot = active.filter((j) =>
      ["Closing soon", "Open"].includes(status(j, day)),
    ),
    soon = active.filter((j) => !hot.includes(j)),
    closing = hot.filter((j) => status(j, day) === "Closing soon"),
    matches = active.filter((j) => report(j, p).label === "Likely match"),
    news = list.filter((j) =>
      ["Update", "Check update", "Reported"].includes(status(j, day)),
    ),
    allDates = events(list).filter(
      (e) =>
        (!e.j.secondary || saved(e.j)) &&
        (e.label !== "Exam" || stateForExam(e.j)),
    );
  function stateForExam(j: Role) {
    return !!stage(j) || saved(j) || status(j, day) !== "Past";
  }
  const follows = (j: Role) => p.marks["remind:" + key(j)] ?? saved(j);
  const watchKeys = list.filter(follows).map(key).join("|");
  async function remind(j: Role) {
    const marks = {
      ...p.marks,
      ["remind:" + key(j)]: !(p.enabled && follows(j)),
    };
    if (!p.enabled) {
      try {
        await schedule({ ...p, marks });
        update({ enabled: true, marks });
        Alert.alert(
          "Alerts enabled",
          "Change daily briefings and study times in Profile.",
        );
      } catch (e) {
        Alert.alert(String(e));
      }
    } else update({ marks });
  }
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
    setOrg("Any");
    expand(false);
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
            {j.plannedMonth
              ? monthLabel(j) + " · Indicative month"
              : j.notice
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
                j.posts ? j.posts + " posts" : "",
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
    SBI: list.filter((j) => j.org === "SBI" && !j.watch),
    General: [
      ...hot,
      ...soon,
      ...news,
      ...list.filter((j) => state(j) === "Past"),
    ].filter((j) => j.stream === "General"),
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
      (orgFilter === "Any" || j.org === orgFilter) &&
      (term === "Any type" || j.terms === term) &&
      [j.org, j.title, j.kind, j.note]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  const planToday = tasks(day),
    doneToday = planToday.reduce(
      (n, [k, m]) => n + (p.marks[day + k] ? m : 0),
      0,
    );
  const future = allDates.filter((e) => e.date >= day);
  const next =
    [...hot].sort((a, b) => a.end!.localeCompare(b.end!))[0] ||
    future.find((e) => e.label !== "Exam" && (e.j.notice || e.j.start))?.j ||
    soon.find((j) => !j.plannedMonth);
  function band(label: string, action: string, fn: () => void) {
    return (
      <V style={{ ...row, justifyContent: "space-between", marginVertical: 8 }}>
        <T style={{ ...h, fontSize: 17, flex: 1 }}>{label}</T>
        <P hitSlop={8} onPress={fn}>
          <T style={tag}>{action}</T>
        </P>
      </V>
    );
  }
  function item(
    label: string,
    sub: string,
    left: React.ReactNode,
    on: () => void,
  ) {
    return (
      <P style={{ ...row, paddingVertical: 12 }} onPress={on}>
        {left}
        <V style={{ flex: 1, gap: 3 }}>
          <T style={{ ...h, fontSize: 15 }}>{label}</T>
          <T style={small}>{sub}</T>
        </V>
        <Icon name="chevron-forward" size={17} color={muted} />
      </P>
    );
  }
  function stripe(labels: string[], value: string, on: (v: string) => void) {
    return (
      <V
        style={{
          ...wrap,
          borderBottomColor: line,
          borderBottomWidth: 1,
          marginBottom: 13,
          columnGap: 16,
        }}
      >
        {labels.map((l) => (
          <P
            onPress={() => on(l)}
            key={l}
            style={{
              paddingVertical: 12,
              borderBottomWidth: 2,
              borderBottomColor: value === l ? blue : "transparent",
            }}
          >
            <T
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: value === l ? blue : muted,
              }}
            >
              {l}
            </T>
          </P>
        ))}
      </V>
    );
  }
  function searchField(home = false) {
    const style = {
      ...row,
      backgroundColor: surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: line,
      paddingHorizontal: 14,
      minHeight: 48,
    };
    return home ? (
      <P onPress={() => browse("All")} style={style}>
        <Icon name="search" size={19} color={muted} />
        <T style={body}>Search IT and general banking roles</T>
      </P>
    ) : (
      <V style={row}>
        <V style={{ ...style, flex: 1 }}>
          <Icon name="search" size={18} color={muted} />
          <TextInput
            autoCorrect={false}
            style={{ color: ink, flex: 1, fontSize: 15 }}
            value={search}
            onChangeText={query}
            placeholder="Bank or role"
            placeholderTextColor={muted}
          />
          {!!search && (
            <P onPress={() => query("")}>
              <Icon name="close-circle" color={blue} size={18} />
            </P>
          )}
        </V>
        <P
          accessibilityLabel="More filters"
          style={{ padding: 12, backgroundColor: soft, borderRadius: 25 }}
          onPress={() => expand(!more)}
        >
          <Icon name="options-outline" size={20} color={blue} />
        </P>
      </V>
    );
  }
  function dateTile(e: (typeof future)[number]) {
    const estimated = !!e.j.estimate;
    return item(
      e.j.org + " · " + (estimated ? "IT Officer" : e.j.title),
      estimated
        ? "Jul–Aug 2027 · Estimate"
        : e.date.slice(0, 4) + " · " + e.label,
      <V
        style={{
          width: 46,
          height: 50,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: estimated ? "#ffedcb" : soft,
          borderRadius: 12,
        }}
      >
        <T style={{ ...h, color: estimated ? "#814707" : blue }}>
          {estimated ? "Jul" : e.date.slice(8)}
        </T>
        <T
          style={{ ...tag, fontSize: 10, color: estimated ? "#814707" : blue }}
        >
          {estimated
            ? "AUG"
            : new Date(e.date)
                .toLocaleDateString("en-US", {
                  month: "short",
                  timeZone: "UTC",
                })
                .toUpperCase()}
        </T>
      </V>,
      () => detail(e.j),
    );
  }
  const inset = { ...card, paddingVertical: 2, gap: 0, marginBottom: 7 };
  function home() {
    const dt =
      next &&
      (next.notice ||
        (next.start && next.start > day ? next.start : next.end) ||
        next.estimate);
    return (
      <>
        {searchField(true)}
        {next && dt ? (
          <LinearGradient
            colors={["#0e2854", "#123e71", "#125c76"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0.3 }}
            style={{
              padding: 18,
              borderRadius: 20,
              marginTop: 14,
              gap: 7,
              overflow: "hidden",
            }}
          >
            <V
              pointerEvents="none"
              style={{
                position: "absolute",
                right: -27,
                top: 33,
                opacity: 0.42,
              }}
            >
              <Svg width={160} height={140} viewBox="0 0 160 140">
                <G stroke="#7de3d5" strokeWidth={1} fill="none">
                  <Circle cx={83} cy={75} r={64} />
                  <Circle cx={83} cy={75} r={54} />
                  <G transform="rotate(-6 80 70)" fill="#153e6b">
                    <Path d="M12 54L75 20 138 54Z M16 58H133V63H16Z M12 103H138V108H12Z M6 111H144V116H6Z" />
                    <Path d="M31 49L75 26 118 49Z" />
                    <Circle cx={75} cy={39} r={5} />
                    {[23, 44, 66, 88, 110].map((x) => (
                      <Path
                        key={x}
                        d={
                          "M" + x + " 66h14v4h-2v27h2v4h-14v-4h2V70h-2Z m7 6v23"
                        }
                      />
                    ))}
                  </G>
                </G>
              </Svg>
            </V>
            <V style={row}>
              <T
                style={{
                  ...tag,
                  color: "#8af1ce",
                  letterSpacing: 1.1,
                  fontSize: 11,
                  flex: 1,
                }}
              >
                {next.estimate
                  ? "PLANNING ESTIMATE"
                  : next.notice
                    ? "OFFICIAL ANNOUNCEMENT"
                    : state(next).toUpperCase()}
              </T>
              <P
                accessibilityLabel="Save role"
                hitSlop={9}
                onPress={() => toggle(key(next))}
              >
                <Icon
                  name={saved(next) ? "bookmark" : "bookmark-outline"}
                  size={23}
                  color="white"
                />
              </P>
            </V>
            <T style={{ ...h, fontSize: 23, color: "white" }}>
              {next.notice && next.org === "SEBI" && !next.stream
                ? "SEBI Grade A · IT"
                : next.org + " · " + next.title}
            </T>
            <T style={{ ...body, color: "#d6eaff" }}>
              {next.posts ? next.posts + " posts · " : ""}
              {next.pay || next.terms || "Verify dates on the official portal"}
            </T>
            <T style={{ ...h, color: "white", fontSize: 16, marginTop: 5 }}>
              {next.estimate ? "Jul–Aug 2027" : fmt(dt)}
            </T>
            <T style={{ ...body, color: "#d6eaff", fontSize: 13 }}>
              {next.estimate
                ? "Based on three previous cycles"
                : (next.end && dt === next.end
                    ? "Deadline"
                    : next.notice
                      ? "Detailed notice expected"
                      : "Registration starts") +
                  (days(dt, day) === 0
                    ? " today"
                    : " in " + days(dt, day) + " days")}
            </T>
            <V style={{ ...wrap, marginTop: 9 }}>
              <P
                style={{
                  backgroundColor: "#8cf0cf",
                  padding: 12,
                  borderRadius: 11,
                }}
                onPress={() => detail(next)}
              >
                <T style={{ fontWeight: "700", color: navy, fontSize: 13 }}>
                  View details →
                </T>
              </P>
              <P
                style={{
                  ...row,
                  padding: 11,
                  borderRadius: 11,
                  backgroundColor: "#183c64",
                  borderWidth: 1,
                  borderColor: "#627da0",
                  gap: 5,
                }}
                onPress={() => remind(next)}
              >
                <Icon name="notifications-outline" color="white" size={16} />
                <T style={{ fontWeight: "700", fontSize: 13, color: "white" }}>
                  {p.enabled && follows(next) ? "Reminder set" : "Remind me"}
                </T>
              </P>
            </V>
          </LinearGradient>
        ) : (
          empty("No confirmed dates ahead. Check your watchlist.")
        )}
        {band("Recruitment timeline", "Calendar", () => {
          agendaSet("All dates");
          navigate(2);
        })}
        <V style={inset}>
          {future.slice(0, 3).map((e, i) => (
            <V
              key={key(e.j) + e.label}
              style={{ borderTopWidth: i ? 1 : 0, borderColor: line }}
            >
              {dateTile(e)}
            </V>
          ))}
          {!future.length &&
            button("View watchlist", () => browse("Watchlist"))}
        </V>
        {band("General banking roles", "View all", () => browse("General"))}
        <V style={inset}>
          {soon
            .filter((j) => j.stream === "General")
            .map((j) => (
              <V key={key(j)}>
                {item(
                  j.org + " · " + j.title,
                  j.plannedMonth
                    ? monthLabel(j) + " · Indicative"
                    : fmt(j.notice || j.start) + " · " + report(j, p).label,
                  <Icon name="business-outline" color={blue} size={19} />,
                  () => detail(j),
                )}
              </V>
            ))}
          {!soon.some((j) => j.stream === "General") &&
            button("Review notices", () => browse("General"))}
        </V>
        {band("Latest update", "See all", () => browse("Updates"))}
        {news.length ? (
          <V style={inset}>
            {item(
              news[0].org + " · " + (news[0].kind || "Notice"),
              news[0].title.slice(0, 78),
              <Icon name="document-text-outline" size={20} color={muted} />,
              () => detail(news[0]),
            )}
          </V>
        ) : (
          empty("No recent updates")
        )}
        {band("Today’s practice", "Prepare", () => {
          sectionSet("Today");
          navigate(3);
        })}
        <V style={inset}>
          {item(
            planToday[0][0],
            doneToday + " of 150 minutes · IT practice",
            <V
              style={{
                width: 48,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Svg width={48} height={48} style={{ position: "absolute" }}>
                <Circle
                  cx="24"
                  cy="24"
                  r="21"
                  stroke={line}
                  fill="none"
                  strokeWidth={5}
                />
                <Circle
                  cx="24"
                  cy="24"
                  r="21"
                  stroke="#13b68b"
                  fill="none"
                  strokeWidth={5}
                  strokeDasharray={[132, 132]}
                  strokeDashoffset={132 * (1 - doneToday / 150)}
                  transform="rotate(-90 24 24)"
                />
              </Svg>
              <T style={{ ...small, color: ink }}>
                {Math.round(doneToday / 1.5)}%
              </T>
            </V>,
            () => {
              sectionSet("Today");
              navigate(3);
            },
          )}
        </V>
        {band("SBI recruitment", "See all", () => browse("SBI"))}
        <V style={inset}>
          {item(
            "Check my SBI eligibility",
            "Compare experience, age and degree",
            <Icon name="business-outline" color={blue} size={20} />,
            () => {
              show(true);
              chat("SBI eligibility");
            },
          )}
        </V>
        {band("Source checks", coverage ? "Hide" : "All portals", () =>
          coverageSet(!coverage),
        )}
        <V style={card}>
          {Object.entries(portals)
            .filter(([k]) => coverage || ["SBI", "RBI"].includes(k))
            .map(([k, v]) => (
              <P key={k} onPress={() => open(v)} style={row}>
                <T style={tag}>{k} ↗</T>
                <T style={{ ...small, flex: 1, textAlign: "right" }}>
                  {p.feed.sources[k] || "Unchecked"}
                </T>
              </P>
            ))}
          <T style={small}>{p.feed.checked || "Pull to refresh"}</T>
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
      ["Vacancies", j.posts?.toString()],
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
          {j.plannedMonth && (
            <T style={tag}>
              {monthLabel(j)} · Indicative notification month only
            </T>
          )}
          {j.end && days(j.end, day) >= 0 && (
            <T style={tag}>{days(j.end, day)} days until deadline</T>
          )}
          {button(
            j.secondary
              ? "Check SBI listing ↗"
              : j.watch || j.estimate
                ? "Official recruitment portal ↗"
                : "Official notice ↗",
            () => open(j.url),
            true,
          )}
          {j.ref && <T style={tag}>{j.ref}</T>}
          {j.secondary && (
            <T style={body}>
              Secondary report · confirm on SBI Careers before acting. The
              official link may be unavailable.
            </T>
          )}
          {j.refs?.map(([label, url]) => button(label + " ↗", () => open(url)))}
          {j.apply &&
            hot.includes(j) &&
            button("Apply on official site ↗", () => open(j.apply!), true)}
          {button(saved(j) ? "Remove from saved" : "Save role", () =>
            toggle(key(j)),
          )}
          {allDates.some((e) => e.date >= day && key(e.j) === key(j)) &&
            button(
              p.enabled && follows(j) ? "Remove reminder" : "Remind me",
              () => remind(j),
            )}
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
          {button("Edit profile", () => {
            editing(true);
            navigate(4);
          })}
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
        {j.stream !== "General" &&
          ["SEBI", "IBPS"].includes(j.org) &&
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
  function monthGrid() {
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
  function calendar() {
    const shown = future.filter(
      (e) =>
        agenda === "All dates" ||
        (agenda === "Official only" && !e.j.estimate && !e.j.secondary) ||
        (agenda === "Reminders" && p.enabled && follows(e.j)),
    );
    return (
      <>
        {stripe(["All dates", "Official only", "Reminders"], agenda, agendaSet)}
        {agenda !== "Reminders" &&
          soon
            .filter((j) => j.plannedMonth)
            .map((j) => (
              <V key={key(j)} style={inset}>
                {item(
                  j.org + " · " + j.title,
                  monthLabel(j) + " · Indicative month, date pending",
                  <Icon name="calendar-outline" size={20} color={blue} />,
                  () => detail(j),
                )}
              </V>
            ))}
        {shown.map((e) => (
          <V key={key(e.j) + e.label}>
            {title(
              e.j.estimate
                ? "July–August 2027"
                : new Date(e.date).toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  }),
            )}
            <V style={card}>
              <T style={tag}>
                {e.j.secondary
                  ? "REPORTED DATE"
                  : e.j.estimate
                    ? "HISTORICAL ESTIMATE"
                    : "OFFICIAL DATE"}
              </T>
              {dateTile(e)}
              <T style={body}>
                {e.j.estimate
                  ? e.j.note
                  : days(e.date, day) +
                    " days away · Check the official notice for changes."}
              </T>
              {button(
                p.enabled && follows(e.j) ? "Remove reminder" : "Set reminder",
                () => remind(e.j),
              )}
            </V>
          </V>
        ))}
        {!shown.length && empty("No upcoming dates in this view.")}
        {title("Month view")}
        {monthGrid()}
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
    const [lessonText, prompt, choices, correct, reason] =
      lessons[new Date(day).getUTCDay()];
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
        {stripe(["SEBI", "IBPS SO", "IBPS RRB"], org, (v) =>
          pick(["SEBI", "IBPS SO", "IBPS RRB"].indexOf(v)),
        )}
        {stripe(
          ["Today", "Syllabus", "History", "Practice"],
          section,
          sectionSet,
        )}
        {section === "Today" ? (
          <>
            <LinearGradient
              colors={["#0e2854", "#125c76"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0.4 }}
              style={{ padding: 19, borderRadius: 19, gap: 9 }}
            >
              <T style={{ ...tag, color: mint }}>
                {org} · {titleText}
              </T>
              <T style={{ ...h, color: "white", fontSize: 23 }}>
                Today’s study plan
              </T>
              <T style={{ ...body, color: "#d6eaff" }}>
                {progress} of 150 minutes complete
              </T>
              <V
                style={{
                  height: 6,
                  borderRadius: 5,
                  backgroundColor: "#456889",
                }}
              >
                <V
                  style={{
                    height: 6,
                    borderRadius: 5,
                    backgroundColor: mint,
                    width: (progress / 1.5 + "%") as any,
                  }}
                />
              </V>
            </LinearGradient>
            {title("Technical lesson")}
            <V style={card}>
              <T style={tag}>TECHNICAL · 60 MIN</T>
              <T style={h}>{plan[0][0]}</T>
              <T style={body}>{lessonText}</T>
              {button(lesson ? "Hide question" : "Try a question →", () =>
                lessonSet(!lesson),
              )}
              {lesson && (
                <>
                  <T style={body}>{prompt}</T>
                  {options(choices, answerId, answerSet)}
                  {!!answerId && (
                    <T style={tag}>
                      {answerId === correct ? "Correct. " : "Try again. "}
                      {reason}
                    </T>
                  )}
                </>
              )}
              {check(day + plan[0][0], "Mark technical session complete")}
            </V>
            {title("Next up")}
            <V style={card}>
              {plan
                .slice(1)
                .map(([k, v]) => check(day + k, k + " · " + v + " min"))}
            </V>
          </>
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
          <V style={row}>
            <V
              style={{
                width: 52,
                height: 52,
                backgroundColor: "#8cf0cf",
                borderRadius: 26,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T style={{ ...h, color: navy }}>
                {p.name
                  .trim()
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2) || "IT"}
              </T>
            </V>
            <V style={{ flex: 1 }}>
              <T style={h}>{p.name || "Your profile"}</T>
              <T style={small}>Banking IT & general · Pan India</T>
            </V>
            {button(edit ? "Done" : "Edit", () => editing(!edit))}
          </V>
          {!edit ? (
            [
              ["Degree", p.degree],
              ["CGPA", p.score],
              ["Category", p.category],
              ["Experience", iso(p.joined) ? "Since " + fmt(p.joined) : ""],
            ].map(([k, v]) => (
              <V style={row} key={k}>
                <T style={{ ...body, flex: 1 }}>{k}</T>
                <T style={{ ...tag, color: ink }}>{v || "Add details"}</T>
              </V>
            ))
          ) : (
            <>
              <T style={body}>
                Stored on this phone. Use the degree result date and the first
                day of relevant full-time work.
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
              {options(
                ["B.Tech CSE", "B.Tech IT", "Other"],
                p.degree,
                (degree) => update({ degree }),
              )}
              {field("Aggregate CGPA out of 10", p.score, (score) =>
                update({ score }),
              )}
              {field(
                "Official aggregate percentage, if available",
                p.percent,
                (percent) => update({ percent }),
              )}
              <T style={small}>
                Use your university’s conversion. Only use the notice’s CGPA
                table if the university has no conversion rule.
              </T>
              {button(
                p.fallback
                  ? "✓ No university conversion rule"
                  : "My university has no conversion rule",
                () => update({ fallback: !p.fallback }),
                p.fallback,
              )}
              <T style={small}>Category</T>
              {options(
                ["General", "OBC-NCL", "SC", "ST", "EWS", "Other"],
                p.category,
                (category) => update({ category }),
              )}
            </>
          )}
          {button(p.dark ? "Use light theme" : "Use dark theme", () =>
            update({ dark: !p.dark }),
          )}
        </V>
        <V style={card}>
          {item(
            "Saved jobs",
            list.filter(saved).length + " saved",
            <Icon name="bookmark-outline" size={20} color={blue} />,
            () => browse("Saved"),
          )}
          {item(
            "My reminders",
            "View scheduled dates",
            <Icon name="notifications-outline" size={20} color={blue} />,
            () => {
              agendaSet("Reminders");
              navigate(2);
            },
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
    if (!q.trim() || thinking) return;
    const a = guide(q, list, p, day, context);
    setPrior(context);
    setContext(a.scoped);
    setAsked(q.trim());
    questionSet("");
    setLimit(4);
    result("");
    if (!ai || a.supported) return;
    think(true);
    try {
      const generated = await ask(q, list);
      result(
        generated
          .replace(/https?:[^ ]+/g, "")
          .replace(/[*#]/g, "")
          .slice(0, 700),
      );
    } catch {
      result("Gemini could not answer. Try one of the local searches below.");
    } finally {
      think(false);
    }
  }
  function assistant() {
    const a = guide(asked, list, p, day, prior);
    return (
      <>
        <V style={card}>
          <V style={row}>
            <Icon name="sparkles" color={blue} size={21} />
            <T style={{ ...tag, flex: 1 }}>
              {ai ? "Gemini + local matching" : "On-device matching"}
            </T>
            {!!asked && (
              <P
                hitSlop={8}
                onPress={() => {
                  setAsked("");
                  setPrior("");
                  setContext("");
                  result("");
                }}
              >
                <T style={tag}>New search</T>
              </P>
            )}
          </V>
          {!asked && (
            <>
              <T style={{ ...h, fontSize: 22 }}>
                What would you like to check?
              </T>
              <T style={body}>
                Compare roles, deadlines and requirements with your profile. You
                can ask a follow-up about the same bank.
              </T>
            </>
          )}
          <V
            style={{
              ...row,
              backgroundColor: bg,
              borderRadius: 14,
              paddingHorizontal: 10,
            }}
          >
            <TextInput
              multiline={false}
              accessibilityLabel="Ask about recruitment"
              style={{ flex: 1, fontSize: 15, color: ink, minHeight: 50 }}
              placeholderTextColor={muted}
              placeholder={
                context
                  ? "Ask about " + context + "…"
                  : "Can I apply for SBI PO?"
              }
              value={question}
              onChangeText={questionSet}
              onSubmitEditing={() => chat(question)}
              returnKeyType="send"
            />
            <P
              disabled={thinking}
              accessibilityLabel="Send question"
              onPress={() => chat(question)}
              style={{ padding: 10, borderRadius: 14, backgroundColor: navy }}
            >
              <Icon name="arrow-up" color="white" size={20} />
            </P>
          </V>
          <V style={wrap}>
            {[
              "SBI eligibility",
              "Upcoming roles",
              "Open today",
              "My matches",
            ].map((q) => button(q, () => chat(q), q === asked))}
          </V>
        </V>
        {!!asked && (
          <>
            <V style={{ ...card, backgroundColor: navy, borderWidth: 0 }}>
              <T style={{ ...tag, color: mint }}>{asked}</T>
              {thinking ? (
                <ActivityIndicator color={mint} />
              ) : (
                <T
                  style={{
                    ...body,
                    color: "white",
                    fontSize: 16,
                    lineHeight: 24,
                  }}
                >
                  {answer || a.summary}
                </T>
              )}
              {!!a.scoped && (
                <T style={{ ...small, color: "#c5dcff" }}>
                  {a.scoped} · {p.feed.sources[a.scoped] || "Cached records"}
                </T>
              )}
              <T style={{ ...small, color: "#c5dcff" }}>
                {offline ? "Offline · " : ""}
                {p.feed.checked || "Bundled records"}
              </T>
            </V>
            {(!p.dob || !p.grad) &&
              button("Complete my eligibility profile", () => {
                editing(true);
                navigate(4);
              })}
            {a.jobs.slice(0, limit).map((j) => {
              const match = report(j, p);
              return (
                <V key={key(j)} style={{ ...card, marginTop: 6 }}>
                  <V style={row}>
                    <T style={{ ...tag, flex: 1 }}>
                      {j.org} · {j.stream || j.kind || "Notice"}
                    </T>
                    {badge(j)}
                  </V>
                  <T style={h}>{j.title}</T>
                  <T style={tag}>{dateLine(j, day)}</T>
                  {!!a.property && (
                    <T style={body}>
                      {j[a.property] || "Not specified in the available data"}
                    </T>
                  )}
                  <T style={{ ...body, color: ink }}>
                    {state(j) === "Past" ? "Past cycle · " : ""}
                    {match.label}
                  </T>
                  <T style={body}>{explain(j, p)}</T>
                  {j.secondary && (
                    <T style={small}>Secondary sources · verify with SBI</T>
                  )}
                  <V style={wrap}>
                    {button("Details & sources", () => detail(j), true)}
                    {button(saved(j) ? "Saved ✓" : "Save", () =>
                      toggle(key(j)),
                    )}
                  </V>
                </V>
              );
            })}
            {a.jobs.length > limit &&
              button("Show " + (a.jobs.length - limit) + " more", () =>
                setLimit(a.jobs.length),
              )}
            {!!a.scoped && (
              <V style={{ ...wrap, marginTop: 10 }}>
                {["Eligibility", "Salary", "Past roles"].map((q) =>
                  button(a.scoped + " " + q, () => chat(a.scoped + " " + q)),
                )}
              </V>
            )}
          </>
        )}
        {!asked && (
          <V style={inset}>
            {[
              "SBI data scientist",
              "RBI Grade A",
              "SEBI IT eligibility",
              "Upcoming general roles",
            ].map((q) => (
              <V key={q}>
                {item(
                  q,
                  "",
                  <Icon name="search" color={blue} size={18} />,
                  () => chat(q),
                )}
              </V>
            ))}
          </V>
        )}
      </>
    );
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
        ) : null}
        <V style={{ flex: 1 }}>
          <T style={small}>
            {offline
              ? "Offline · cached data"
              : busy
                ? "Refreshing…"
                : tab === 0
                  ? new Date(day).toLocaleDateString("en-IN", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "UTC",
                    })
                  : "JobRadar"}
          </T>
          <T style={{ ...h, fontSize: 24 }} numberOfLines={1}>
            {screen}
          </T>
        </V>
        {!job && !bot && (
          <>
            <P
              accessibilityLabel="Ask JobRadar"
              hitSlop={7}
              onPress={() => show(true)}
              style={{ padding: 10 }}
            >
              <Icon name="sparkles-outline" color={blue} size={21} />
            </P>
            <P
              accessibilityLabel="Reminders"
              onPress={() => {
                agendaSet("Reminders");
                navigate(2);
              }}
              style={{
                padding: 10,
                borderRadius: 24,
                backgroundColor: surface,
                borderWidth: 1,
                borderColor: line,
              }}
            >
              <Icon name="notifications-outline" color={ink} size={21} />
            </P>
          </>
        )}
      </V>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        key={job ? key(job) : bot ? "assistant" : tab}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 26 }}
        refreshControl={
          <RefreshControl refreshing={busy} onRefresh={refresh} />
        }
      >
        {job ? (
          view(job)
        ) : bot ? (
          assistant()
        ) : tab === 0 ? (
          home()
        ) : tab === 1 ? (
          <>
            {searchField()}
            {stripe(
              ["All", "SBI", "General", "Upcoming", "Updates", "Saved"],
              filter,
              choose,
            )}
            {filter === "SBI" && (
              <V style={card}>
                <T style={tag}>{p.feed.sources.SBI || "SBI records"}</T>
                <T style={body}>
                  Reported dates come from secondary sources. Check the
                  advertisement number with SBI. Past cycles are for planning
                  only.
                </T>
                {button("Match SBI roles to my profile", () => {
                  show(true);
                  chat("SBI eligibility");
                })}
              </V>
            )}
            {filter === "General" && (
              <T style={{ ...body, marginBottom: 12 }}>
                Check your graduate marks in Profile. Only likely matches have
                passed the available checks. Planned roles await final criteria.
              </T>
            )}
            {more && (
              <V style={card}>
                <T style={h}>More filters</T>
                {options(
                  [
                    "Open",
                    "Likely matches",
                    "Closing soon",
                    "Watchlist",
                    "Past",
                  ],
                  filter,
                  choose,
                )}
                {options(["Any type", "Regular", "Contract"], term, terms)}
                {options(["Any", ...Object.keys(portals)], orgFilter, setOrg)}
                {button("Clear filters", () => browse("All"))}
              </V>
            )}
            {(orgFilter !== "Any" ||
              term !== "Any type" ||
              ![
                "All",
                "SBI",
                "General",
                "Upcoming",
                "Updates",
                "Saved",
              ].includes(filter)) &&
              button([filter, orgFilter, term].join(" · ") + " ×", () =>
                browse("All"),
              )}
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
            <V
              style={{
                backgroundColor: tab === i ? soft : surface,
                paddingHorizontal: 13,
                paddingVertical: 5,
                borderRadius: 18,
              }}
            >
              <Icon
                name={icons[i]}
                color={tab === i ? blue : muted}
                size={20}
              />
            </V>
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

const lessons: [string, string, string[], string, string][] = [
  [
    "Try the five questions under Practice without notes. For each error, write down the rule you missed and solve a similar problem.",
    "Which data structure processes tasks in arrival order?",
    ["Stack", "Queue", "Heap"],
    "Queue",
    "FIFO serves the earliest arrival first.",
  ],
  [
    "A LEFT JOIN keeps every row in the left table. With no matching orders, the customer still appears with NULL order fields. Indexing orders.customer_id can speed up matching.",
    "Which join keeps only rows matching on both sides?",
    ["LEFT JOIN", "INNER JOIN", "FULL JOIN"],
    "INNER JOIN",
    "Outer joins preserve unmatched rows.",
  ],
  [
    "A /26 network leaves six host bits in IPv4. That gives 64 addresses, including the network and broadcast addresses.",
    "How many usable hosts does a conventional /26 subnet support?",
    ["64", "62", "32"],
    "62",
    "Reserve the first and last addresses.",
  ],
  [
    "A deadlock can occur when two transactions wait for resources held by one another. Acquiring locks in a consistent order prevents cycles.",
    "Which condition does consistent lock ordering prevent?",
    ["Mutual exclusion", "Circular wait", "Hold and wait"],
    "Circular wait",
    "A fixed order prevents dependencies forming a loop.",
  ],
  [
    "A hash table maps keys to buckets. Collisions can put distinct keys in the same bucket, so comparing the original keys matters.",
    "Which structure provides expected constant-time lookup by key?",
    ["Sorted array", "Hash table", "Linked list"],
    "Hash table",
    "A well-distributed hash spreads lookups across buckets.",
  ],
  [
    "In dependency injection, a class receives dependencies externally. Tests can supply controlled implementations without calling a real database.",
    "Which technique passes a repository to a constructor?",
    ["Inheritance", "Constructor injection", "Singleton"],
    "Constructor injection",
    "The caller supplies the implementation.",
  ],
  [
    "Binary search halves the remaining range at every comparison in a sorted array. Try tracing a search for 7 in [1, 3, 5, 7, 9].",
    "What is the worst-case search time?",
    ["O(n)", "O(log n)", "O(1)"],
    "O(log n)",
    "Each comparison eliminates about half the remaining elements.",
  ],
];
