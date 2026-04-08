"use client";

import type { ChangeEvent, CSSProperties, Dispatch, SetStateAction } from "react";
import { useEffect, useState } from "react";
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

type ImageCredit = {
  source: "reference" | "upload" | "unsplash";
  photographer?: string;
  link?: string;
  description?: string;
  query?: string;
};

type SavedState = {
  ownerName: string;
  themeId: ThemeId;
  selectedRange: RangeSelection;
  monthMemos: Record<string, string>;
  monthTodos: Record<string, ChecklistItem[]>;
  dayNotes: Record<string, string>;
  dayTodos: Record<string, ChecklistItem[]>;
  rangeNotes: Record<string, string>;
  monthCovers: Record<string, string>;
  monthCoverCredits: Record<string, ImageCredit>;
  datePhotos: Record<string, string>;
  datePhotoCredits: Record<string, ImageCredit>;
};

type RemotePhoto = {
  id: string;
  url: string;
  thumb: string;
  alt: string;
  credit: ImageCredit;
};

const STORAGE_KEY = "wall-calendar-studio";
const YEAR_OPTIONS = [2025, 2026, 2027, 2028];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function toMonthLabel(date: Date) {
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function toShortMonth(date: Date) {
  return date.toLocaleDateString("en-IN", { month: "long" });
}

function toDayLabel(dateKey: string | null) {
  if (!dateKey) {
    return "Select a day";
  }

  return new Date(`${dateKey}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function toDayNumber(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).getDate();
}

function rangeKey(range: RangeSelection) {
  if (!range.start || !range.end) {
    return "";
  }
  return `${range.start}_${range.end}`;
}

function inSelectedRange(dateKey: string, range: RangeSelection) {
  if (!range.start || !range.end) {
    return false;
  }
  return dateKey > range.start && dateKey < range.end;
}

function readStorage(): SavedState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedState) : null;
  } catch {
    return null;
  }
}

function monthArtwork(theme: Theme, monthIndex: number) {
  return theme.coverChoices[monthIndex % theme.coverChoices.length];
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

function buildMonthQuery(theme: Theme, viewDate: Date, holidays: { name: string }[]) {
  const monthName = toShortMonth(viewDate);
  const holidayHint = holidays[0]?.name ?? monthStoryFor(viewDate).event;
  return `${monthName} ${holidayHint} ${theme.imageQuery}`;
}

function buildDayQuery(theme: Theme, dateKey: string, holidayName?: string) {
  const date = new Date(`${dateKey}T00:00:00`);
  const month = date.toLocaleDateString("en-IN", { month: "long" });
  const day = date.getDate();
  const accent = holidayName ? `${holidayName} festive details` : `${month} ${day} quiet moments`;
  return `${accent} ${theme.dayImageQuery}`;
}

async function fetchUnsplashPhotos({
  accessKey,
  query,
  orientation,
  count,
}: {
  accessKey: string;
  query: string;
  orientation: "landscape" | "portrait" | "squarish";
  count: number;
}) {
  const endpoint = new URL("https://api.unsplash.com/photos/random");
  endpoint.searchParams.set("query", query);
  endpoint.searchParams.set("orientation", orientation);
  endpoint.searchParams.set("content_filter", "high");
  endpoint.searchParams.set("count", String(count));

  const response = await fetch(endpoint.toString(), {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
      "Accept-Version": "v1",
    },
  });

  if (!response.ok) {
    throw new Error("Unsplash request failed");
  }

  const payload = (await response.json()) as
    | Array<{
        id: string;
        alt_description: string | null;
        description: string | null;
        urls: { regular: string; small: string };
        user: { name: string; links: { html: string } };
      }>
    | {
        id: string;
        alt_description: string | null;
        description: string | null;
        urls: { regular: string; small: string };
        user: { name: string; links: { html: string } };
      };

  const photos = Array.isArray(payload) ? payload : [payload];

  return photos.map<RemotePhoto>((photo) => ({
    id: photo.id,
    url: photo.urls.regular,
    thumb: photo.urls.small,
    alt: photo.alt_description ?? photo.description ?? query,
    credit: {
      source: "unsplash",
      photographer: photo.user.name,
      link: photo.user.links.html,
      description: photo.alt_description ?? photo.description ?? query,
      query,
    },
  }));
}

function AmbientBackdrop({ theme }: { theme: Theme }) {
  return (
    <div className={`ambient ambient--${theme.ambiance}`} aria-hidden="true">
      {Array.from({ length: 10 }).map((_, index) => (
        <span
          key={index}
          className="ambient__particle"
          style={
            {
              ["--particle-index" as string]: index,
            } as CSSProperties
          }
        />
      ))}
      <span className="ambient__veil ambient__veil--one" />
      <span className="ambient__veil ambient__veil--two" />
      <span className="ambient__veil ambient__veil--three" />
    </div>
  );
}

function DecorativeStem({
  theme,
  ownerName,
}: {
  theme: Theme;
  ownerName: string;
}) {
  return (
    <div className={`stem stem--${theme.ambiance}`} aria-hidden="true">
      <div className="stem__line" />
      <span className="stem__leaf stem__leaf--one" />
      <span className="stem__leaf stem__leaf--two" />
      <span className="stem__leaf stem__leaf--three" />
      <span className="stem__leaf stem__leaf--four" />
      <span className="stem__ornament stem__ornament--one" />
      <span className="stem__ornament stem__ornament--two" />
      <span className="stem__ornament stem__ornament--three" />
      <div className="stem__birdWrap" style={{ filter: theme.birdFilter }}>
        <img src="/assets/reference/preview-10.webp" alt="" className="stem__bird" />
        <span className="stem__tag">{ownerName || "Your Name"}</span>
      </div>
    </div>
  );
}

function setChecklistRecord(
  setter: Dispatch<SetStateAction<Record<string, ChecklistItem[]>>>,
  key: string,
  update: (items: ChecklistItem[]) => ChecklistItem[],
) {
  setter((previous) => ({
    ...previous,
    [key]: update(previous[key] ?? []),
  }));
}

export function WallCalendar() {
  const now = new Date();
  const todayKey = formatISODate(now);
  const initialMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const liveImageKey = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY ?? "";

  const [viewDate, setViewDate] = useState(initialMonth);
  const [themeId, setThemeId] = useState<ThemeId>("vanilla-fog");
  const [ownerName, setOwnerName] = useState("Sneh");
  const [activeDate, setActiveDate] = useState(todayKey);
  const [selectedRange, setSelectedRange] = useState<RangeSelection>({
    start: todayKey,
    end: null,
  });
  const [monthMemos, setMonthMemos] = useState<Record<string, string>>({});
  const [monthTodos, setMonthTodos] = useState<Record<string, ChecklistItem[]>>({});
  const [dayNotes, setDayNotes] = useState<Record<string, string>>({});
  const [dayTodos, setDayTodos] = useState<Record<string, ChecklistItem[]>>({});
  const [rangeNotes, setRangeNotes] = useState<Record<string, string>>({});
  const [monthCovers, setMonthCovers] = useState<Record<string, string>>({});
  const [monthCoverCredits, setMonthCoverCredits] = useState<Record<string, ImageCredit>>({});
  const [datePhotos, setDatePhotos] = useState<Record<string, string>>({});
  const [datePhotoCredits, setDatePhotoCredits] = useState<Record<string, ImageCredit>>({});
  const [monthInput, setMonthInput] = useState("");
  const [dayInput, setDayInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [daySheetOpen, setDaySheetOpen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<"forward" | "backward" | null>(null);
  const [monthSuggestions, setMonthSuggestions] = useState<Record<string, RemotePhoto[]>>({});
  const [daySuggestions, setDaySuggestions] = useState<Record<string, RemotePhoto[]>>({});
  const [monthImageState, setMonthImageState] = useState<"idle" | "loading" | "error">("idle");
  const [dayImageState, setDayImageState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    const saved = readStorage();
    if (!saved) {
      return;
    }

    setOwnerName(saved.ownerName || "Sneh");
    setThemeId(saved.themeId || "vanilla-fog");
    setSelectedRange(saved.selectedRange || { start: todayKey, end: null });
    setMonthMemos(saved.monthMemos || {});
    setMonthTodos(saved.monthTodos || {});
    setDayNotes(saved.dayNotes || {});
    setDayTodos(saved.dayTodos || {});
    setRangeNotes(saved.rangeNotes || {});
    setMonthCovers(saved.monthCovers || {});
    setMonthCoverCredits(saved.monthCoverCredits || {});
    setDatePhotos(saved.datePhotos || {});
    setDatePhotoCredits(saved.datePhotoCredits || {});
  }, [todayKey]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth > 980) {
      setDaySheetOpen(true);
    }
  }, []);

  useEffect(() => {
    const payload: SavedState = {
      ownerName,
      themeId,
      selectedRange,
      monthMemos,
      monthTodos,
      dayNotes,
      dayTodos,
      rangeNotes,
      monthCovers,
      monthCoverCredits,
      datePhotos,
      datePhotoCredits,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [
    ownerName,
    themeId,
    selectedRange,
    monthMemos,
    monthTodos,
    dayNotes,
    dayTodos,
    rangeNotes,
    monthCovers,
    monthCoverCredits,
    datePhotos,
    datePhotoCredits,
  ]);

  useEffect(() => {
    const visibleMonthKey = formatMonthKey(viewDate);
    if (!activeDate.startsWith(visibleMonthKey)) {
      setActiveDate(`${visibleMonthKey}-01`);
    }
  }, [activeDate, viewDate]);

  const theme = getTheme(themeId);
  const monthKey = formatMonthKey(viewDate);
  const monthStory = monthStoryFor(viewDate);
  const monthGrid = getMonthGrid(viewDate);
  const monthHolidays = getMonthHolidays(viewDate);
  const holidayMap = monthHolidays.reduce<Record<string, string[]>>((accumulator, holiday) => {
    accumulator[holiday.date] = [...(accumulator[holiday.date] ?? []), holiday.name];
    return accumulator;
  }, {});
  const monthSuggestionKey = `${monthKey}:${themeId}`;
  const daySuggestionKey = `${activeDate}:${themeId}`;
  const currentMonthSuggestions = monthSuggestions[monthSuggestionKey] ?? [];
  const currentDaySuggestions = daySuggestions[daySuggestionKey] ?? [];
  const currentRangeKey = rangeKey(selectedRange);
  const defaultMonthCover = monthArtwork(theme, viewDate.getMonth());
  const currentCover = monthCovers[monthKey] ?? currentMonthSuggestions[0]?.url ?? defaultMonthCover;
  const currentCoverCredit =
    monthCoverCredits[monthKey] ??
    currentMonthSuggestions[0]?.credit ??
    ({ source: "reference" } satisfies ImageCredit);
  const activeHolidayNames = holidayMap[activeDate] ?? [];
  const currentDayPhoto =
    datePhotos[activeDate] ??
    (activeHolidayNames.length > 0
      ? theme.coverChoices[toDayNumber(activeDate) % theme.coverChoices.length]
      : currentDaySuggestions[0]?.thumb ?? "");
  const currentDayPhotoCredit =
    datePhotoCredits[activeDate] ??
    currentDaySuggestions[0]?.credit ??
    ({ source: currentDayPhoto ? "reference" : "reference" } satisfies ImageCredit);

  async function requestMonthSuggestions(force = false) {
    if (!liveImageKey) {
      return;
    }

    if (!force && currentMonthSuggestions.length > 0) {
      return;
    }

    setMonthImageState("loading");

    try {
      const photos = await fetchUnsplashPhotos({
        accessKey: liveImageKey,
        query: buildMonthQuery(theme, viewDate, monthHolidays),
        orientation: "landscape",
        count: 4,
      });
      setMonthSuggestions((previous) => ({
        ...previous,
        [monthSuggestionKey]: photos,
      }));
      setMonthImageState("idle");
    } catch {
      setMonthImageState("error");
    }
  }

  async function requestDaySuggestions(force = false) {
    if (!liveImageKey) {
      return;
    }

    if (!force && currentDaySuggestions.length > 0) {
      return;
    }

    setDayImageState("loading");

    try {
      const photos = await fetchUnsplashPhotos({
        accessKey: liveImageKey,
        query: buildDayQuery(theme, activeDate, activeHolidayNames[0]),
        orientation: "portrait",
        count: 4,
      });
      setDaySuggestions((previous) => ({
        ...previous,
        [daySuggestionKey]: photos,
      }));
      setDayImageState("idle");
    } catch {
      setDayImageState("error");
    }
  }

  useEffect(() => {
    if (!liveImageKey) {
      return;
    }

    void requestMonthSuggestions(false);
  }, [monthSuggestionKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!liveImageKey || !daySheetOpen) {
      return;
    }

    void requestDaySuggestions(false);
  }, [daySuggestionKey, daySheetOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  function animateFlip(direction: "forward" | "backward") {
    setFlipDirection(direction);
    window.setTimeout(() => setFlipDirection(null), 420);
  }

  function changeMonth(delta: number) {
    const next = new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1);
    if (next.getFullYear() < YEAR_OPTIONS[0] || next.getFullYear() > YEAR_OPTIONS[YEAR_OPTIONS.length - 1]) {
      return;
    }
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
    setDaySheetOpen(true);
  }

  function handleDayClick(date: Date) {
    const dateKey = formatISODate(date);
    const clickedInMonth = date.getMonth() === viewDate.getMonth() && date.getFullYear() === viewDate.getFullYear();

    if (!clickedInMonth) {
      animateFlip(date > viewDate ? "forward" : "backward");
      setViewDate(new Date(date.getFullYear(), date.getMonth(), 1));
    }

    setActiveDate(dateKey);
    setDaySheetOpen(true);

    setSelectedRange((previous) => {
      if (!previous.start || previous.end) {
        return { start: dateKey, end: null };
      }

      if (dateKey < previous.start) {
        return { start: dateKey, end: previous.start };
      }

      if (dateKey === previous.start) {
        return { start: dateKey, end: dateKey };
      }

      return { start: previous.start, end: dateKey };
    });
  }

  function clearSelection() {
    setSelectedRange({ start: null, end: null });
  }

  function clearMonthMemo() {
    setMonthMemos((previous) => ({
      ...previous,
      [monthKey]: "",
    }));
  }

  function clearDayMemo() {
    setDayNotes((previous) => ({
      ...previous,
      [activeDate]: "",
    }));
  }

  function addChecklistItem(
    setter: Dispatch<SetStateAction<Record<string, ChecklistItem[]>>>,
    key: string,
    value: string,
    clear: () => void,
  ) {
    const text = value.trim();
    if (!text) {
      return;
    }

    setChecklistRecord(setter, key, (items) => [...items, { id: uid(), text, done: false }]);
    clear();
  }

  function toggleChecklist(
    setter: Dispatch<SetStateAction<Record<string, ChecklistItem[]>>>,
    key: string,
    id: string,
  ) {
    setChecklistRecord(
      setter,
      key,
      (items) => items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
    );
  }

  function removeChecklist(
    setter: Dispatch<SetStateAction<Record<string, ChecklistItem[]>>>,
    key: string,
    id: string,
  ) {
    setChecklistRecord(
      setter,
      key,
      (items) => items.filter((item) => item.id !== id),
    );
  }

  async function fileToDataUrl(file: File) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleMonthCoverUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const dataUrl = await fileToDataUrl(file);
    setMonthCovers((previous) => ({ ...previous, [monthKey]: dataUrl }));
    setMonthCoverCredits((previous) => ({
      ...previous,
      [monthKey]: { source: "upload", description: file.name },
    }));
    event.target.value = "";
  }

  async function handleDatePhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const dataUrl = await fileToDataUrl(file);
    setDatePhotos((previous) => ({ ...previous, [activeDate]: dataUrl }));
    setDatePhotoCredits((previous) => ({
      ...previous,
      [activeDate]: { source: "upload", description: file.name },
    }));
    event.target.value = "";
  }

  function setReferenceMonthCover(source: string) {
    setMonthCovers((previous) => ({ ...previous, [monthKey]: source }));
    setMonthCoverCredits((previous) => ({
      ...previous,
      [monthKey]: { source: "reference" },
    }));
  }

  function setReferenceDayPhoto(source: string) {
    setDatePhotos((previous) => ({ ...previous, [activeDate]: source }));
    setDatePhotoCredits((previous) => ({
      ...previous,
      [activeDate]: { source: "reference" },
    }));
  }

  function useRemoteMonthPhoto(photo: RemotePhoto) {
    setMonthCovers((previous) => ({ ...previous, [monthKey]: photo.url }));
    setMonthCoverCredits((previous) => ({
      ...previous,
      [monthKey]: photo.credit,
    }));
  }

  function useRemoteDayPhoto(photo: RemotePhoto) {
    setDatePhotos((previous) => ({ ...previous, [activeDate]: photo.url }));
    setDatePhotoCredits((previous) => ({
      ...previous,
      [activeDate]: photo.credit,
    }));
  }

  function clearMonthCover() {
    setMonthCovers((previous) => {
      const next = { ...previous };
      delete next[monthKey];
      return next;
    });
    setMonthCoverCredits((previous) => {
      const next = { ...previous };
      delete next[monthKey];
      return next;
    });
  }

  function clearDatePhoto() {
    setDatePhotos((previous) => {
      const next = { ...previous };
      delete next[activeDate];
      return next;
    });
    setDatePhotoCredits((previous) => {
      const next = { ...previous };
      delete next[activeDate];
      return next;
    });
  }

  const monthTodoItems = monthTodos[monthKey] ?? [];
  const dayTodoItems = dayTodos[activeDate] ?? [];
  const rangeSummary =
    selectedRange.start && selectedRange.end
      ? `${toDayLabel(selectedRange.start)} to ${toDayLabel(selectedRange.end)}`
      : selectedRange.start
        ? `Start on ${toDayLabel(selectedRange.start)}`
        : "Tap any date to begin a range";

  return (
    <main className={`studio studio--${theme.id}`} style={themeVars(theme)}>
      <AmbientBackdrop theme={theme} />

      <button
        type="button"
        className="mobileToggle mobileToggle--menu"
        onClick={() => setSidebarOpen(true)}
      >
        Menu
      </button>

      <section className={`studioShell ${daySheetOpen ? "studioShell--sheetOpen" : "studioShell--sheetClosed"}`}>
        <aside className={`sidebar ${sidebarOpen ? "sidebar--open" : ""}`}>
          <div className="sidebar__top">
            <div>
              <p className="eyebrow">Wall Calendar Atelier</p>
              <h1>A calmer, more immersive planning ritual.</h1>
            </div>
            <button
              type="button"
              className="sidebar__close"
              onClick={() => setSidebarOpen(false)}
            >
              Close
            </button>
          </div>

          <div className="identityCard">
            <label className="stackField">
              <span>Name on the bird</span>
              <input
                value={ownerName}
                onChange={(event) => setOwnerName(event.target.value.slice(0, 18))}
                placeholder="Enter a name"
              />
            </label>
            <div className="identityCard__stats">
              <span>{toMonthLabel(viewDate)}</span>
              <span>{monthTodoItems.filter((item) => !item.done).length} open monthly tasks</span>
            </div>
          </div>

          <details className="sidebarPanel sidebarPanel--open" open>
            <summary>
              <span>Notes</span>
              <small>month + range</small>
            </summary>

            <div className="panelBody">
              <div className="panelLabelRow">
                <p className="eyebrow">Month memo</p>
                <button type="button" className="textButton" onClick={clearMonthMemo}>
                  Clear
                </button>
              </div>
              <textarea
                value={monthMemos[monthKey] ?? ""}
                onChange={(event) =>
                  setMonthMemos((previous) => ({
                    ...previous,
                    [monthKey]: event.target.value,
                  }))
                }
                placeholder="Aesthetic direction, plans, reminders, or monthly mood..."
              />

              <div className="composer">
                <input
                  value={monthInput}
                  onChange={(event) => setMonthInput(event.target.value)}
                  placeholder="Add month task"
                />
                <button
                  type="button"
                  onClick={() =>
                    addChecklistItem(setMonthTodos, monthKey, monthInput, () => setMonthInput(""))
                  }
                >
                  Add
                </button>
              </div>

              <div className="checklist">
                {monthTodoItems.length > 0 ? (
                  monthTodoItems.map((item) => (
                    <label key={item.id} className="checkItem">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleChecklist(setMonthTodos, monthKey, item.id)}
                      />
                      <span className={item.done ? "done" : ""}>{item.text}</span>
                      <button
                        type="button"
                        className="textButton"
                        onClick={() => removeChecklist(setMonthTodos, monthKey, item.id)}
                      >
                        Remove
                      </button>
                    </label>
                  ))
                ) : (
                  <div className="emptyState">Monthly tasks will stack here.</div>
                )}
              </div>

              <div className="panelLabelRow">
                <p className="eyebrow">Range note</p>
                <span className="miniPill">{selectedRange.end ? "Active" : "Select 2 dates"}</span>
              </div>
              <textarea
                value={rangeNotes[currentRangeKey] ?? ""}
                onChange={(event) => {
                  if (!currentRangeKey) {
                    return;
                  }

                  setRangeNotes((previous) => ({
                    ...previous,
                    [currentRangeKey]: event.target.value,
                  }));
                }}
                placeholder="Trip plan, exam block, event prep, or a note tied to the selected range."
                disabled={!currentRangeKey}
              />
            </div>
          </details>

          <details className="sidebarPanel" open>
            <summary>
              <span>Mood board</span>
              <small>theme + covers</small>
            </summary>

            <div className="panelBody">
              <div className="themeRail">
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`themeMini ${item.id === theme.id ? "themeMini--active" : ""}`}
                    onClick={() => setThemeId(item.id)}
                    aria-label={item.name}
                  >
                    <span className="themeMini__dots">
                      {item.swatches.slice(0, 3).map((swatch) => (
                        <i key={swatch} style={{ backgroundColor: swatch }} />
                      ))}
                    </span>
                    <span className="themeMini__name">{item.name}</span>
                  </button>
                ))}
              </div>

              <div className="panelLabelRow">
                <p className="eyebrow">Month imagery</p>
                <button
                  type="button"
                  className="textButton"
                  onClick={() => void requestMonthSuggestions(true)}
                  disabled={!liveImageKey}
                >
                  New live set
                </button>
              </div>

              <div className="coverGallery">
                {currentMonthSuggestions.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    className={`coverThumb ${currentCover === photo.url ? "coverThumb--active" : ""}`}
                    onClick={() => useRemoteMonthPhoto(photo)}
                  >
                    <img src={photo.thumb} alt={photo.alt} />
                  </button>
                ))}
                {theme.coverChoices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className={`coverThumb ${currentCover === choice ? "coverThumb--active" : ""}`}
                    onClick={() => setReferenceMonthCover(choice)}
                  >
                    <img src={choice} alt="" />
                  </button>
                ))}
              </div>

              <div className="utilityRow">
                <label className="pillButton">
                  Upload cover
                  <input type="file" accept="image/*" onChange={handleMonthCoverUpload} />
                </label>
                <button type="button" className="ghostButton" onClick={clearMonthCover}>
                  Reset
                </button>
              </div>

              <p className="helperText">
                {liveImageKey
                  ? monthImageState === "loading"
                    ? "Pulling new Unsplash suggestions..."
                    : monthImageState === "error"
                      ? "Unsplash could not be reached right now."
                      : "Live suggestions blend month cues with the current theme."
                  : "Add NEXT_PUBLIC_UNSPLASH_ACCESS_KEY to enable live Unsplash images."}
              </p>
            </div>
          </details>

          <div className="rangeCard">
            <p className="eyebrow">Current range</p>
            <strong>{rangeSummary}</strong>
          </div>
        </aside>

        <section className="mainStage">
          <div className="mainStage__topbar">
            <div>
              <p className="eyebrow">Immersive planner</p>
              <h2>{theme.name}</h2>
            </div>
            <div className="mainStage__actions">
              <button type="button" className="ghostButton" onClick={resetToToday}>
                Today
              </button>
              <button type="button" className="ghostButton" onClick={() => setDaySheetOpen((value) => !value)}>
                Day sheet
              </button>
            </div>
          </div>

          <div className={`calendarPage ${flipDirection ? `calendarPage--${flipDirection}` : ""}`}>
            <div className="calendarPage__rings" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, index) => (
                <span key={index} />
              ))}
            </div>

            <DecorativeStem theme={theme} ownerName={ownerName} />

            <div className="calendarPage__hero">
              <div className="heroVisual">
                <img src={currentCover} alt={`${toMonthLabel(viewDate)} cover art`} />
                <div className="heroVisual__shade" />
                <div className="heroVisual__copy">
                  <p>{monthStory.eyebrow}</p>
                  <h3>{monthStory.headline}</h3>
                  <span>{monthStory.event}</span>
                </div>
              </div>

              <div className="heroMeta">
                <div>
                  <p className="eyebrow">Month</p>
                  <strong>{toMonthLabel(viewDate)}</strong>
                </div>
                <p>{monthStory.caption}</p>
                <div className="creditLine">
                  {currentCoverCredit.source === "unsplash" && currentCoverCredit.photographer ? (
                    <a href={currentCoverCredit.link} target="_blank" rel="noreferrer">
                      Photo by {currentCoverCredit.photographer} on Unsplash
                    </a>
                  ) : (
                    <span>Cover can be swapped with live suggestions or your own upload.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="calendarToolbar">
              <div className="calendarToolbar__nav">
                <button type="button" onClick={() => changeMonth(-1)}>
                  Prev
                </button>
                <select
                  value={viewDate.getMonth()}
                  onChange={(event) => changeMonthDirect(Number(event.target.value))}
                >
                  {Array.from({ length: 12 }).map((_, index) => (
                    <option key={index} value={index}>
                      {new Date(2026, index, 1).toLocaleDateString("en-IN", { month: "long" })}
                    </option>
                  ))}
                </select>
                <select
                  value={viewDate.getFullYear()}
                  onChange={(event) => changeYear(Number(event.target.value))}
                >
                  {YEAR_OPTIONS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => changeMonth(1)}>
                  Next
                </button>
              </div>

              <div className="calendarToolbar__range">
                <span className="legend legend--start">Start</span>
                <span className="legend legend--mid">In range</span>
                <span className="legend legend--end">End</span>
                <span className="legend legend--holiday">Holiday</span>
                <button type="button" className="ghostButton" onClick={clearSelection}>
                  Clear range
                </button>
              </div>
            </div>

            <div className="holidayRow">
              {monthHolidays.length > 0 ? (
                monthHolidays.map((holiday) => (
                  <span key={holiday.date}>
                    <strong>{new Date(`${holiday.date}T00:00:00`).getDate()}</strong>
                    {holiday.name}
                  </span>
                ))
              ) : (
                <span>No holiday markers curated for this month.</span>
              )}
            </div>

            <div className="calendarGrid">
              {WEEKDAY_LABELS.map((label) => (
                <div key={label} className="calendarGrid__weekday">
                  {label}
                </div>
              ))}

              {monthGrid.map(({ date, inMonth }) => {
                const dateKey = formatISODate(date);
                const holidayNames = holidayMap[dateKey] ?? [];
                const hasNote = Boolean(dayNotes[dateKey]?.trim());
                const tasks = dayTodos[dateKey] ?? [];
                const isToday = dateKey === todayKey;
                const isActive = dateKey === activeDate;
                const isStart = selectedRange.start === dateKey;
                const isEnd = selectedRange.end === dateKey;
                const isBetween = inSelectedRange(dateKey, selectedRange);
                const sticker =
                  datePhotos[dateKey] ??
                  (holidayNames.length > 0
                    ? theme.coverChoices[(date.getDate() + date.getMonth()) % theme.coverChoices.length]
                    : "");

                return (
                  <button
                    key={dateKey}
                    type="button"
                    className={[
                      "dayCell",
                      inMonth ? "" : "dayCell--muted",
                      isToday ? "dayCell--today" : "",
                      isActive ? "dayCell--active" : "",
                      isStart ? "dayCell--start" : "",
                      isBetween ? "dayCell--between" : "",
                      isEnd ? "dayCell--end" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => handleDayClick(date)}
                  >
                    <div className="dayCell__header">
                      <span>{date.getDate()}</span>
                      {holidayNames.length > 0 ? <i className="holidayPin" /> : null}
                    </div>

                    {sticker ? (
                      <div className="dayCell__sticker">
                        <img src={sticker} alt="" />
                      </div>
                    ) : null}

                    <div className="dayCell__footer">
                      {holidayNames.length > 0 ? <small>Holiday</small> : null}
                      {hasNote ? <small>Note</small> : null}
                      {tasks.length > 0 ? <small>{tasks.length} task</small> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <aside className={`daySheet ${daySheetOpen ? "daySheet--open" : ""}`}>
          <div className="daySheet__top">
            <div>
              <p className="eyebrow">Selected day</p>
              <h2>{toDayLabel(activeDate)}</h2>
            </div>
            <button type="button" className="sidebar__close" onClick={() => setDaySheetOpen(false)}>
              Close
            </button>
          </div>

          <div className="dayVisual">
            {currentDayPhoto ? <img src={currentDayPhoto} alt={toDayLabel(activeDate)} /> : null}
            <div className="dayVisual__overlay" />
            <div className="dayVisual__meta">
              <span>{theme.name}</span>
              {activeHolidayNames[0] ? <strong>{activeHolidayNames[0]}</strong> : <strong>Open day</strong>}
            </div>
          </div>

          <div className="sheetInfo">
            {currentDayPhotoCredit.source === "unsplash" && currentDayPhotoCredit.photographer ? (
              <a href={currentDayPhotoCredit.link} target="_blank" rel="noreferrer">
                Photo by {currentDayPhotoCredit.photographer} on Unsplash
              </a>
            ) : (
              <span>Attach a memory, event photo, or sticker to this date.</span>
            )}
          </div>

          <div className="panelLabelRow">
            <p className="eyebrow">Daily note</p>
            <button type="button" className="textButton" onClick={clearDayMemo}>
              Clear
            </button>
          </div>
          <textarea
            value={dayNotes[activeDate] ?? ""}
            onChange={(event) =>
              setDayNotes((previous) => ({
                ...previous,
                [activeDate]: event.target.value,
              }))
            }
            placeholder="What matters on this date?"
          />

          <div className="composer">
            <input
              value={dayInput}
              onChange={(event) => setDayInput(event.target.value)}
              placeholder="Add to-do for this date"
            />
            <button
              type="button"
              onClick={() => addChecklistItem(setDayTodos, activeDate, dayInput, () => setDayInput(""))}
            >
              Add
            </button>
          </div>

          <div className="checklist">
            {dayTodoItems.length > 0 ? (
              dayTodoItems.map((item) => (
                <label key={item.id} className="checkItem">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => toggleChecklist(setDayTodos, activeDate, item.id)}
                  />
                  <span className={item.done ? "done" : ""}>{item.text}</span>
                  <button
                    type="button"
                    className="textButton"
                    onClick={() => removeChecklist(setDayTodos, activeDate, item.id)}
                  >
                    Remove
                  </button>
                </label>
              ))
            ) : (
              <div className="emptyState">Daily checklist items appear here.</div>
            )}
          </div>

          <div className="panelLabelRow">
            <p className="eyebrow">Image for the day</p>
            <button
              type="button"
              className="textButton"
              onClick={() => void requestDaySuggestions(true)}
              disabled={!liveImageKey}
            >
              New live set
            </button>
          </div>

          <div className="coverGallery coverGallery--day">
            {currentDaySuggestions.map((photo) => (
              <button
                key={photo.id}
                type="button"
                className={`coverThumb ${datePhotos[activeDate] === photo.url ? "coverThumb--active" : ""}`}
                onClick={() => useRemoteDayPhoto(photo)}
              >
                <img src={photo.thumb} alt={photo.alt} />
              </button>
            ))}
            {theme.coverChoices.map((choice) => (
              <button
                key={choice}
                type="button"
                className={`coverThumb ${datePhotos[activeDate] === choice ? "coverThumb--active" : ""}`}
                onClick={() => setReferenceDayPhoto(choice)}
              >
                <img src={choice} alt="" />
              </button>
            ))}
          </div>

          <div className="utilityRow">
            <label className="pillButton">
              Upload day image
              <input type="file" accept="image/*" onChange={handleDatePhotoUpload} />
            </label>
            <button type="button" className="ghostButton" onClick={clearDatePhoto}>
              Remove
            </button>
          </div>

          <p className="helperText">
            {liveImageKey
              ? dayImageState === "loading"
                ? "Pulling day-specific inspiration..."
                : dayImageState === "error"
                  ? "Could not fetch day images right now."
                  : "Live images can be tied to the date, holiday mood, and active palette."
              : "Live day imagery unlocks when NEXT_PUBLIC_UNSPLASH_ACCESS_KEY is provided."}
          </p>
        </aside>
      </section>

      {(sidebarOpen || daySheetOpen) ? (
        <button
          type="button"
          className="mobileBackdrop"
          onClick={() => {
            setSidebarOpen(false);
            setDaySheetOpen(false);
          }}
          aria-label="Close overlays"
        />
      ) : null}
    </main>
  );
}
