import type { KeyboardEvent, MouseEvent } from 'react'

const buttonConfig = [
  { colour: 'green', keyHint: 'R' },
  { colour: 'red', keyHint: 'T' },
  { colour: 'yellow', keyHint: 'F' },
  { colour: 'blue', keyHint: 'G' },
] as const

type Colour = (typeof buttonConfig)[number]['colour']

type SimonBoardProps = {
  activeColour: Colour | ''
  combo: number
  inputEnabled: boolean
  level: number
  onBoardMouseDown: (event: MouseEvent<HTMLElement>) => void
  onButtonClick: (colour: Colour) => void | Promise<void>
  onButtonKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    colour: Colour,
  ) => void | Promise<void>
}

export function SimonBoard({
  activeColour,
  combo,
  inputEnabled,
  level,
  onBoardMouseDown,
  onButtonClick,
  onButtonKeyDown,
}: SimonBoardProps) {
  return (
    <section
      className="container"
      aria-label="Simon board"
      onMouseDown={onBoardMouseDown}
    >
      <div className="center" id="level-display">
        {level}
      </div>

      {buttonConfig.map(({ colour, keyHint }) => {
        const isActive = activeColour === colour
        const buttonClassName = [
          'btn',
          colour,
          isActive ? 'pressed glow active-key' : '',
        ]
          .filter(Boolean)
          .join(' ')

        const brightnessBoost =
          isActive && combo >= 5
            ? { filter: `brightness(${1.2 + combo * 0.05})` }
            : undefined

        return (
          <button
            key={colour}
            id={colour}
            type="button"
            className={buttonClassName}
            disabled={!inputEnabled}
            aria-label={`${colour} pad`}
            onClick={() => {
              void onButtonClick(colour)
            }}
            onKeyDown={(event) => {
              void onButtonKeyDown(event, colour)
            }}
            style={brightnessBoost}
          >
            <span className="key-hint">{keyHint}</span>
          </button>
        )
      })}
    </section>
  )
}
