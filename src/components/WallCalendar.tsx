"use client";

import type { ChangeEvent, CSSProperties } from "react";
import { useEffect, useState, useCallback, useRef } from "react";
import {
  ChecklistItem,
  Theme,
  ThemeId,
  THEMES,
  WEEKDAY_LABELS,
  formatISODate,
  formatMonthKey,
  getMonthGrid,
  getMonthHolidays,
  getTheme,
} from "@/lib/calendar-data";

// Types
type RangeSelection = {
  start: string | null;
  end: string | null;
};

type ImageCredit = {
  source: "reference" | "upload";
  description?: string;
};

type SavedState = {
  ownerName: string;
  themeId: ThemeId;
  selectedRange: RangeSelection;
  monthNotes: Record<string, string>;
  dayNotes: Record<string, string>;
  dayTodos: Record<string, ChecklistItem[]>;
  monthCovers: Record<string, string>;
  datePhotos: Record<string, string>;
};

// Constants
const STORAGE_KEY = "wall-calendar-studio-v2";
const YEAR_OPTIONS = [2025, 2026, 2027, 2028];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

// Utilities
function uid() {
  return Math.random().toString(36).slice(2, 10);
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

function inSelectedRange(dateKey: string, range: RangeSelection) {
  if (!range.start || !range.end) return false;
  return dateKey > range.start && dateKey < range.end;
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

// Animated Background Component
function AnimatedBackground({ theme }: { theme: Theme }) {
  const getParticles = () => {
    switch (theme.ambiance) {
      case "fog":
        return Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="fog-particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${i * 2}s`,
              width: `${150 + Math.random() * 100}px`,
              height: `${60 + Math.random() * 40}px`,
            }}
          />
        ));
      case "leaves":
        return Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="leaf-particle"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${i * 1.5}s`,
              animationDuration: `${10 + Math.random() * 8}s`,
            }}
          />
        ));
      case "bows":
      case "petals":
        return Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="ribbon-particle"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${i * 1.2}s`,
              animationDuration: `${12 + Math.random() * 6}s`,
            }}
          />
        ));
      case "clouds":
        return Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="cloud-particle"
            style={{
              top: `${10 + Math.random() * 40}%`,
              animationDelay: `${i * 4}s`,
              animationDuration: `${20 + Math.random() * 10}s`,
            }}
          />
        ));
      case "glow":
        return Array.from({ length: 15 }).map((_, i) => (
          <div
            key={i}
            className="glow-particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${i * 0.8}s`,
            }}
          />
        ));
      case "lavender":
        return Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="lavender-particle"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${i * 1.3}s`,
              animationDuration: `${14 + Math.random() * 6}s`,
            }}
          />
        ));
      default:
        return null;
    }
  };

  return (
    <div className={`animated-bg animated-bg--${theme.ambiance}`} aria-hidden="true">
      {getParticles()}
    </div>
  );
}

// Spiral Binding Component
function SpiralBinding() {
  return (
    <div className="spiral-binding" aria-hidden="true">
      {Array.from({ length: 24 }).map((_, i) => (
        <div key={i} className="spiral-ring">
          <div className="spiral-ring__inner" />
        </div>
      ))}
    </div>
  );
}

// Wave Divider Component
function WaveDivider({ year, month }: { year: number; month: string }) {
  return (
    <div className="wave-divider">
      <svg
        className="wave-divider__svg"
        viewBox="0 0 1000 120"
        preserveAspectRatio="none"
      >
        <path
          d="M0,0 L650,0 Q680,0 700,30 L850,100 Q870,120 900,120 L1000,120 L1000,0 L0,0 Z"
          className="wave-divider__shape"
        />
      </svg>
      <div className="wave-divider__content">
        <span className="wave-divider__year">{year}</span>
        <span className="wave-divider__month">{month}</span>
      </div>
    </div>
  );
}

// Notes Section Component
function NotesSection({ 
  notes, 
  onNotesChange 
}: { 
  notes: string; 
  onNotesChange: (value: string) => void;
}) {
  return (
    <div className="notes-section">
      <h3 className="notes-section__title">Notes</h3>
      <div className="notes-section__lines">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="notes-section__line" />
        ))}
      </div>
      <textarea
        className="notes-section__input"
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        placeholder="Add your notes here..."
      />
    </div>
  );
}

// Day Modal Component
function DayModal({
  isOpen,
  onClose,
  dateKey,
  dayNotes,
  dayTodos,
  dayPhoto,
  holidayNames,
  onNotesChange,
  onTodoAdd,
  onTodoToggle,
  onTodoRemove,
  onPhotoUpload,
  onPhotoRemove,
}: {
  isOpen: boolean;
  onClose: () => void;
  dateKey: string;
  dayNotes: string;
  dayTodos: ChecklistItem[];
  dayPhoto: string;
  holidayNames: string[];
  onNotesChange: (notes: string) => void;
  onTodoAdd: (text: string) => void;
  onTodoToggle: (id: string) => void;
  onTodoRemove: (id: string) => void;
  onPhotoUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  onPhotoRemove: () => void;
}) {
  const [newTodo, setNewTodo] = useState("");
  const modalRef = useRef<HTMLDivElement>(null);

  const date = new Date(`${dateKey}T00:00:00`);
  const dayLabel = date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleEscape);
    }
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddTodo = () => {
    if (newTodo.trim()) {
      onTodoAdd(newTodo.trim());
      setNewTodo("");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Close modal">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="modal-header">
          <h2 className="modal-title">{dayLabel}</h2>
          {holidayNames.length > 0 && (
            <div className="modal-holidays">
              {holidayNames.map((name, i) => (
                <span key={i} className="modal-holiday-tag">{name}</span>
              ))}
            </div>
          )}
        </div>

        <div className="modal-body">
          {/* Photo Section */}
          <div className="modal-photo-section">
            <h4>Day Photo</h4>
            {dayPhoto ? (
              <div className="modal-photo-preview">
                <img src={dayPhoto} alt="Day photo" />
                <button className="modal-photo-remove" onClick={onPhotoRemove}>
                  Remove
                </button>
              </div>
            ) : (
              <label className="modal-photo-upload">
                <input
                  type="file"
                  accept="image/*"
                  onChange={onPhotoUpload}
                  hidden
                />
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="M21 15l-5-5L5 21" />
                </svg>
                <span>Upload Photo</span>
              </label>
            )}
          </div>

          {/* Notes Section */}
          <div className="modal-notes-section">
            <h4>Notes</h4>
            <textarea
              value={dayNotes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder="Add notes for this day..."
              rows={4}
            />
          </div>

          {/* Todos Section */}
          <div className="modal-todos-section">
            <h4>To-do List</h4>
            <div className="modal-todo-input">
              <input
                type="text"
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTodo()}
                placeholder="Add a task..."
              />
              <button onClick={handleAddTodo}>Add</button>
            </div>
            {dayTodos.length > 0 && (
              <ul className="modal-todo-list">
                {dayTodos.map((todo) => (
                  <li key={todo.id} className={todo.done ? "done" : ""}>
                    <button
                      className="modal-todo-check"
                      onClick={() => onTodoToggle(todo.id)}
                    >
                      {todo.done ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      ) : (
                        <div className="modal-todo-check__empty" />
                      )}
                    </button>
                    <span>{todo.text}</span>
                    <button
                      className="modal-todo-remove"
                      onClick={() => onTodoRemove(todo.id)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Theme Menu Component
function ThemeMenu({
  isOpen,
  onToggle,
  currentTheme,
  onThemeChange,
  ownerName,
  onOwnerNameChange,
}: {
  isOpen: boolean;
  onToggle: () => void;
  currentTheme: Theme;
  onThemeChange: (id: ThemeId) => void;
  ownerName: string;
  onOwnerNameChange: (name: string) => void;
}) {
  return (
    <div className="theme-menu">
      <button className="theme-menu__trigger" onClick={onToggle}>
        <div className="theme-menu__dots">
          {currentTheme.swatches.slice(0, 3).map((color, i) => (
            <span key={i} style={{ background: color }} />
          ))}
        </div>
        <span>{currentTheme.name}</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ transform: isOpen ? "rotate(180deg)" : "none" }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {isOpen && (
        <div className="theme-menu__dropdown">
          <div className="theme-menu__section">
            <label className="theme-menu__label">Your Name</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => onOwnerNameChange(e.target.value)}
              placeholder="Enter your name"
              className="theme-menu__input"
            />
          </div>
          
          <div className="theme-menu__section">
            <label className="theme-menu__label">Mood Board</label>
            <div className="theme-menu__grid">
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  className={`theme-menu__option ${currentTheme.id === theme.id ? "active" : ""}`}
                  onClick={() => onThemeChange(theme.id)}
                >
                  <div className="theme-menu__option-dots">
                    {theme.swatches.slice(0, 3).map((color, i) => (
                      <span key={i} style={{ background: color }} />
                    ))}
                  </div>
                  <span>{theme.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Main Calendar Component
export function WallCalendar() {
  const now = new Date();
  const todayKey = formatISODate(now);
  const initialMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // State
  const [viewDate, setViewDate] = useState(initialMonth);
  const [themeId, setThemeId] = useState<ThemeId>("vanilla-fog");
  const [ownerName, setOwnerName] = useState("Sneh");
  const [selectedRange, setSelectedRange] = useState<RangeSelection>({
    start: null,
    end: null,
  });
  const [monthNotes, setMonthNotes] = useState<Record<string, string>>({});
  const [dayNotes, setDayNotes] = useState<Record<string, string>>({});
  const [dayTodos, setDayTodos] = useState<Record<string, ChecklistItem[]>>({});
  const [monthCovers, setMonthCovers] = useState<Record<string, string>>({});
  const [datePhotos, setDatePhotos] = useState<Record<string, string>>({});
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<"forward" | "backward" | null>(null);

  // Computed values
  const theme = getTheme(themeId);
  const monthKey = formatMonthKey(viewDate);
  const monthGrid = getMonthGrid(viewDate);
  const monthHolidays = getMonthHolidays(viewDate);
  const holidayMap = monthHolidays.reduce<Record<string, string[]>>((acc, h) => {
    acc[h.date] = [...(acc[h.date] ?? []), h.name];
    return acc;
  }, {});

  const defaultMonthCover = theme.coverChoices[viewDate.getMonth() % theme.coverChoices.length];
  const currentCover = monthCovers[monthKey] ?? defaultMonthCover;

  // Load from localStorage
  useEffect(() => {
    const saved = readStorage();
    if (!saved) return;

    setOwnerName(saved.ownerName || "Sneh");
    setThemeId(saved.themeId || "vanilla-fog");
    setSelectedRange(saved.selectedRange || { start: null, end: null });
    setMonthNotes(saved.monthNotes || {});
    setDayNotes(saved.dayNotes || {});
    setDayTodos(saved.dayTodos || {});
    setMonthCovers(saved.monthCovers || {});
    setDatePhotos(saved.datePhotos || {});
  }, []);

  // Save to localStorage
  useEffect(() => {
    const payload: SavedState = {
      ownerName,
      themeId,
      selectedRange,
      monthNotes,
      dayNotes,
      dayTodos,
      monthCovers,
      datePhotos,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [ownerName, themeId, selectedRange, monthNotes, dayNotes, dayTodos, monthCovers, datePhotos]);

  // Handlers
  const animateFlip = useCallback((direction: "forward" | "backward") => {
    setFlipDirection(direction);
    setTimeout(() => setFlipDirection(null), 500);
  }, []);

  const changeMonth = useCallback((delta: number) => {
    const next = new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1);
    if (next.getFullYear() < YEAR_OPTIONS[0] || next.getFullYear() > YEAR_OPTIONS[YEAR_OPTIONS.length - 1]) {
      return;
    }
    animateFlip(delta > 0 ? "forward" : "backward");
    setViewDate(next);
  }, [viewDate, animateFlip]);

  const handleMonthChange = useCallback((monthIndex: number) => {
    animateFlip(monthIndex > viewDate.getMonth() ? "forward" : "backward");
    setViewDate(new Date(viewDate.getFullYear(), monthIndex, 1));
  }, [viewDate, animateFlip]);

  const handleYearChange = useCallback((year: number) => {
    animateFlip(year >= viewDate.getFullYear() ? "forward" : "backward");
    setViewDate(new Date(year, viewDate.getMonth(), 1));
  }, [viewDate, animateFlip]);

  const handleDayClick = useCallback((date: Date) => {
    const dateKey = formatISODate(date);
    const clickedInMonth = date.getMonth() === viewDate.getMonth() && date.getFullYear() === viewDate.getFullYear();

    if (!clickedInMonth) {
      animateFlip(date > viewDate ? "forward" : "backward");
      setViewDate(new Date(date.getFullYear(), date.getMonth(), 1));
    }

    // Range selection logic
    setSelectedRange((prev) => {
      if (!prev.start || prev.end) {
        return { start: dateKey, end: null };
      }
      if (dateKey < prev.start) {
        return { start: dateKey, end: prev.start };
      }
      if (dateKey === prev.start) {
        setSelectedDay(dateKey); // Open modal for single day
        return { start: dateKey, end: dateKey };
      }
      return { start: prev.start, end: dateKey };
    });

    // Open modal on click
    setSelectedDay(dateKey);
  }, [viewDate, animateFlip]);

  const handleCoverUpload = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setMonthCovers((prev) => ({ ...prev, [monthKey]: String(reader.result) }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }, [monthKey]);

  const handleDayPhotoUpload = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedDay) return;

    const reader = new FileReader();
    reader.onload = () => {
      setDatePhotos((prev) => ({ ...prev, [selectedDay]: String(reader.result) }));
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }, [selectedDay]);

  const handleTodoAdd = useCallback((text: string) => {
    if (!selectedDay) return;
    setDayTodos((prev) => ({
      ...prev,
      [selectedDay]: [...(prev[selectedDay] || []), { id: uid(), text, done: false }],
    }));
  }, [selectedDay]);

  const handleTodoToggle = useCallback((id: string) => {
    if (!selectedDay) return;
    setDayTodos((prev) => ({
      ...prev,
      [selectedDay]: (prev[selectedDay] || []).map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    }));
  }, [selectedDay]);

  const handleTodoRemove = useCallback((id: string) => {
    if (!selectedDay) return;
    setDayTodos((prev) => ({
      ...prev,
      [selectedDay]: (prev[selectedDay] || []).filter((t) => t.id !== id),
    }));
  }, [selectedDay]);

  return (
    <div className="calendar-studio" style={themeVars(theme)}>
      <AnimatedBackground theme={theme} />

      <div className="calendar-container">
        {/* Theme Menu - Top Right */}
        <div className="calendar-header">
          <div className="calendar-header__left">
            <span className="calendar-header__name">{ownerName || "Your Name"}&apos;s Calendar</span>
          </div>
          <ThemeMenu
            isOpen={themeMenuOpen}
            onToggle={() => setThemeMenuOpen(!themeMenuOpen)}
            currentTheme={theme}
            onThemeChange={setThemeId}
            ownerName={ownerName}
            onOwnerNameChange={setOwnerName}
          />
        </div>

        {/* Main Calendar */}
        <div className={`wall-calendar ${flipDirection ? `wall-calendar--${flipDirection}` : ""}`}>
          {/* Spiral Binding */}
          <SpiralBinding />

          {/* Hero Image Area */}
          <div className="calendar-hero">
            <div className="calendar-hero__image">
              <img src={currentCover} alt={`${MONTHS[viewDate.getMonth()]} cover`} />
              <div className="calendar-hero__overlay" />
              <label className="calendar-hero__upload">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  hidden
                />
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </label>
            </div>
            <WaveDivider year={viewDate.getFullYear()} month={MONTHS[viewDate.getMonth()]} />
          </div>

          {/* Calendar Body */}
          <div className="calendar-body">
            {/* Notes Section - Left Side */}
            <NotesSection
              notes={monthNotes[monthKey] || ""}
              onNotesChange={(value) => setMonthNotes((prev) => ({ ...prev, [monthKey]: value }))}
            />

            {/* Calendar Grid - Right Side */}
            <div className="calendar-main">
              {/* Navigation */}
              <div className="calendar-nav">
                <div className="calendar-nav__controls">
                  <button onClick={() => changeMonth(-1)} aria-label="Previous month">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>
                  <select
                    value={viewDate.getMonth()}
                    onChange={(e) => handleMonthChange(Number(e.target.value))}
                  >
                    {MONTHS.map((m, i) => (
                      <option key={m} value={i}>{m}</option>
                    ))}
                  </select>
                  <select
                    value={viewDate.getFullYear()}
                    onChange={(e) => handleYearChange(Number(e.target.value))}
                  >
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <button onClick={() => changeMonth(1)} aria-label="Next month">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>
                <button 
                  className="calendar-nav__today"
                  onClick={() => {
                    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDay(todayKey);
                  }}
                >
                  Today
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="calendar-weekdays">
                {WEEKDAY_LABELS.map((day, i) => (
                  <div 
                    key={day} 
                    className={`calendar-weekday ${i >= 5 ? "weekend" : ""}`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Days Grid */}
              <div className="calendar-days">
                {monthGrid.map(({ date, inMonth }, index) => {
                  const dateKey = formatISODate(date);
                  const isToday = dateKey === todayKey;
                  const isStart = dateKey === selectedRange.start;
                  const isEnd = dateKey === selectedRange.end;
                  const isBetween = inSelectedRange(dateKey, selectedRange);
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                  const holidays = holidayMap[dateKey] || [];
                  const hasPhoto = !!datePhotos[dateKey];
                  const hasNotes = !!dayNotes[dateKey];
                  const hasTodos = (dayTodos[dateKey] || []).length > 0;

                  return (
                    <button
                      key={index}
                      className={`calendar-day ${!inMonth ? "muted" : ""} ${isToday ? "today" : ""} ${isStart ? "range-start" : ""} ${isEnd ? "range-end" : ""} ${isBetween ? "range-between" : ""} ${isWeekend ? "weekend" : ""}`}
                      onClick={() => handleDayClick(date)}
                    >
                      <span className="calendar-day__number">{date.getDate()}</span>
                      {holidays.length > 0 && (
                        <span className="calendar-day__holiday" title={holidays.join(", ")} />
                      )}
                      {(hasPhoto || hasNotes || hasTodos) && inMonth && (
                        <span className="calendar-day__indicator" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Range Legend */}
              {(selectedRange.start || selectedRange.end) && (
                <div className="calendar-legend">
                  {selectedRange.start && (
                    <span className="legend-item legend-start">
                      Start: {new Date(`${selectedRange.start}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  )}
                  {selectedRange.end && selectedRange.end !== selectedRange.start && (
                    <span className="legend-item legend-end">
                      End: {new Date(`${selectedRange.end}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  )}
                  <button 
                    className="legend-clear"
                    onClick={() => setSelectedRange({ start: null, end: null })}
                  >
                    Clear
                  </button>
                </div>
              )}

              {/* Holidays for this month */}
              {monthHolidays.length > 0 && (
                <div className="calendar-holidays">
                  {monthHolidays.map((h, i) => (
                    <span key={i} className="calendar-holiday">
                      <strong>{new Date(`${h.date}T00:00:00`).getDate()}</strong>
                      {h.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Day Modal */}
      <DayModal
        isOpen={!!selectedDay}
        onClose={() => setSelectedDay(null)}
        dateKey={selectedDay || todayKey}
        dayNotes={dayNotes[selectedDay || ""] || ""}
        dayTodos={dayTodos[selectedDay || ""] || []}
        dayPhoto={datePhotos[selectedDay || ""] || ""}
        holidayNames={holidayMap[selectedDay || ""] || []}
        onNotesChange={(notes) => {
          if (!selectedDay) return;
          setDayNotes((prev) => ({ ...prev, [selectedDay]: notes }));
        }}
        onTodoAdd={handleTodoAdd}
        onTodoToggle={handleTodoToggle}
        onTodoRemove={handleTodoRemove}
        onPhotoUpload={handleDayPhotoUpload}
        onPhotoRemove={() => {
          if (!selectedDay) return;
          setDatePhotos((prev) => {
            const next = { ...prev };
            delete next[selectedDay];
            return next;
          });
        }}
      />
    </div>
  );
}
