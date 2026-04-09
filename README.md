# Interactive Wall Calendar

A polished frontend-only calendar component built with Next.js 14 and TypeScript, inspired by a printed hanging wall calendar.

## What Changed

The original codebase already had strong interaction work:

- date range selection
- localStorage persistence
- responsive layout
- notes and checklist flows
- month transitions and visual polish

The biggest mismatch with the challenge brief was that the visual layer depended on bundled static preview images and several extra upload/gallery behaviors that were not central to the requirements.

This version refocuses the experience around the actual ask:

- live hero imagery from Unsplash instead of local static assets
- clearer wall-calendar composition with a featured cover image and calendar grid
- integrated notes for the month, an individual day, and a selected date range
- responsive mobile and desktop behavior
- persistent range, memo, and checklist state in `localStorage`

## Features

- Wall calendar aesthetic with hanging rings, hero image, and paper-like card layout
- Start/end date range selection with in-between states
- Monthly memo area with checklist
- Day-specific note and checklist
- Range-specific note board
- Responsive layout for desktop and mobile
- Theme switching for different color directions
- Unsplash-powered seasonal image rotation with photographer credits
- Frontend-only persistence using `localStorage`

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Unsplash Access Key

The app supports a public Unsplash access key through:

```bash
NEXT_PUBLIC_UNSPLASH_ACCESS_KEY=your_key_here
```

For convenience, the current implementation also includes the provided challenge key as a fallback so the demo works out of the box.

## Validation

```bash
npm run typecheck
npm run build
```

## Stack

- Next.js 14 App Router
- React 18
- TypeScript
- CSS
- `localStorage`
- Unsplash Search API

## Project Structure

```text
src/
  app/
    layout.tsx
    page.tsx
    globals.css
  components/
    WallCalendar.tsx
  lib/
    calendar-data.ts
```
