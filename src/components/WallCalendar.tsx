"use client";

import type { CSSProperties, Dispatch, PointerEvent, SetStateAction } from "react";
import { useEffect, useRef, useState } from "react";
import {
  ChecklistItem,
  MONTH_STORIES,
  Theme,
  ThemeId,
  THEMES,
  WEEKDAY_LABELS,
  clampYear,
  formatISODate,
  formatMonthKey,
  getMonthGrid,
  getMonthHolidays,
  getTheme,
} from "@/lib/calendar-data";

type RangeSelection = {
  start: string | null;
  end: string | null;
};

type HeroPhoto = {
  id: string;
  alt: string;
  regular: string;
  thumb: string;
  authorName: string;
  authorUrl: string;
  color: string;
};

type SavedState = {
  ownerName: string;
  themeId: ThemeId;
  selectedRange: RangeSelection;
  monthMemos: Record<string, string>;
  monthTodos: Record<string, ChecklistItem[]>;
  dayTodos: Record<string, ChecklistItem[]>;
  rangeTodos: Record<string, ChecklistItem[]>;
  dayNotes: Record<string, string>;
  rangeNotes: Record<string, string>;
  selectedHeroIds: Record<string, string>;
};

const STORAGE_KEY = "wall-calendar-studio";
const YEAR_OPTIONS = [2025, 2026, 2027, 2028];
const UNSPLASH_ACCESS_KEY =
  process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY ??
  "hq_IHUgdDeooWn4GuoAKqqdiBBwloVZqOShQKbRdd6w";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function toMonthLabel(date: Date) {
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function toDayLabel(dateKey: string | null) {
  if (!dateKey) return "Pick a day";
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function rangeKey(range: RangeSelection) {
  if (!range.start || !range.end) return "";
  return `${range.start}_${range.end}`;
}

function inSelectedRange(dateKey: string, range: RangeSelection) {
  if (!range.start || !range.end) return false;
  return dateKey > range.start && dateKey < range.end;
}

function readStorage(): SavedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedState) : null;
  } catch {
    return null;
  }
}

function monthStoryFor(date: Date) {
  return MONTH_STORIES[date.getMonth()];
}

function themeVars(theme: Theme): CSSProperties {
  return {
    ["--shell" as string]: theme.colors.shell,
    ["--shell-alt" as string]: theme.colors.shellAlt,
    ["--paper" as string]: theme.colors.paper,
    ["--ink" as string]: theme.colors.ink,
    ["--muted" as string]: theme.colors.muted,
    ["--accent" as string]: theme.colors.accent,
    ["--accent-soft" as string]: theme.colors.accentSoft,
    ["--accent-strong" as string]: theme.colors.accentStrong,
    ["--line" as string]: theme.colors.line,
    ["--shadow" as string]: theme.colors.shadow,
  };
}

function buildHeroQuery(theme: Theme, viewDate: Date) {
  const monthQueries = [
    "snowy mountain sunrise nature",
    "winter forest portrait nature",
    "spring blossom landscape portrait",
    "fresh green meadow portrait",
    "golden summer coast portrait",
    "rainy monsoon valley portrait",
    "high alpine trail summer portrait",
    "lush forest river portrait",
    "autumn hillside landscape portrait",
    "misty lake foliage portrait",
    "moody coastline clouds portrait",
    "cozy snowy pine landscape portrait",
  ];
  const seasonal = monthQueries[viewDate.getMonth()];
  const themed = theme.searchTerms[viewDate.getMonth() % theme.searchTerms.length];
  return `${seasonal}, ${themed}, scenic nature photography`;
}

async function fetchHeroPhotos(query: string) {
  const params = new URLSearchParams({
    page: "1",
    per_page: "6",
    orientation: "portrait",
    content_filter: "high",
    query,
    client_id: UNSPLASH_ACCESS_KEY,
  });

  const response = await fetch(`https://api.unsplash.com/search/photos?${params.toString()}`);
  if (!response.ok) throw new Error(`Unsplash request failed with ${response.status}`);

  const payload = (await response.json()) as {
    results?: Array<{
      id: string;
      alt_description: string | null;
      color: string | null;
      urls: { regular: string; small: string };
      user: { name: string; links: { html: string } };
    }>;
  };

  return (payload.results ?? []).map((photo) => ({
    id: photo.id,
    alt: photo.alt_description ?? "Editorial seasonal calendar cover",
    regular: photo.urls.regular,
    thumb: photo.urls.small,
    authorName: photo.user.name,
    authorUrl: photo.user.links.html,
    color: photo.color ?? "#8da3b3",
  }));
}

