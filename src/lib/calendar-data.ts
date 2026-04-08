export type ThemeId =
  | "vanilla-fog"
  | "cocoa-bean"
  | "dusky-orchid"
  | "brown-lavender"
  | "rose-berry"
  | "grey-sky"
  | "rain-forest";

export type Theme = {
  id: ThemeId;
  name: string;
  ambiance: "fog" | "glow" | "bows" | "lavender" | "petals" | "clouds" | "leaves";
  tagline: string;
  imageQuery: string;
  dayImageQuery: string;
  birdFilter: string;
  colors: {
    shell: string;
    shellAlt: string;
    paper: string;
    ink: string;
    muted: string;
    accent: string;
    accentSoft: string;
    accentStrong: string;
    line: string;
    shadow: string;
  };
  swatches: string[];
  coverChoices: string[];
};

export type MonthStory = {
  headline: string;
  eyebrow: string;
  caption: string;
  event: string;
};

export type Holiday = {
  date: string;
  name: string;
  type: "gazetted" | "restricted" | "observance";
};

export type ChecklistItem = {
  id: string;
  text: string;
  done: boolean;
};

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const THEMES: Theme[] = [
  {
    id: "vanilla-fog",
    name: "Vanilla Fog",
    ambiance: "fog",
    tagline: "Soft paper, warm mist, and a quiet editorial calm.",
    imageQuery: "soft beige interior still life minimal fog aesthetic",
    dayImageQuery: "cream desk details foggy minimal aesthetic",
    birdFilter: "grayscale(0.2) sepia(0.25) saturate(0.7)",
    colors: {
      shell: "#faf5ec",
      shellAlt: "#f7ede5",
      paper: "#fffaf4",
      ink: "#5f584e",
      muted: "#8e8579",
      accent: "#eadfc3",
      accentSoft: "#f2e9d8",
      accentStrong: "#a69f8e",
      line: "rgba(97, 88, 74, 0.14)",
      shadow: "rgba(98, 80, 52, 0.18)",
    },
    swatches: ["#faf5ec", "#d8d3ca", "#a69f8e", "#eadfc3", "#f7ede5"],
    coverChoices: [
      "/assets/reference/preview-2.webp",
      "/assets/reference/preview-7.webp",
      "/assets/reference/preview-11.webp",
      "/assets/reference/preview-6.webp",
    ],
  },
  {
    id: "cocoa-bean",
    name: "Cocoa Bean",
    ambiance: "glow",
    tagline: "Deep mocha tones with a candlelit winter studio mood.",
    imageQuery: "cocoa candle cozy brown aesthetic editorial",
    dayImageQuery: "autumn coffee brown still life aesthetic",
    birdFilter: "sepia(0.8) saturate(0.85) hue-rotate(-18deg)",
    colors: {
      shell: "#4b2e2e",
      shellAlt: "#6b4a42",
      paper: "#fbf3ea",
      ink: "#f7ede5",
      muted: "#d7c1b2",
      accent: "#c79a75",
      accentSoft: "#a6927f",
      accentStrong: "#f3e5d8",
      line: "rgba(243, 229, 216, 0.16)",
      shadow: "rgba(15, 8, 7, 0.35)",
    },
    swatches: ["#4b2e2e", "#a6785e", "#f3e5d8", "#a6927f", "#c79a75"],
    coverChoices: [
      "/assets/reference/preview-3.webp",
      "/assets/reference/preview-5.webp",
      "/assets/reference/preview-8.webp",
      "/assets/reference/preview-11.webp",
    ],
  },
  {
    id: "dusky-orchid",
    name: "Dusky Orchid",
    ambiance: "bows",
    tagline: "Muted mauves with ribbon-like motion and soft nostalgia.",
    imageQuery: "mauve ribbon orchid soft editorial aesthetic",
    dayImageQuery: "mauve bow stationery floral aesthetic",
    birdFilter: "sepia(0.28) saturate(1.15) hue-rotate(252deg)",
    colors: {
      shell: "#ccb7c8",
      shellAlt: "#b79ab3",
      paper: "#fbf8fa",
      ink: "#5f4252",
      muted: "#856a78",
      accent: "#bfa5b8",
      accentSoft: "#e7dbe2",
      accentStrong: "#7b4c63",
      line: "rgba(95, 66, 82, 0.12)",
      shadow: "rgba(95, 66, 82, 0.18)",
    },
    swatches: ["#7b4c63", "#c8c4c0", "#9e7393", "#a89a91", "#bfa5b8"],
    coverChoices: [
      "/assets/reference/preview-4.webp",
      "/assets/reference/preview-7.webp",
      "/assets/reference/preview-5.webp",
      "/assets/reference/preview-8.webp",
    ],
  },
  {
    id: "brown-lavender",
    name: "Brown Lavender",
    ambiance: "lavender",
    tagline: "Powdered florals, smoky taupes, and a boutique stationery feel.",
    imageQuery: "lavender tea beige still life aesthetic",
    dayImageQuery: "lavender flower stationery soft aesthetic",
    birdFilter: "sepia(0.38) saturate(1.02) hue-rotate(230deg)",
    colors: {
      shell: "#f7f1ea",
      shellAlt: "#ebe2dc",
      paper: "#fffdfb",
      ink: "#6f5564",
      muted: "#998a96",
      accent: "#ab9cb1",
      accentSoft: "#e7deee",
      accentStrong: "#8a6674",
      line: "rgba(111, 85, 100, 0.14)",
      shadow: "rgba(111, 85, 100, 0.15)",
    },
    swatches: ["#a49a98", "#ab9cb1", "#8a6674", "#a7a1b8", "#ccc9c2"],
    coverChoices: [
      "/assets/reference/preview-6.webp",
      "/assets/reference/preview-5.webp",
      "/assets/reference/preview-4.webp",
      "/assets/reference/preview-2.webp",
    ],
  },
  {
    id: "rose-berry",
    name: "Rose Berry",
    ambiance: "petals",
    tagline: "Romantic berry pinks with a dessert-counter sweetness.",
    imageQuery: "rose berry pink dessert floral aesthetic",
    dayImageQuery: "pink rose ribbon still life aesthetic",
    birdFilter: "sepia(0.45) saturate(1.12) hue-rotate(300deg)",
    colors: {
      shell: "#fff6f6",
      shellAlt: "#f7e5e6",
      paper: "#fffdfc",
      ink: "#6c4850",
      muted: "#9c7881",
      accent: "#dba7b5",
      accentSoft: "#ffe6ea",
      accentStrong: "#b97e91",
      line: "rgba(108, 72, 80, 0.13)",
      shadow: "rgba(150, 92, 105, 0.18)",
    },
    swatches: ["#574144", "#f9f1eb", "#b97e91", "#b79ea1", "#ffe4e1"],
    coverChoices: [
      "/assets/reference/preview-8.webp",
      "/assets/reference/preview-6.webp",
      "/assets/reference/preview-11.webp",
      "/assets/reference/preview-4.webp",
    ],
  },
  {
    id: "grey-sky",
    name: "Grey Sky",
    ambiance: "clouds",
    tagline: "Sea-glass blues and soft cloud cover drifting above the page.",
    imageQuery: "grey sky ocean cloud calm aesthetic",
    dayImageQuery: "blue grey clouds sea minimal aesthetic",
    birdFilter: "grayscale(0.25) saturate(0.85) hue-rotate(186deg)",
    colors: {
      shell: "#eef5f8",
      shellAlt: "#d9e7ee",
      paper: "#fbfeff",
      ink: "#4e6070",
      muted: "#7f8d95",
      accent: "#cbdfea",
      accentSoft: "#f5f8fb",
      accentStrong: "#708090",
      line: "rgba(78, 96, 112, 0.12)",
      shadow: "rgba(61, 78, 94, 0.18)",
    },
    swatches: ["#cbdfea", "#c8c2bc", "#708090", "#4b3935", "#faf3e0"],
    coverChoices: [
      "/assets/reference/preview-9.webp",
      "/assets/reference/preview-11.webp",
      "/assets/reference/preview-2.webp",
      "/assets/reference/preview-7.webp",
    ],
  },
  {
    id: "rain-forest",
    name: "Rain Forest",
    ambiance: "leaves",
    tagline: "Verdant greens with a perched bird, drifting leaves, and monsoon air.",
    imageQuery: "rainforest bird branch green aesthetic",
    dayImageQuery: "green leaves branch bird aesthetic",
    birdFilter: "sepia(0.32) saturate(1.12) hue-rotate(94deg)",
    colors: {
      shell: "#eef4ed",
      shellAlt: "#dfe8dd",
      paper: "#fcfefb",
      ink: "#394931",
      muted: "#687662",
      accent: "#adb6ab",
      accentSoft: "#e6eee5",
      accentStrong: "#546a50",
      line: "rgba(57, 73, 49, 0.12)",
      shadow: "rgba(42, 56, 37, 0.2)",
    },
    swatches: ["#adb6ab", "#7e8a6d", "#546a50", "#a8b6a9", "#394931"],
    coverChoices: [
      "/assets/reference/preview-10.webp",
      "/assets/reference/preview-11.webp",
      "/assets/reference/preview-9.webp",
      "/assets/reference/preview-2.webp",
    ],
  },
];

