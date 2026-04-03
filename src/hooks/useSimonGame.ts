import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

const BUTTON_COLOURS = ["red", "blue", "green", "yellow"] as const;
const KEY_MAP = {
  r: "green",
  t: "red",
  f: "yellow",
  g: "blue",
} as const;
const TITLE_START = "Simon Game - REACT";
const TITLE_SUCCESS = "Nice! Keep going!";
const SOUND_PATHS = {
  red: "/sounds/red.mp3",
  blue: "/sounds/blue.mp3",
  green: "/sounds/green.mp3",
  yellow: "/sounds/yellow.mp3",
  wrong: "/sounds/wrong.mp3",
} as const;

type Colour = (typeof BUTTON_COLOURS)[number];
type SoundName = keyof typeof SOUND_PATHS;

function getStoredNumber(key: string) {
  const value = Number(window.localStorage.getItem(key));
  return Number.isFinite(value) ? value : 0;
}

export function useSimonGame() {
  const [title, setTitle] = useState(TITLE_START);
  const [level, setLevel] = useState(0);
  const [completedLevel, setCompletedLevel] = useState(0);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [lastCombo, setLastCombo] = useState<number | null>(null);
  const [highScore, setHighScore] = useState(() =>
    getStoredNumber("highScore"),
  );
  const [bestCombo, setBestCombo] = useState(() =>
    getStoredNumber("bestCombo"),
  );
  const [combo, setCombo] = useState(0);
  const [comboMessage, setComboMessage] = useState("");
  const [started, setStarted] = useState(false);
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isShakeActive, setIsShakeActive] = useState(false);
  const [isComboBurstActive, setIsComboBurstActive] = useState(false);
  const [isAudioReady, setIsAudioReady] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [activeColour, setActiveColour] = useState<Colour | "">("");

  const gamePatternRef = useRef<Colour[]>([]);
  const userPatternRef = useRef<Colour[]>([]);
  const audioUnlockedRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const startedRef = useRef(false);
  const isStartingRef = useRef(false);
  const timeoutsRef = useRef<number[]>([]);
  const handleUserActionRef = useRef<(colour: Colour) => void>(() => {});
  const soundsRef = useRef<Record<SoundName, HTMLAudioElement> | null>(null);
  const inputEnabled = started && !isPlayingSequence && !isGameOver;

  // Audio activation must come from a user gesture, so the AudioContext is
  // created lazily and only resumed from the startup button.
  function getAudioContext() {
    if (audioContextRef.current) {
      return audioContextRef.current;
    }

    const AudioContextCtor =
      window.AudioContext ||
      (
        window as Window & {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext;

    if (!AudioContextCtor) {
      return null;
    }

    const audioContext = new AudioContextCtor();
    audioContextRef.current = audioContext;
    return audioContext;
  }

  function clearScheduledTimeouts() {
    timeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
    timeoutsRef.current = [];
  }

  function scheduleTimeout(callback: () => void, delay: number) {
    const timeoutId = window.setTimeout(() => {
      timeoutsRef.current = timeoutsRef.current.filter(
        (id) => id !== timeoutId,
      );
      callback();
    }, delay);

    timeoutsRef.current.push(timeoutId);
    return timeoutId;
  }

  function playSound(name: Colour | "wrong") {
    const sound = soundsRef.current?.[name];
    if (!sound) return;

    sound.currentTime = 0;
    const playAttempt = sound.play();
    if (playAttempt && typeof playAttempt.catch === "function") {
      playAttempt.catch(() => {});
    }
  }

  function animatePress(colour: Colour) {
    setActiveColour(colour);

    scheduleTimeout(() => {
      setActiveColour((currentColour) =>
        currentColour === colour ? "" : currentColour,
      );
    }, 300);
  }

  function updateHighScore(score: number) {
    setHighScore((currentHighScore) => {
      if (score <= currentHighScore) {
        return currentHighScore;
      }

      window.localStorage.setItem("highScore", String(score));
      return score;
    });
  }

  function updateBestCombo(comboValue: number) {
    setBestCombo((currentBestCombo) => {
      if (comboValue <= currentBestCombo) {
        return currentBestCombo;
      }

      window.localStorage.setItem("bestCombo", String(comboValue));
      return comboValue;
    });
  }

  function showFlashMessage(message: string, isBurst = false) {
    if (isBurst) {
      setIsComboBurstActive(true);
      scheduleTimeout(() => setIsComboBurstActive(false), 300);
    }

    setComboMessage(message);
    scheduleTimeout(() => setComboMessage(""), 800);
  }

  // Combo feedback is purely presentational, so it is handled independently
  // from the sequence/score state.
  function showCombo(comboCount: number) {
    if (comboCount < 2) return;

    showFlashMessage(`x${comboCount} Streak!`, comboCount % 5 === 0);
  }

  function resetRunState() {
    setStarted(false);
    setLevel(0);
    setCompletedLevel(0);
    setCombo(0);
    setIsPlayingSequence(false);
    setActiveColour("");
    setTitle(TITLE_START);
    gamePatternRef.current = [];
    userPatternRef.current = [];
  }

  function gameOver(currentCombo: number) {
    const score = Math.max(level - 1, 0);

    setLastScore(score);
    setLastCombo(currentCombo);
    setTitle("Game Over!");
    setIsGameOver(true);
    setIsShakeActive(true);
    setIsPlayingSequence(false);
    setCombo(0);
    playSound("wrong");

    scheduleTimeout(() => {
      setIsGameOver(false);
      setIsShakeActive(false);
      resetRunState();
    }, 2000);
  }

  function playSequence(startDelay = 0) {
    setIsPlayingSequence(true);

    // Replay the full pattern in order and only re-enable input after the
    // final pad animation has finished.
    gamePatternRef.current.forEach((colour, index) => {
      scheduleTimeout(
        () => {
          animatePress(colour);
          playSound(colour);

          if (index === gamePatternRef.current.length - 1) {
            scheduleTimeout(() => {
              setIsPlayingSequence(false);
            }, 300);
          }
        },
        startDelay + index * 600,
      );
    });
  }

  function queueNextSequence(startDelay = 0) {
    userPatternRef.current = [];
    const nextLevelValue = level + 1;
    const randomNumber = Math.floor(Math.random() * BUTTON_COLOURS.length);
    const randomChosenColour = BUTTON_COLOURS[randomNumber];

    gamePatternRef.current = [...gamePatternRef.current, randomChosenColour];
    setLevel(nextLevelValue);
    setTitle(`Level ${nextLevelValue}`);
    playSequence(startDelay);
  }

  function playOpeningSequenceImmediately() {
    userPatternRef.current = [];
    const randomNumber = Math.floor(Math.random() * BUTTON_COLOURS.length);
    const randomChosenColour = BUTTON_COLOURS[randomNumber];

    gamePatternRef.current = [randomChosenColour];
    setLevel(1);
    setTitle("Level 1");
    setIsPlayingSequence(true);
    animatePress(randomChosenColour);
    playSound(randomChosenColour);

    scheduleTimeout(() => {
      setIsPlayingSequence(false);
    }, 300);
  }

  // Starting a run resets the transient round state and immediately plays the
  // opening note so the first turn feels direct.
  function startGame() {
    if (startedRef.current || isStartingRef.current) return;

    isStartingRef.current = true;
    clearScheduledTimeouts();
    startedRef.current = true;
    setStarted(true);
    setTitle(TITLE_START);
    setComboMessage("");
    setIsComboBurstActive(false);
    setIsGameOver(false);
    setIsShakeActive(false);
    gamePatternRef.current = [];
    userPatternRef.current = [];
    setLevel(0);
    setCombo(0);
    setCompletedLevel(0);
    playOpeningSequenceImmediately();
    isStartingRef.current = false;
  }

  function handleUserAction(colour: Colour) {
    // User input is validated step-by-step against the generated pattern.
    userPatternRef.current = [...userPatternRef.current, colour];
    playSound(colour);
    animatePress(colour);

    const currentIndex = userPatternRef.current.length - 1;

    if (
      gamePatternRef.current[currentIndex] !==
      userPatternRef.current[currentIndex]
    ) {
      gameOver(combo);
      return;
    }

    const nextCombo = combo + 1;
    const beatBestCombo = nextCombo > bestCombo;
    setCombo(nextCombo);
    updateBestCombo(nextCombo);
    setTitle(TITLE_SUCCESS);

    if (userPatternRef.current.length === gamePatternRef.current.length) {
      const beatHighScore = level > highScore;
      updateHighScore(level);
      setCompletedLevel(level);

      if (beatHighScore && beatBestCombo) {
        showFlashMessage("New High Score + Combo!");
      } else if (beatHighScore) {
        showFlashMessage("New High Score!");
      } else if (beatBestCombo) {
        showFlashMessage("New Best Combo!");
      } else {
        showCombo(nextCombo);
      }

      scheduleTimeout(() => {
        queueNextSequence();
      }, 800);
      return;
    }

    if (beatBestCombo) {
      showFlashMessage("New Best Combo!");
      return;
    }

    showCombo(nextCombo);
  }

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  useEffect(() => {
    // Keyboard listeners stay stable while still calling the latest game logic
    // through a ref-backed handler.
    handleUserActionRef.current = handleUserAction;
  });

  useEffect(() => {
    // Preload the original Simon sounds up front so startup can switch from
    // "Preparing audio" to the enable/start flow as soon as the assets are ready.
    soundsRef.current = {
      red: new Audio(SOUND_PATHS.red),
      blue: new Audio(SOUND_PATHS.blue),
      green: new Audio(SOUND_PATHS.green),
      yellow: new Audio(SOUND_PATHS.yellow),
      wrong: new Audio(SOUND_PATHS.wrong),
    };

    Object.values(soundsRef.current).forEach((sound) => {
      sound.preload = "auto";
      sound.load();
    });

    void Promise.all(
      Object.values(soundsRef.current).map((sound) => {
        if (sound.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
          return Promise.resolve();
        }

        return new Promise<void>((resolve) => {
          const finish = () => {
            sound.removeEventListener("canplaythrough", handleCanPlayThrough);
            sound.removeEventListener("loadeddata", handleLoadedData);
            sound.removeEventListener("error", handleError);
            resolve();
          };

          const handleCanPlayThrough = () => finish();
          const handleLoadedData = () => finish();
          const handleError = () => finish();

          sound.addEventListener("canplaythrough", handleCanPlayThrough, {
            once: true,
          });
          sound.addEventListener("loadeddata", handleLoadedData, {
            once: true,
          });
          sound.addEventListener("error", handleError, { once: true });
        });
      }),
    ).then(() => {
      setIsAudioReady(true);
    });

    return () => {
      clearScheduledTimeouts();
      audioContextRef.current?.close().catch(() => {});
      Object.values(soundsRef.current ?? {}).forEach((sound) => {
        sound.pause();
        sound.currentTime = 0;
      });
    };
  }, []);

  useEffect(() => {
    async function handleKeyDown(event: globalThis.KeyboardEvent) {
      const pressedKey = event.key.toLowerCase();
      const chosenColour = KEY_MAP[pressedKey as keyof typeof KEY_MAP];

      if (!started) return;

      if (!chosenColour || isPlayingSequence || !inputEnabled) return;
      handleUserActionRef.current(chosenColour);
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [inputEnabled, isPlayingSequence, started]);

  function handleStartPress() {
    if (!isAudioEnabled) return;
    if (started || startedRef.current || isStartingRef.current) return;

    startGame();
  }

  function handleEnableAudioPress() {
    if (isAudioEnabled || isStartingRef.current) return;

    const audioContext = getAudioContext();
    if (!audioContext) {
      setIsAudioEnabled(true);
      audioUnlockedRef.current = true;
      return;
    }

    isStartingRef.current = true;

    void audioContext
      .resume()
      .then(() => {
        audioUnlockedRef.current = audioContext.state === "running";
        setIsAudioEnabled(audioUnlockedRef.current);
      })
      .catch(() => {
        setIsAudioEnabled(false);
      })
      .finally(() => {
        isStartingRef.current = false;
      });
  }

  async function handleButtonClick(colour: Colour) {
    if (!started || isPlayingSequence || !inputEnabled) return;
    handleUserAction(colour);
  }

  async function handleButtonKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    colour: Colour,
  ) {
    if (event.key !== "Enter" && event.key !== " ") return;

    event.preventDefault();

    if (!started || isPlayingSequence || !inputEnabled) return;
    handleUserAction(colour);
  }

  function handleBoardMouseDown(event: MouseEvent<HTMLElement>) {
    if (!started) {
      event.stopPropagation();
    }
  }

  return {
    activeColour,
    bestCombo,
    combo,
    comboMessage,
    handleBoardMouseDown,
    handleButtonClick,
    handleButtonKeyDown,
    handleEnableAudioPress,
    handleStartPress,
    highScore,
    isAudioReady,
    inputEnabled,
    isAudioEnabled,
    isComboBurstActive,
    isGameOver,
    isPlayingSequence,
    isShakeActive,
    lastCombo,
    levelDisplay: completedLevel,
    score: lastScore,
    started,
    title,
  };
}
