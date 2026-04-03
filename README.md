# Simon Game - React

A fast, arcade-style Simon memory game built with React, TypeScript, and Vite. Repeat the growing color sequence, keep your streak alive, and chase both your high score and best combo.

## Highlights

- Classic Simon gameplay with a modern React implementation
- Original color-pad sound effects with an audio enable flow for browser autoplay rules
- Keyboard and mouse support
- Combo streak feedback, high-score celebration states, and game-over animations
- Persistent `highScore` and `bestCombo` values using `localStorage`
- Responsive board layout that works on desktop and mobile

## How To Play

1. Click `Enable Audio`.
2. Click `Start Game`.
3. Watch and listen to the sequence.
4. Repeat it in the same order.
5. Each round adds one new color to the pattern.
6. A wrong input ends the run and shows your score and combo.

## Controls

- Mouse: click the colored pads
- Keyboard:
  - `R` = green
  - `T` = red
  - `F` = yellow
  - `G` = blue
- Accessibility: pad buttons also support `Enter` and `Space` when focused

## Scoring

- Your score is the number of completed levels
- Combo increases with each correct input
- `High Score` tracks your best run
- `Best Combo` tracks your longest streak across runs

Both stats are saved in the browser with `localStorage`.

## Tech Stack

- React 19
- TypeScript
- Vite
- ESLint

## Project Structure

```text
src/
  App.tsx                  App shell and screen states
  index.css                Visual styling and animations
  components/
    SimonBoard.tsx         Game board and pad rendering
    StatusPanel.tsx        Score/combo/high-score display
  hooks/
    useSimonGame.ts        Core game logic, audio, input, and persistence

public/
  sounds/                  Simon pad sounds and wrong-answer sound
```

## Getting Started

### Prerequisites

- Node.js 18+ recommended
- npm

### Install

```bash
npm install
```

### Run The App

```bash
npm run dev
```

Then open the local Vite URL shown in the terminal.

## Available Scripts

```bash
npm run dev      # Start the Vite dev server
npm run build    # Type-check and build for production
npm run preview  # Preview the production build locally
npm run lint     # Run ESLint
```

## Build Output

Production files are generated in `dist/`.

## Notes

- Audio files are preloaded before the game can start
- The app delays audio activation until a user gesture to avoid browser playback restrictions
- Scores persist per browser, not per account