export const MONTH_STORIES: MonthStory[] = [
  {
    headline: "Summit Notes",
    eyebrow: "January reset",
    caption: "A crisp, high-altitude beginning for goals, rituals, and new paper energy.",
    event: "Fresh starts",
  },
  {
    headline: "Rose Letter",
    eyebrow: "February softness",
    caption: "Sweet bows, berry tones, and a gentler pace for small celebrations.",
    event: "Tender plans",
  },
  {
    headline: "Color Bloom",
    eyebrow: "March festival",
    caption: "Spring arrives with bright powders, open windows, and Holi-inspired joy.",
    event: "Holi glow",
  },
  {
    headline: "Quiet Breeze",
    eyebrow: "April paper light",
    caption: "Longer days, linen textures, and room to map ideas before summer begins.",
    event: "Lighter rhythm",
  },
  {
    headline: "Mango Noon",
    eyebrow: "May warmth",
    caption: "Golden afternoons, studio heat, and a calm board for focused projects.",
    event: "Sunlit goals",
  },
  {
    headline: "Monsoon Postcard",
    eyebrow: "June drift",
    caption: "Clouds gather, notes get moodier, and the page picks up a rainy softness.",
    event: "Rainy season",
  },
  {
    headline: "Sea Journey",
    eyebrow: "July scrapbook",
    caption: "Travel memories, pinned snapshots, and a calendar that feels collected by hand.",
    event: "Memory grid",
  },
  {
    headline: "Indigo Current",
    eyebrow: "August movement",
    caption: "Green canopies and a slightly bolder pace carry the month forward.",
    event: "Monsoon peak",
  },
  {
    headline: "Harvest Studio",
    eyebrow: "September calm",
    caption: "Muted leaves, thoughtful routines, and a soft transition into festive months.",
    event: "Grounded plans",
  },
  {
    headline: "Lantern Prelude",
    eyebrow: "October shimmer",
    caption: "The calendar starts to glow with festive details and warmer evening light.",
    event: "Festival build-up",
  },
  {
    headline: "Festival Lights",
    eyebrow: "November sparkle",
    caption: "A Diwali-inspired page with glowing highlights, richer contrast, and celebratory warmth.",
    event: "Diwali mood",
  },
  {
    headline: "Candle Shelf",
    eyebrow: "December close",
    caption: "Cocoa colors, reflective notes, and a gentle wrap-up for the year.",
    event: "Year-end glow",
  },
];