function AmbientBackdrop({ theme, ownerName }: { theme: Theme; ownerName: string }) {
  return (
    <div className={`ambient ambient--${theme.ambiance}`} aria-hidden="true">
      <span className="ambient__blob ambient__blob--one" />
      <span className="ambient__blob ambient__blob--two" />
      <span className="ambient__blob ambient__blob--three" />

      {theme.ambiance === "leaves" && (
        <>
          {Array.from({ length: 12 }).map((_, index) => (
            <span
              key={index}
              className="ambient__leaf"
              style={{
                left: `${5 + (index * 8.3) % 90}%`,
                animationDelay: `${index * 0.7}s`,
                animationDuration: `${6 + (index % 4) * 2}s`,
              }}
            />
          ))}
          <div className="ambient__birdTag">
            <span>{ownerName || "Studio Plan"}</span>
          </div>
        </>
      )}

      {theme.ambiance === "petals" &&
        Array.from({ length: 14 }).map((_, index) => (
          <span
            key={index}
            className="ambient__petal"
            style={{
              left: `${(index * 7.1) % 95}%`,
              animationDelay: `${index * 0.5}s`,
              animationDuration: `${5 + (index % 5) * 1.5}s`,
            }}
          />
        ))}

      {theme.ambiance === "clouds" && (
        <>
          <div className="ambient__cloud ambient__cloud--one" />
          <div className="ambient__cloud ambient__cloud--two" />
          <div className="ambient__cloud ambient__cloud--three" />
          <div className="ambient__cloud ambient__cloud--four" />
        </>
      )}

      {theme.ambiance === "fog" && (
        <>
          <div className="ambient__fog ambient__fog--one" />
          <div className="ambient__fog ambient__fog--two" />
          <div className="ambient__fog ambient__fog--three" />
        </>
      )}

      {theme.ambiance === "bows" &&
        Array.from({ length: 8 }).map((_, index) => (
          <span
            key={index}
            className="ambient__bow"
            style={{
              left: `${(index * 13) % 90}%`,
              top: `${10 + (index * 11.3) % 80}%`,
              animationDelay: `${index * 0.9}s`,
            }}
          />
        ))}

      {theme.ambiance === "lavender" &&
        Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="ambient__lavenderSprig"
            style={{
              left: `${(index * 17) % 88}%`,
              top: `${5 + (index * 15) % 80}%`,
              animationDelay: `${index * 1.2}s`,
              opacity: 0.12 + (index % 3) * 0.06,
            }}
          />
        ))}

      {theme.ambiance === "glow" && (
        <>
          <div className="ambient__candleGlow ambient__candleGlow--one" />
          <div className="ambient__candleGlow ambient__candleGlow--two" />
        </>
      )}
    </div>
  );
}