export const HOLIDAYS_BY_YEAR: Record<number, Holiday[]> = {
  2025: [
    { date: "2025-01-01", name: "New Year's Day", type: "observance" },
    { date: "2025-01-26", name: "Republic Day", type: "gazetted" },
    { date: "2025-03-14", name: "Holi", type: "gazetted" },
    { date: "2025-08-15", name: "Independence Day", type: "gazetted" },
    { date: "2025-10-02", name: "Gandhi Jayanti", type: "gazetted" },
    { date: "2025-10-20", name: "Diwali", type: "gazetted" },
    { date: "2025-12-25", name: "Christmas", type: "gazetted" },
  ],
  2026: [
    { date: "2026-01-01", name: "New Year's Day", type: "observance" },
    { date: "2026-01-26", name: "Republic Day", type: "gazetted" },
    { date: "2026-03-04", name: "Holi", type: "gazetted" },
    { date: "2026-03-21", name: "Id-ul-Fitr", type: "gazetted" },
    { date: "2026-03-26", name: "Rama Navami", type: "gazetted" },
    { date: "2026-04-03", name: "Good Friday", type: "gazetted" },
    { date: "2026-05-01", name: "Buddha Purnima", type: "gazetted" },
    { date: "2026-05-27", name: "Bakrid", type: "gazetted" },
    { date: "2026-06-26", name: "Muharram", type: "gazetted" },
    { date: "2026-08-15", name: "Independence Day", type: "gazetted" },
    { date: "2026-09-04", name: "Janmashtami", type: "gazetted" },
    { date: "2026-10-02", name: "Gandhi Jayanti", type: "gazetted" },
    { date: "2026-10-20", name: "Dussehra", type: "gazetted" },
    { date: "2026-11-08", name: "Diwali", type: "gazetted" },
    { date: "2026-11-24", name: "Guru Nanak Jayanti", type: "gazetted" },
    { date: "2026-12-25", name: "Christmas", type: "gazetted" },
  ],
  2027: [
    { date: "2027-01-01", name: "New Year's Day", type: "observance" },
    { date: "2027-01-26", name: "Republic Day", type: "gazetted" },
    { date: "2027-03-06", name: "Maha Shivaratri", type: "gazetted" },
    { date: "2027-03-10", name: "Id-ul-Fitr", type: "gazetted" },
    { date: "2027-03-22", name: "Holi", type: "gazetted" },
    { date: "2027-03-26", name: "Good Friday", type: "gazetted" },
    { date: "2027-04-15", name: "Rama Navami", type: "gazetted" },
    { date: "2027-05-17", name: "Bakrid", type: "gazetted" },
    { date: "2027-06-16", name: "Muharram", type: "gazetted" },
    { date: "2027-08-15", name: "Independence Day", type: "gazetted" },
    { date: "2027-08-25", name: "Janmashtami", type: "gazetted" },
    { date: "2027-10-02", name: "Gandhi Jayanti", type: "gazetted" },
    { date: "2027-10-09", name: "Dussehra", type: "gazetted" },
    { date: "2027-10-29", name: "Diwali", type: "gazetted" },
    { date: "2027-12-25", name: "Christmas", type: "gazetted" },
  ],
  2028: [
    { date: "2028-01-01", name: "New Year's Day", type: "observance" },
    { date: "2028-01-26", name: "Republic Day", type: "gazetted" },
    { date: "2028-02-23", name: "Maha Shivaratri", type: "gazetted" },
    { date: "2028-02-27", name: "Id-ul-Fitr", type: "gazetted" },
    { date: "2028-03-11", name: "Holi", type: "gazetted" },
    { date: "2028-04-03", name: "Rama Navami", type: "gazetted" },
    { date: "2028-04-14", name: "Good Friday", type: "gazetted" },
    { date: "2028-05-06", name: "Bakrid", type: "gazetted" },
    { date: "2028-06-04", name: "Muharram", type: "gazetted" },
    { date: "2028-08-13", name: "Janmashtami", type: "gazetted" },
    { date: "2028-08-15", name: "Independence Day", type: "gazetted" },
    { date: "2028-09-27", name: "Dussehra", type: "gazetted" },
    { date: "2028-10-02", name: "Gandhi Jayanti", type: "gazetted" },
    { date: "2028-10-17", name: "Diwali", type: "gazetted" },
    { date: "2028-12-25", name: "Christmas", type: "gazetted" },
  ],
};

export function formatISODate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function formatMonthKey(date: Date) {
  return formatISODate(date).slice(0, 7);
}

export function getMonthGrid(viewDate: Date) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const firstDayIndex = (first.getDay() + 6) % 7;
  const daysInMonth = last.getDate();
  const previousMonthLast = new Date(year, month, 0).getDate();
  const cells: { date: Date; inMonth: boolean }[] = [];

  for (let index = firstDayIndex - 1; index >= 0; index -= 1) {
    cells.push({
      date: new Date(year, month - 1, previousMonthLast - index),
      inMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      date: new Date(year, month, day),
      inMonth: true,
    });
  }

  while (cells.length < 42) {
    const nextDay = cells.length - (firstDayIndex + daysInMonth) + 1;
    cells.push({
      date: new Date(year, month + 1, nextDay),
      inMonth: false,
    });
  }

  return cells;
}

export function getTheme(themeId: ThemeId) {
  return THEMES.find((theme) => theme.id === themeId) ?? THEMES[0];
}

export function getMonthHolidays(viewDate: Date) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  return (HOLIDAYS_BY_YEAR[year] ?? []).filter((holiday) => {
    const holidayDate = new Date(`${holiday.date}T00:00:00`);
    return holidayDate.getMonth() === month;
  });
}

export function clampYear(year: number) {
  return Math.min(2028, Math.max(2025, year));
}