export function WallCalendar() {
  const now = new Date();
  const todayKey = formatISODate(now);
  const initialMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [viewDate, setViewDate] = useState(initialMonth);
  const [themeId, setThemeId] = useState<ThemeId>("grey-sky");
  const [ownerName, setOwnerName] = useState("Sneh");
  const [activeDate, setActiveDate] = useState(todayKey);
  const [selectedRange, setSelectedRange] = useState<RangeSelection>({ start: todayKey, end: null });
  const [monthMemos, setMonthMemos] = useState<Record<string, string>>({});
  const [monthTodos, setMonthTodos] = useState<Record<string, ChecklistItem[]>>({});
  const [dayTodos, setDayTodos] = useState<Record<string, ChecklistItem[]>>({});
  const [rangeTodos, setRangeTodos] = useState<Record<string, ChecklistItem[]>>({});
  const [dayNotes, setDayNotes] = useState<Record<string, string>>({});
  const [rangeNotes, setRangeNotes] = useState<Record<string, string>>({});
  const [selectedHeroIds, setSelectedHeroIds] = useState<Record<string, string>>({});
  const [heroPhotosByScope, setHeroPhotosByScope] = useState<Record<string, HeroPhoto[]>>({});
  const [heroStatusByScope, setHeroStatusByScope] = useState<Record<string, "idle" | "loading" | "ready" | "error">>(
    {},
  );
  const [monthInput, setMonthInput] = useState("");
  const [dayInput, setDayInput] = useState("");
  const [rangeInput, setRangeInput] = useState("");
  const [selectionMode, setSelectionMode] = useState<"day" | "range">("day");
  const [flipDirection, setFlipDirection] = useState<"forward" | "backward" | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [activeNoteTab, setActiveNoteTab] = useState<"month" | "day" | "range">("month");
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = readStorage();
    if (!saved) return;
    setOwnerName(saved.ownerName || "Sneh");
    setThemeId(saved.themeId || "grey-sky");
    setSelectedRange(saved.selectedRange || { start: todayKey, end: null });
    setMonthMemos(saved.monthMemos || {});
    setMonthTodos(saved.monthTodos || {});
    setDayTodos(saved.dayTodos || {});
    setRangeTodos(saved.rangeTodos || {});
    setDayNotes(saved.dayNotes || {});
    setRangeNotes(saved.rangeNotes || {});
    setSelectedHeroIds(saved.selectedHeroIds || {});
  }, [todayKey]);

  useEffect(() => {
    const payload: SavedState = {
      ownerName,
      themeId,
      selectedRange,
      monthMemos,
      monthTodos,
      dayTodos,
      rangeTodos,
      dayNotes,
      rangeNotes,
      selectedHeroIds,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [ownerName, themeId, selectedRange, monthMemos, monthTodos, dayTodos, rangeTodos, dayNotes, rangeNotes, selectedHeroIds]);

  useEffect(() => {
    const monthKey = formatMonthKey(viewDate);
    if (!activeDate.startsWith(monthKey)) {
      setActiveDate(`${monthKey}-01`);
    }
  }, [activeDate, viewDate]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const theme = getTheme(themeId);
  const monthKey = formatMonthKey(viewDate);
  const heroScope = `${monthKey}:${theme.id}`;
  const monthStory = monthStoryFor(viewDate);
  const monthGrid = getMonthGrid(viewDate);
  const monthHolidays = getMonthHolidays(viewDate);
  const holidayMap = monthHolidays.reduce<Record<string, string[]>>((acc, holiday) => {
    acc[holiday.date] = [...(acc[holiday.date] ?? []), holiday.name];
    return acc;
  }, {});
  const currentRangeKey = rangeKey(selectedRange);
  const currentHeroChoices = heroPhotosByScope[heroScope] ?? [];
  const currentHero =
    currentHeroChoices.find((photo) => photo.id === selectedHeroIds[heroScope]) ?? currentHeroChoices[0] ?? null;

  useEffect(() => {
    let cancelled = false;
    const currentStatus = heroStatusByScope[heroScope];

    if (currentStatus === "loading" || currentStatus === "ready") {
      return;
    }

    async function loadPhotos() {
      setHeroStatusByScope((prev) => ({ ...prev, [heroScope]: "loading" }));
      try {
        const photos = await fetchHeroPhotos(buildHeroQuery(theme, viewDate));
        if (cancelled) return;
        setHeroPhotosByScope((prev) => ({ ...prev, [heroScope]: photos }));
        setHeroStatusByScope((prev) => ({ ...prev, [heroScope]: photos.length > 0 ? "ready" : "error" }));
        if (photos[0]) {
          setSelectedHeroIds((prev) => (prev[heroScope] ? prev : { ...prev, [heroScope]: photos[0].id }));
        }
      } catch {
        if (cancelled) return;
        setHeroStatusByScope((prev) => ({ ...prev, [heroScope]: "error" }));
      }
    }

    loadPhotos();
    return () => {
      cancelled = true;
    };
  }, [heroScope, heroStatusByScope, theme, viewDate]);

  function animateFlip(direction: "forward" | "backward") {
    setFlipDirection(direction);
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => setFlipDirection(null), 860);
  }

  function changeMonth(delta: number) {
    const next = new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1);
    if (next.getFullYear() < YEAR_OPTIONS[0] || next.getFullYear() > YEAR_OPTIONS[YEAR_OPTIONS.length - 1]) return;
    animateFlip(delta > 0 ? "forward" : "backward");
    setViewDate(next);
  }

  function changeMonthDirect(nextMonth: number) {
    animateFlip(nextMonth > viewDate.getMonth() ? "forward" : "backward");
    setViewDate(new Date(viewDate.getFullYear(), nextMonth, 1));
  }

  function changeYear(nextYear: number) {
    const safeYear = clampYear(nextYear);
    animateFlip(safeYear >= viewDate.getFullYear() ? "forward" : "backward");
    setViewDate(new Date(safeYear, viewDate.getMonth(), 1));
  }

  function resetToToday() {
    animateFlip("forward");
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setActiveDate(todayKey);
    setSelectedRange({ start: todayKey, end: null });
    setSelectionMode("day");
    setActiveNoteTab("day");
  }

  function handleDayClick(dateKey: string) {
    setActiveDate(dateKey);
    if (selectionMode === "day") {
      setActiveNoteTab("day");
      return;
    }
    setSelectedRange((prev) => {
      if (!prev.start || prev.end) {
        setActiveNoteTab("range");
        return { start: dateKey, end: null };
      }
      if (dateKey < prev.start) {
        setActiveNoteTab("range");
        return { start: dateKey, end: prev.start };
      }
      if (dateKey === prev.start) {
        setActiveNoteTab("range");
        return { start: dateKey, end: dateKey };
      }
      setActiveNoteTab("range");
      return { start: prev.start, end: dateKey };
    });
  }

  function clearSelection() {
    setSelectedRange({ start: null, end: null });
    setSelectionMode("day");
    setActiveNoteTab("month");
  }

  function shiftActiveDate(delta: number) {
    const target = new Date(`${activeDate}T00:00:00`);
    target.setDate(target.getDate() + delta);
    const targetKey = formatISODate(target);
    if (!targetKey.startsWith(monthKey)) {
      setViewDate(new Date(target.getFullYear(), target.getMonth(), 1));
    }
    setActiveDate(targetKey);
    setActiveNoteTab("day");
  }

  function addChecklistItem(
    setter: Dispatch<SetStateAction<Record<string, ChecklistItem[]>>>,
    key: string,
    value: string,
    afterAdd: () => void,
  ) {
    const text = value.trim();
    if (!text) return;
    setter((prev) => ({
      ...prev,
      [key]: [...(prev[key] ?? []), { id: uid(), text, done: false }],
    }));
    afterAdd();
  }

  function toggleChecklist(
    setter: Dispatch<SetStateAction<Record<string, ChecklistItem[]>>>,
    key: string,
    id: string,
  ) {
    setter((prev) => ({
      ...prev,
      [key]: (prev[key] ?? []).map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    }));
  }

  function removeChecklist(
    setter: Dispatch<SetStateAction<Record<string, ChecklistItem[]>>>,
    key: string,
    id: string,
  ) {
    setter((prev) => ({
      ...prev,
      [key]: (prev[key] ?? []).filter((item) => item.id !== id),
    }));
  }

  function refreshHeroPhotos() {
    setHeroPhotosByScope((prev) => {
      const next = { ...prev };
      delete next[heroScope];
      return next;
    });
    setHeroStatusByScope((prev) => ({ ...prev, [heroScope]: "idle" }));
    setSelectedHeroIds((prev) => {
      const next = { ...prev };
      delete next[heroScope];
      return next;
    });
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * -8;
    setTilt({ x: y, y: x });
  }

  const monthTodoItems = monthTodos[monthKey] ?? [];
  const dayTodoItems = dayTodos[activeDate] ?? [];
  const rangeTodoItems = currentRangeKey ? rangeTodos[currentRangeKey] ?? [] : [];
  const activeDayNote = dayNotes[activeDate] ?? "";
  const rangeSummary =
    selectedRange.start && selectedRange.end
      ? `${toDayLabel(selectedRange.start)} to ${toDayLabel(selectedRange.end)}`
      : selectedRange.start
        ? `From ${toDayLabel(selectedRange.start)}`
        : "No range selected";

  const rangeDays =
    selectedRange.start && selectedRange.end
      ? Math.round(
          (new Date(`${selectedRange.end}T00:00:00`).getTime() -
            new Date(`${selectedRange.start}T00:00:00`).getTime()) /
            86400000,
        ) + 1
      : selectedRange.start
        ? 1
        : 0;

  const monthProgress = (() => {
    const total = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
    const day =
      now.getMonth() === viewDate.getMonth() && now.getFullYear() === viewDate.getFullYear() ? now.getDate() : 0;
    return Math.round((day / total) * 100);
  })();

  const memoPreview = (monthMemos[monthKey] ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);

  return (
    <main
      className={`studio studio--${theme.id}`}
      style={{
        ...themeVars(theme),
        ["--hero-accent" as string]: currentHero?.color ?? theme.colors.accentStrong,
        ["--poster-accent" as string]: theme.colors.accentStrong,
        ["--poster-accent-soft" as string]: theme.colors.accent,
      }}
    >
      <AmbientBackdrop theme={theme} ownerName={ownerName} />

      <section className="studio__intro studio__intro--compact">
        <p className="studio__eyebrow">Interactive Wall Calendar</p>
        <h1>
          Printed-page layout for <em>{toMonthLabel(viewDate)}</em>
        </h1>
        <p className="studio__lede">
          The image, notes, and month grid now sit together on one hanging calendar sheet so the experience reads much
          more like a wall calendar.
        </p>
        {monthProgress > 0 && (
          <div className="monthProgressBar">
            <div className="monthProgressBar__fill" style={{ width: `${monthProgress}%` }} />
            <span>{monthProgress}% through this month</span>
          </div>
        )}
      </section>

      <div
        className="calendarStage"
        style={
          {
            ["--tilt-x" as string]: `${tilt.x}deg`,
            ["--tilt-y" as string]: `${tilt.y}deg`,
          } as CSSProperties
        }
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      >
        <div className="hanger">
          <span />
          <span />
          <span />
        </div>

        <section className={`calendarCard ${flipDirection ? `calendarCard--${flipDirection}` : ""}`}>
          <div className="calendarCard__rings" aria-hidden="true">
            {Array.from({ length: 14 }).map((_, index) => (
              <span key={index} />
            ))}
          </div>

          <div className="calendarCard__body calendarCard__body--stacked">
            <header className="calendarHeaderBar">
              <div className="calendarHeaderBar__meta">
                <p className="panelHeader__eyebrow">Hanging wall planner</p>
                <h2>{toMonthLabel(viewDate)}</h2>
                <span className="calendarToolbar__meta">{monthStory.caption}</span>
              </div>

              <div className="calendarHeaderBar__controls">
                <input
                  className="ownerInput"
                  value={ownerName}
                  onChange={(event) => setOwnerName(event.target.value.slice(0, 16))}
                  aria-label="Owner name"
                  placeholder="Your name"
                />
                <label>
                  Theme
                  <select value={themeId} onChange={(event) => setThemeId(event.target.value as ThemeId)}>
                    {THEMES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Month
                  <select value={viewDate.getMonth()} onChange={(event) => changeMonthDirect(Number(event.target.value))}>
                    {Array.from({ length: 12 }).map((_, index) => (
                      <option key={index} value={index}>
                        {new Date(2026, index, 1).toLocaleDateString("en-IN", { month: "long" })}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Year
                  <select value={viewDate.getFullYear()} onChange={(event) => changeYear(Number(event.target.value))}>
                    {YEAR_OPTIONS.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </header>

            <section className="calendarPoster">
              <div className="calendarHero calendarHero--poster">
                <div className="calendarHero__imageWrap calendarHero__imageWrap--poster">
                  {currentHero ? (
                    <img src={currentHero.regular} alt={currentHero.alt} className="calendarHero__image" />
                  ) : (
                    <div className="calendarHero__fallback">
                      <strong>{monthStory.headline}</strong>
                      <span>{buildHeroQuery(theme, viewDate)}</span>
                    </div>
                  )}
                  <div className="calendarPoster__shape calendarPoster__shape--left" />
                  <div className="calendarPoster__shape calendarPoster__shape--right" />
                  <div className="calendarHero__overlay" />
                  <div className="calendarHero__copy calendarHero__copy--poster">
                    <p>{monthStory.eyebrow}</p>
                    <div className="calendarHero__titleBlock">
                      <strong>{viewDate.getFullYear()}</strong>
                      <h2>{viewDate.toLocaleDateString("en-IN", { month: "long" })}</h2>
                    </div>
                    <small>{monthStory.caption}</small>
                  </div>
                </div>
              </div>

              <div className="calendarPoster__bottom">
                <section className="notesBoard notesBoard--inline">
                  <div className="notesBoard__header">
                    <div>
                      <p className="panelHeader__eyebrow">Notes</p>
                      <strong>{selectedRange.start ? rangeSummary : "Monthly memo board"}</strong>
                    </div>
                    <div className="calendarToolbar__actions">
                      <button type="button" onClick={() => changeMonth(-1)} title="Previous month">
                        ←
                      </button>
                      <button type="button" onClick={resetToToday} className="todayBtn">
                        Today
                      </button>
                      <button type="button" onClick={() => changeMonth(1)} title="Next month">
                        →
                      </button>
                    </div>
                  </div>

                  <div className="notesTabs">
                    <button
                      type="button"
                      className={`notesTab ${activeNoteTab === "month" ? "notesTab--active" : ""}`}
                      onClick={() => setActiveNoteTab("month")}
                    >
                      Month Notes
                    </button>
                    <button
                      type="button"
                      className={`notesTab ${activeNoteTab === "day" ? "notesTab--active" : ""}`}
                      onClick={() => setActiveNoteTab("day")}
                    >
                      Selected Day
                    </button>
                    <button
                      type="button"
                      className={`notesTab ${activeNoteTab === "range" ? "notesTab--active" : ""}`}
                      onClick={() => setActiveNoteTab("range")}
                    >
                      Selected Range
                    </button>
                  </div>

                  <div className="notesContent">
                    {activeNoteTab === "month" && (
                      <article className="notePanel notePanel--lined">
                        <div className="noteSectionLabel">Notes</div>
                        <textarea
                          value={monthMemos[monthKey] ?? ""}
                          onChange={(event) => setMonthMemos((prev) => ({ ...prev, [monthKey]: event.target.value }))}
                          placeholder="Write goals, reminders, or a short memo for the month..."
                        />

                        <div className="noteSectionLabel noteSectionLabel--spaced">Checklist</div>
                        <div className="checklistComposer">
                          <input
                            value={monthInput}
                            onChange={(event) => setMonthInput(event.target.value)}
                            placeholder="Add a monthly checklist item..."
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                addChecklistItem(setMonthTodos, monthKey, monthInput, () => setMonthInput(""));
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => addChecklistItem(setMonthTodos, monthKey, monthInput, () => setMonthInput(""))}
                          >
                            Add
                          </button>
                        </div>

                        <div className="checklist">
                          {monthTodoItems.map((item) => (
                            <label key={item.id} className="checklist__item">
                              <input
                                type="checkbox"
                                checked={item.done}
                                onChange={() => toggleChecklist(setMonthTodos, monthKey, item.id)}
                              />
                              <span className={item.done ? "done" : ""}>{item.text}</span>
                              <button type="button" onClick={() => removeChecklist(setMonthTodos, monthKey, item.id)}>
                                ✕
                              </button>
                            </label>
                          ))}
                          {monthTodoItems.length === 0 && (
                            <div className="notesPreviewCard__lines">
                              {(memoPreview.length > 0
                                ? memoPreview
                                : ["Plan goals", "Block deadlines", "Track the selected range"]).map((line) => (
                                <span key={line}>{line}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </article>
                    )}

                    {activeNoteTab === "day" && (
                      <article className="notePanel notePanel--lined">
                        <div className="panelHeader">
                          <div>
                            <p className="panelHeader__eyebrow">Selected date</p>
                            <h3>{toDayLabel(activeDate)}</h3>
                          </div>
                        </div>

                        <div className="noteSectionLabel">Notes</div>
                        <textarea
                          value={activeDayNote}
                          onChange={(event) => setDayNotes((prev) => ({ ...prev, [activeDate]: event.target.value }))}
                          placeholder="Attach a note to this day..."
                        />

                        <div className="noteSectionLabel noteSectionLabel--spaced">Checklist</div>
                        <div className="checklistComposer">
                          <input
                            value={dayInput}
                            onChange={(event) => setDayInput(event.target.value)}
                            placeholder="Add a task for this day..."
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                addChecklistItem(setDayTodos, activeDate, dayInput, () => setDayInput(""));
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => addChecklistItem(setDayTodos, activeDate, dayInput, () => setDayInput(""))}
                          >
                            Add
                          </button>
                        </div>

                        <div className="checklist">
                          {dayTodoItems.map((item) => (
                            <label key={item.id} className="checklist__item">
                              <input
                                type="checkbox"
                                checked={item.done}
                                onChange={() => toggleChecklist(setDayTodos, activeDate, item.id)}
                              />
                              <span className={item.done ? "done" : ""}>{item.text}</span>
                              <button type="button" onClick={() => removeChecklist(setDayTodos, activeDate, item.id)}>
                                ✕
                              </button>
                            </label>
                          ))}
                          {dayTodoItems.length === 0 && <p className="emptyState">Add a few items to plan this day.</p>}
                        </div>

                        <div className="dayNavButtons">
                          <button type="button" className="ghostButton" onClick={() => shiftActiveDate(-1)}>
                            ← Prev day
                          </button>
                          <button type="button" className="ghostButton" onClick={() => shiftActiveDate(1)}>
                            Next day →
                          </button>
                        </div>
                      </article>
                    )}

                    {activeNoteTab === "range" && (
                      <article className="notePanel notePanel--lined">
                        <div className="noteSectionLabel">Notes</div>
                        <textarea
                          value={rangeNotes[currentRangeKey] ?? ""}
                          onChange={(event) => {
                            if (!currentRangeKey) return;
                            setRangeNotes((prev) => ({ ...prev, [currentRangeKey]: event.target.value }));
                          }}
                          placeholder="Select a date range, then add trip plans, sprint notes, or event details here..."
                          disabled={!currentRangeKey}
                        />

                        <div className="noteSectionLabel noteSectionLabel--spaced">Checklist</div>
                        <div className="checklistComposer">
                          <input
                            value={rangeInput}
                            onChange={(event) => setRangeInput(event.target.value)}
                            placeholder="Add a task for this selected range..."
                            onKeyDown={(event) => {
                              if (event.key === "Enter" && currentRangeKey) {
                                addChecklistItem(setRangeTodos, currentRangeKey, rangeInput, () => setRangeInput(""));
                              }
                            }}
                            disabled={!currentRangeKey}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentRangeKey) return;
                              addChecklistItem(setRangeTodos, currentRangeKey, rangeInput, () => setRangeInput(""));
                            }}
                            disabled={!currentRangeKey}
                          >
                            Add
                          </button>
                        </div>

                        <div className="checklist">
                          {rangeTodoItems.map((item) => (
                            <label key={item.id} className="checklist__item">
                              <input
                                type="checkbox"
                                checked={item.done}
                                onChange={() => {
                                  if (!currentRangeKey) return;
                                  toggleChecklist(setRangeTodos, currentRangeKey, item.id);
                                }}
                              />
                              <span className={item.done ? "done" : ""}>{item.text}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!currentRangeKey) return;
                                  removeChecklist(setRangeTodos, currentRangeKey, item.id);
                                }}
                              >
                                ✕
                              </button>
                            </label>
                          ))}
                          {currentRangeKey && rangeTodoItems.length === 0 && (
                            <p className="emptyState">Range checklist items will appear here.</p>
                          )}
                        </div>

                        <div className="rangeCard">
                          <strong>{rangeSummary}</strong>
                          <p>
                            {currentRangeKey
                              ? `${rangeDays} calendar day${rangeDays === 1 ? "" : "s"} included in this selection.`
                              : "Tap one day for the start, then another for the end."}
                          </p>
                        </div>

                        <button type="button" className="ghostButton" onClick={clearSelection}>
                          Clear range
                        </button>
                      </article>
                    )}
                  </div>
                </section>

                <section className="calendarSheet calendarSheet--inline">
                  <div className="selectionBanner">
                    <div>
                      <p className="panelHeader__eyebrow">Selected range</p>
                      <strong>{rangeSummary}</strong>
                    </div>
                    <div className="selectionBanner__side">
                      <div className="selectionModeToggle" role="tablist" aria-label="Calendar selection mode">
                        <button
                          type="button"
                          className={`selectionModeToggle__button ${selectionMode === "day" ? "selectionModeToggle__button--active" : ""}`}
                          onClick={() => {
                            setSelectionMode("day");
                            setActiveNoteTab("day");
                          }}
                        >
                          Single day
                        </button>
                        <button
                          type="button"
                          className={`selectionModeToggle__button ${selectionMode === "range" ? "selectionModeToggle__button--active" : ""}`}
                          onClick={() => {
                            setSelectionMode("range");
                            setActiveNoteTab("range");
                          }}
                        >
                          Date range
                        </button>
                      </div>
                      <div className="selectionLegend">
                      <span className="dot dot--start">Start</span>
                      <span className="dot dot--middle">In range</span>
                      <span className="dot dot--end">End</span>
                      <span className="dot dot--holiday">Holiday</span>
                      </div>
                    </div>
                  </div>

                  <div className="calendarGrid calendarGrid--wall">
                    {WEEKDAY_LABELS.map((label) => (
                      <div key={label} className="calendarGrid__weekday">
                        {label}
                      </div>
                    ))}

                    {monthGrid.map(({ date, inMonth }) => {
                      const dateKey = formatISODate(date);
                      const dayNumber = date.getDate();
                      const isToday = dateKey === todayKey;
                      const isActive = dateKey === activeDate;
                      const isStart = selectedRange.start === dateKey;
                      const isEnd = selectedRange.end === dateKey;
                      const isBetween = inSelectedRange(dateKey, selectedRange);
                      const holidayNames = holidayMap[dateKey] ?? [];
                      const dayTodoList = dayTodos[dateKey] ?? [];
                      const completedCount = dayTodoList.filter((item) => item.done).length;
                      const dayMemo = dayNotes[dateKey]?.trim() ?? "";

                      return (
                        <button
                          type="button"
                          key={dateKey}
                          className={[
                            "dayCell",
                            "dayCell--wall",
                            !inMonth ? "dayCell--muted" : "",
                            isToday ? "dayCell--today" : "",
                            isActive ? "dayCell--active" : "",
                            isStart ? "dayCell--start" : "",
                            isEnd ? "dayCell--end" : "",
                            isBetween ? "dayCell--between" : "",
                            holidayNames.length > 0 ? "dayCell--holiday" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          onClick={() => handleDayClick(dateKey)}
                          title={holidayNames.join(", ")}
                        >
                          <div className="dayCell__topline">
                            <span className="dayCell__num">{dayNumber}</span>
                            <span className="dayCell__badges">
                              {holidayNames.length > 0 && <i className="holidayPin" />}
                              {dayMemo && <i className="notePin" />}
                              {dayTodoList.length > 0 && (
                                <span className="dayCell__taskCount" title={`${completedCount}/${dayTodoList.length} tasks done`}>
                                  {completedCount}/{dayTodoList.length}
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="dayCell__body">
                            {holidayNames.slice(0, 1).map((holiday) => (
                              <small key={holiday} className="dayCell__holiday">
                                {holiday}
                              </small>
                            ))}
                            {dayMemo && <small>{dayMemo}</small>}
                            {dayTodoList.slice(0, 1).map((item) => (
                              <small key={item.id} className={item.done ? "done" : ""}>
                                {item.text}
                              </small>
                            ))}
                          </div>

                          {isToday && <div className="dayCell__todayRing" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="calendarFooterBar">
                    <div className="coverSection">
                      <div className="panelHeader panelHeader--compact">
                        <div>
                          <p className="panelHeader__eyebrow">Unsplash rotation</p>
                          <h3>Pick a cover</h3>
                        </div>
                        <button type="button" className="ghostButton" onClick={refreshHeroPhotos}>
                          Refresh images
                        </button>
                      </div>

                      {heroStatusByScope[heroScope] === "loading" && (
                        <p className="heroStatus">Loading seasonal images from Unsplash...</p>
                      )}
                      {heroStatusByScope[heroScope] === "error" && (
                        <p className="heroStatus">
                          Unsplash could not be reached right now. The layout still works, and another refresh can retry.
                        </p>
                      )}

                      <div className="coverGallery coverGallery--dynamic">
                        {currentHeroChoices.map((choice) => (
                          <button
                            key={choice.id}
                            type="button"
                            className={`coverThumb ${currentHero?.id === choice.id ? "coverThumb--active" : ""}`}
                            onClick={() => setSelectedHeroIds((prev) => ({ ...prev, [heroScope]: choice.id }))}
                            aria-label={`Use photo by ${choice.authorName}`}
                          >
                            <img src={choice.thumb} alt="" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="calendarHero__credit">
                      {currentHero ? (
                        <p>
                          Photo by <a href={currentHero.authorUrl} target="_blank" rel="noreferrer">{currentHero.authorName}</a> on{" "}
                          <a href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a>
                        </p>
                      ) : (
                        <p>When an image loads, the photographer credit appears here.</p>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </section>
          </div>

          <section className="holidayStrip holidayStrip--footer">
            <p className="panelHeader__eyebrow">
              Holiday markers — {viewDate.toLocaleDateString("en-IN", { month: "long" })}
            </p>
            <div className="holidayStrip__items">
              {monthHolidays.length > 0 ? (
                monthHolidays.map((holiday) => (
                  <span key={holiday.date} className={`holidayChip holidayChip--${holiday.type}`}>
                    <strong>{new Date(`${holiday.date}T00:00:00`).getDate()}</strong>
                    {holiday.name}
                  </span>
                ))
              ) : (
                <span className="holidayChip">No marked holidays this month.</span>
              )}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}
