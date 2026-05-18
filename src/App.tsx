import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ============================================================
// MATH GOOSE ADVENTURE
// Educational board game where kids learn unit conversions
// ============================================================

const BOARD_SIZE = 40;

// Character roster
const CHARACTERS = [
  { id: "explorer", name: "Exploradora", emoji: "🧭", color: "#F59E0B" },
  { id: "astronaut", name: "Astronauta", emoji: "🚀", color: "#4F46E5" },
  { id: "pirate", name: "Pirata", emoji: "🏴‍☠️", color: "#EF4444" },
  { id: "wizard", name: "Maga", emoji: "🧙", color: "#22C55E" },
];

// Special squares on the board
const SPECIAL_SQUARES = {
  5: { type: "goose", emoji: "🪿", label: "¡Oca! Avanza 3" },
  10: { type: "bonus", emoji: "⭐", label: "¡Bonus! +20 pts" },
  14: { type: "trap", emoji: "🕳️", label: "Trampa: pierde turno" },
  18: { type: "goose", emoji: "🪿", label: "¡Oca! Avanza 3" },
  22: { type: "bridge", emoji: "🌉", label: "¡Puente! Salta a 28" },
  25: { type: "bonus", emoji: "⭐", label: "¡Bonus! +20 pts" },
  30: { type: "trap", emoji: "🕳️", label: "Trampa: pierde turno" },
  34: { type: "goose", emoji: "🪿", label: "¡Oca! Avanza 3" },
  37: { type: "bonus", emoji: "⭐", label: "¡Bonus! +20 pts" },
};

// ============================================================
// PROBLEM GENERATOR — creates unit-conversion questions
// ============================================================
function makeProblem(difficulty) {
  const categories = ["length", "weight", "capacity", "time"];
  const category = categories[Math.floor(Math.random() * categories.length)];

  // Pick a value range based on difficulty
  const ranges = {
    Fácil: [1, 10],
    Medio: [2, 50],
    Difícil: [3, 100],
  };
  const [min, max] = ranges[difficulty];
  const n = Math.floor(Math.random() * (max - min + 1)) + min;

  let question, answer, unit;

  if (category === "length") {
    const variants = [
      { q: `¿Cuántos cm hay en ${n} m?`, a: n * 100, u: "cm" },
      { q: `¿Cuántos m hay en ${n} km?`, a: n * 1000, u: "m" },
      { q: `¿Cuántos mm hay en ${n} cm?`, a: n * 10, u: "mm" },
    ];
    const v = variants[Math.floor(Math.random() * variants.length)];
    question = v.q; answer = v.a; unit = v.u;
  } else if (category === "weight") {
    const variants = [
      { q: `¿Cuántos g hay en ${n} kg?`, a: n * 1000, u: "g" },
      { q: `¿Cuántos mg hay en ${n} g?`, a: n * 1000, u: "mg" },
    ];
    const v = variants[Math.floor(Math.random() * variants.length)];
    question = v.q; answer = v.a; unit = v.u;
  } else if (category === "capacity") {
    const variants = [
      { q: `¿Cuántos ml hay en ${n} L?`, a: n * 1000, u: "ml" },
      { q: `¿Cuántos cl hay en ${n} L?`, a: n * 100, u: "cl" },
    ];
    const v = variants[Math.floor(Math.random() * variants.length)];
    question = v.q; answer = v.a; unit = v.u;
  } else {
    const variants = [
      { q: `¿Cuántos minutos hay en ${n} horas?`, a: n * 60, u: "min" },
      { q: `¿Cuántos segundos hay en ${n} minutos?`, a: n * 60, u: "s" },
    ];
    const v = variants[Math.floor(Math.random() * variants.length)];
    question = v.q; answer = v.a; unit = v.u;
  }

  // Build multiple-choice options
  const wrongs = new Set();
  while (wrongs.size < 3) {
    const offset = [10, 100, -10, -100, answer / 10, answer * 10][Math.floor(Math.random() * 6)];
    const w = Math.max(1, Math.round(answer + offset));
    if (w !== answer) wrongs.add(w);
  }
  const options = [...wrongs, answer].sort(() => Math.random() - 0.5);

  return { question, answer, options, unit, category };
}

const FEEDBACK_OK = ["¡Muy bien!", "¡Excelente!", "¡Correcto!", "¡Eres un crack!"];
const FEEDBACK_BAD = ["Inténtalo otra vez", "Casi lo consigues", "Piensa un poco más", "¡No pasa nada!"];

// ============================================================
// MAIN APP
// ============================================================
export default function MathGooseAdventure() {
  const [screen, setScreen] = useState("home"); // home | game | end
  const [numPlayers, setNumPlayers] = useState(2);
  const [difficulty, setDifficulty] = useState("Medio");
  const [players, setPlayers] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [diceValue, setDiceValue] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [problem, setProblem] = useState(null);
  const [showProblem, setShowProblem] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [winner, setWinner] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const [message, setMessage] = useState("¡Tira el dado para empezar!");
  const [skipTurns, setSkipTurns] = useState({});

  // Start a new game
  const startGame = () => {
    const newPlayers = CHARACTERS.slice(0, numPlayers).map((c) => ({
      ...c, position: 0, score: 0,
    }));
    setPlayers(newPlayers);
    setCurrentTurn(0);
    setDiceValue(null);
    setProblem(null);
    setShowProblem(false);
    setFeedback(null);
    setWinner(null);
    setSkipTurns({});
    setMessage(`Turno de ${newPlayers[0].name}. ¡Tira el dado!`);
    setScreen("game");
  };

  // Move a player to a new position, then handle special squares
  const movePlayer = (idx, target) => {
    let finalPos = Math.min(target, BOARD_SIZE - 1);
    setPlayers((prev) => prev.map((p, i) => i === idx ? { ...p, position: finalPos } : p));

    setTimeout(() => {
      // Win condition
      if (finalPos >= BOARD_SIZE - 1) {
        setWinner(players[idx]);
        setConfetti(true);
        setTimeout(() => setScreen("end"), 1500);
        return;
      }

      // Special squares
      const special = SPECIAL_SQUARES[finalPos];
      if (special) {
        if (special.type === "goose") {
          setMessage(`🪿 ¡Oca! ${players[idx].name} avanza 3 casillas más`);
          setTimeout(() => movePlayer(idx, finalPos + 3), 800);
          return;
        }
        if (special.type === "bridge") {
          setMessage(`🌉 ¡Puente mágico! Salto a la casilla 28`);
          setTimeout(() => movePlayer(idx, 28), 800);
          return;
        }
        if (special.type === "bonus") {
          setMessage(`⭐ ¡Bonus! +20 puntos para ${players[idx].name}`);
          setPlayers((prev) => prev.map((p, i) => i === idx ? { ...p, score: p.score + 20 } : p));
        }
        if (special.type === "trap") {
          setMessage(`🕳️ ¡Trampa! ${players[idx].name} pierde el próximo turno`);
          setSkipTurns((prev) => ({ ...prev, [idx]: true }));
        }
      }

      // Trigger the math challenge
      setTimeout(() => {
        setProblem(makeProblem(difficulty));
        setShowProblem(true);
      }, 700);
    }, 600);
  };

  // Roll the dice and move
  const rollDice = () => {
    if (rolling || showProblem) return;

    // Skip if this player is in a trap
    if (skipTurns[currentTurn]) {
      setMessage(`${players[currentTurn].name} pierde este turno 😅`);
      setSkipTurns((prev) => ({ ...prev, [currentTurn]: false }));
      setTimeout(() => nextTurn(), 1500);
      return;
    }

    setRolling(true);
    setDiceValue(null);
    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
    }, 80);
    setTimeout(() => {
      clearInterval(interval);
      const final = Math.floor(Math.random() * 6) + 1;
      setDiceValue(final);
      setRolling(false);
      const player = players[currentTurn];
      setMessage(`${player.name} sacó un ${final}`);
      movePlayer(currentTurn, player.position + final);
    }, 900);
  };

  // Handle answer selection
  const handleAnswer = (selected) => {
    if (feedback) return;
    const correct = selected === problem.answer;
    if (correct) {
      const msg = FEEDBACK_OK[Math.floor(Math.random() * FEEDBACK_OK.length)];
      setFeedback({ correct: true, msg });
      setPlayers((prev) => prev.map((p, i) =>
        i === currentTurn ? { ...p, score: p.score + 10, position: Math.min(p.position + 1, BOARD_SIZE - 1) } : p
      ));
    } else {
      const msg = FEEDBACK_BAD[Math.floor(Math.random() * FEEDBACK_BAD.length)];
      setFeedback({ correct: false, msg, correctAnswer: problem.answer });
    }

    setTimeout(() => {
      setShowProblem(false);
      setFeedback(null);
      setProblem(null);
      // Check win after bonus move
      const p = players[currentTurn];
      if (correct && p.position + 1 >= BOARD_SIZE - 1) {
        setWinner(p);
        setConfetti(true);
        setTimeout(() => setScreen("end"), 1500);
        return;
      }
      nextTurn();
    }, 2200);
  };

  const nextTurn = () => {
    const next = (currentTurn + 1) % players.length;
    setCurrentTurn(next);
    setDiceValue(null);
    setMessage(`Turno de ${players[next].name}. ¡Tira el dado!`);
  };

  // ==========================================================
  // RENDER
  // ==========================================================
  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center p-4 relative overflow-hidden"
      style={{
        fontFamily: "'Nunito Sans', system-ui, sans-serif",
        background: "radial-gradient(circle at 20% 20%, #FEF3C7 0%, transparent 50%), radial-gradient(circle at 80% 80%, #DBEAFE 0%, transparent 50%), linear-gradient(135deg, #F8FAFC 0%, #FDF2F8 100%)",
      }}
    >
      {/* Decorative floating shapes */}
      <FloatingDecor />

      {screen === "home" && (
        <HomeScreen
          numPlayers={numPlayers}
          setNumPlayers={setNumPlayers}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          onStart={startGame}
        />
      )}

      {screen === "game" && (
        <GameScreen
          players={players}
          currentTurn={currentTurn}
          diceValue={diceValue}
          rolling={rolling}
          rollDice={rollDice}
          message={message}
        />
      )}

      {screen === "end" && (
        <EndScreen
          winner={winner}
          players={players}
          onRestart={() => { setConfetti(false); setScreen("home"); }}
        />
      )}

      {/* Math question modal */}
      <AnimatePresence>
        {showProblem && problem && (
          <ProblemModal
            problem={problem}
            feedback={feedback}
            onAnswer={handleAnswer}
            player={players[currentTurn]}
          />
        )}
      </AnimatePresence>

      {/* Confetti on win */}
      {confetti && <Confetti />}
    </div>
  );
}

// ============================================================
// HOME SCREEN
// ============================================================
function HomeScreen({ numPlayers, setNumPlayers, difficulty, setDifficulty, onStart }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl bg-white/80 backdrop-blur-md rounded-[2.5rem] shadow-2xl p-8 md:p-12 border-4 border-white relative z-10"
      style={{ boxShadow: "0 20px 60px -10px rgba(79,70,229,0.25), 0 0 0 4px rgba(255,255,255,0.5)" }}
    >
      <motion.div
        animate={{ rotate: [-2, 2, -2] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="text-center mb-2"
      >
        <div className="text-7xl md:text-8xl mb-2">🪿</div>
      </motion.div>

      <h1
        className="text-5xl md:text-6xl font-black text-center mb-2 leading-none"
        style={{
          fontFamily: "'Baloo 2', 'Nunito Sans', cursive",
          background: "linear-gradient(135deg, #4F46E5 0%, #22C55E 50%, #F59E0B 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          textShadow: "0 4px 12px rgba(79,70,229,0.15)",
        }}
      >
        Math Goose
      </h1>
      <p className="text-center text-2xl font-bold text-slate-600 mb-8" style={{ fontFamily: "'Baloo 2', cursive" }}>
        ¡Aventura de medidas! ✨
      </p>

      {/* Player selector */}
      <div className="mb-6">
        <label className="block text-lg font-bold text-slate-700 mb-3 text-center">
          👥 ¿Cuántos jugadores?
        </label>
        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              onClick={() => setNumPlayers(n)}
              className={`py-4 rounded-2xl font-black text-2xl transition-all border-4 ${
                numPlayers === n
                  ? "bg-indigo-600 text-white border-indigo-700 scale-105 shadow-lg"
                  : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Difficulty selector */}
      <div className="mb-8">
        <label className="block text-lg font-bold text-slate-700 mb-3 text-center">
          🎯 Dificultad
        </label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { d: "Fácil", emoji: "🌱", color: "#22C55E" },
            { d: "Medio", emoji: "🔥", color: "#F59E0B" },
            { d: "Difícil", emoji: "⚡", color: "#EF4444" },
          ].map(({ d, emoji, color }) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`py-4 rounded-2xl font-bold text-lg transition-all border-4 ${
                difficulty === d ? "text-white scale-105 shadow-lg" : "bg-white text-slate-600 border-slate-200"
              }`}
              style={difficulty === d ? { backgroundColor: color, borderColor: color } : {}}
            >
              <div className="text-2xl mb-1">{emoji}</div>
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Play button */}
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={onStart}
        className="w-full py-5 rounded-3xl text-white text-3xl font-black shadow-xl border-b-8 active:border-b-4 active:translate-y-1 transition-all"
        style={{
          fontFamily: "'Baloo 2', cursive",
          background: "linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)",
          borderColor: "#B91C1C",
          textShadow: "0 2px 4px rgba(0,0,0,0.2)",
        }}
      >
        ▶ ¡JUGAR!
      </motion.button>
    </motion.div>
  );
}

// ============================================================
// GAME SCREEN — board + dice + scoreboard
// ============================================================
function GameScreen({ players, currentTurn, diceValue, rolling, rollDice, message }) {
  return (
    <div className="w-full max-w-6xl flex flex-col lg:flex-row gap-4 z-10">
      {/* Left: scoreboard + dice */}
      <div className="lg:w-72 flex flex-col gap-4">
        <Scoreboard players={players} currentTurn={currentTurn} />
        <DicePanel
          diceValue={diceValue}
          rolling={rolling}
          rollDice={rollDice}
          message={message}
          currentPlayer={players[currentTurn]}
        />
      </div>

      {/* Right: the board */}
      <div className="flex-1">
        <Board players={players} currentTurn={currentTurn} />
      </div>
    </div>
  );
}

function Scoreboard({ players, currentTurn }) {
  return (
    <div className="bg-white/80 backdrop-blur-md rounded-3xl p-4 border-4 border-white shadow-xl">
      <h3 className="text-xl font-black text-slate-700 mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
        🏆 Marcador
      </h3>
      <div className="space-y-2">
        {players.map((p, i) => (
          <motion.div
            key={p.id}
            animate={{ scale: i === currentTurn ? 1.03 : 1 }}
            className={`flex items-center gap-3 p-2 rounded-2xl transition-all ${
              i === currentTurn ? "bg-yellow-100 border-2 border-yellow-400" : "bg-slate-50 border-2 border-transparent"
            }`}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-md"
              style={{ backgroundColor: p.color }}
            >
              {p.emoji}
            </div>
            <div className="flex-1">
              <div className="font-bold text-sm text-slate-700">{p.name}</div>
              <div className="text-xs text-slate-500">Casilla {p.position + 1}</div>
            </div>
            <div className="font-black text-indigo-600 text-lg">{p.score}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function DicePanel({ diceValue, rolling, rollDice, message, currentPlayer }) {
  const DOTS = {
    1: [[1, 1]],
    2: [[0, 0], [2, 2]],
    3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [0, 2], [2, 0], [2, 2]],
    5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
    6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
  };

  return (
    <div className="bg-white/80 backdrop-blur-md rounded-3xl p-4 border-4 border-white shadow-xl flex flex-col items-center">
      <p className="text-center text-sm font-bold text-slate-600 mb-3 min-h-[2.5rem]">{message}</p>

      <motion.div
        animate={rolling ? { rotate: [0, 360, 720], scale: [1, 1.1, 1] } : {}}
        transition={{ duration: 0.9 }}
        className="w-24 h-24 bg-white rounded-2xl shadow-xl border-4 border-slate-200 flex items-center justify-center mb-4 relative"
        style={{
          background: "linear-gradient(135deg, #fff 0%, #f1f5f9 100%)",
          boxShadow: "inset -4px -4px 8px rgba(0,0,0,0.08), 0 8px 16px rgba(0,0,0,0.1)",
        }}
      >
        {diceValue ? (
          <div className="grid grid-cols-3 grid-rows-3 gap-1 w-16 h-16">
            {Array.from({ length: 9 }).map((_, idx) => {
              const row = Math.floor(idx / 3);
              const col = idx % 3;
              const hasDot = DOTS[diceValue].some(([r, c]) => r === row && c === col);
              return (
                <div
                  key={idx}
                  className={`rounded-full ${hasDot ? "bg-slate-800" : ""}`}
                  style={hasDot ? { boxShadow: "inset 1px 1px 2px rgba(0,0,0,0.3)" } : {}}
                />
              );
            })}
          </div>
        ) : (
          <span className="text-4xl">🎲</span>
        )}
      </motion.div>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={rollDice}
        disabled={rolling}
        className="w-full py-3 rounded-2xl text-white font-black text-lg shadow-lg border-b-4 active:border-b-2 active:translate-y-0.5 transition-all disabled:opacity-50"
        style={{
          fontFamily: "'Baloo 2', cursive",
          backgroundColor: currentPlayer?.color || "#4F46E5",
          borderColor: "rgba(0,0,0,0.2)",
        }}
      >
        🎲 TIRAR DADO
      </motion.button>
    </div>
  );
}

// ============================================================
// BOARD — spiral layout of 40 squares
// ============================================================
function Board({ players, currentTurn }) {
  // Build a snake-pattern board: 8 columns × 5 rows
  const cols = 8;
  const rows = 5;
  const squares = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r % 2 === 0 ? r * cols + c : r * cols + (cols - 1 - c);
      squares.push(idx);
    }
  }

  return (
    <div
      className="bg-white/80 backdrop-blur-md rounded-3xl p-3 md:p-5 border-4 border-white shadow-xl"
      style={{
        background: "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(254,243,199,0.7) 100%)",
      }}
    >
      <div
        className="grid gap-1.5 md:gap-2"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}
      >
        {squares.map((idx, i) => {
          const special = SPECIAL_SQUARES[idx];
          const isStart = idx === 0;
          const isEnd = idx === BOARD_SIZE - 1;
          const playersHere = players.map((p, pi) => ({ ...p, pi })).filter((p) => p.position === idx);

          let bg = "bg-white";
          let label = idx + 1;
          let icon = null;

          if (isStart) { bg = "bg-emerald-200"; icon = "🏁"; label = "INICIO"; }
          else if (isEnd) { bg = "bg-amber-300"; icon = "🏆"; label = "META"; }
          else if (special) {
            icon = special.emoji;
            if (special.type === "goose") bg = "bg-emerald-100";
            else if (special.type === "bridge") bg = "bg-sky-100";
            else if (special.type === "trap") bg = "bg-rose-100";
            else if (special.type === "bonus") bg = "bg-amber-100";
          }

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.015 }}
              className={`${bg} aspect-square rounded-xl md:rounded-2xl border-2 border-slate-200 relative flex flex-col items-center justify-center text-[10px] md:text-xs font-bold text-slate-600 overflow-visible`}
              style={{ boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}
            >
              <div className="absolute top-0.5 left-1 text-[8px] md:text-[10px] font-black text-slate-400">
                {isStart || isEnd ? "" : idx + 1}
              </div>
              {icon && <div className="text-xl md:text-2xl">{icon}</div>}
              {(isStart || isEnd) && (
                <div className="text-[8px] md:text-[10px] font-black text-slate-700">{label}</div>
              )}

              {/* Player tokens */}
              {playersHere.length > 0 && (
                <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 z-10">
                  {playersHere.map((p) => (
                    <motion.div
                      key={p.id}
                      layoutId={`player-${p.id}`}
                      transition={{ type: "spring", stiffness: 200, damping: 20 }}
                      className="rounded-full shadow-lg border-2 border-white flex items-center justify-center text-xs md:text-base"
                      style={{
                        backgroundColor: p.color,
                        width: playersHere.length > 2 ? "1.25rem" : "1.75rem",
                        height: playersHere.length > 2 ? "1.25rem" : "1.75rem",
                      }}
                    >
                      {p.emoji}
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-2 justify-center text-[10px] md:text-xs font-bold text-slate-500">
        <span>🪿 Oca: +3</span>
        <span>🌉 Puente</span>
        <span>⭐ Bonus</span>
        <span>🕳️ Trampa</span>
      </div>
    </div>
  );
}

// ============================================================
// PROBLEM MODAL — the math challenge
// ============================================================
function ProblemModal({ problem, feedback, onAnswer, player }) {
  const categoryEmojis = {
    length: "📏", weight: "⚖️", capacity: "🥤", time: "⏰",
  };
  const categoryNames = {
    length: "Longitud", weight: "Peso", capacity: "Capacidad", time: "Tiempo",
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50"
    >
      <motion.div
        initial={{ scale: 0.7, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.7, y: 50 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className="bg-white rounded-[2rem] p-6 md:p-8 max-w-lg w-full shadow-2xl border-4 border-white"
        style={{ boxShadow: "0 25px 60px -10px rgba(0,0,0,0.3)" }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-2xl shadow-md"
            style={{ backgroundColor: player.color }}
          >
            {player.emoji}
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
              {player.name} — Reto
            </div>
            <div className="text-sm font-black text-slate-700">
              {categoryEmojis[problem.category]} {categoryNames[problem.category]}
            </div>
          </div>
        </div>

        {/* Question */}
        <motion.div
          animate={{ scale: [1, 1.02, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="rounded-2xl p-6 mb-5 text-center"
          style={{ background: "linear-gradient(135deg, #EEF2FF 0%, #FEF3C7 100%)" }}
        >
          <p
            className="text-2xl md:text-3xl font-black text-slate-800"
            style={{ fontFamily: "'Baloo 2', cursive" }}
          >
            {problem.question}
          </p>
        </motion.div>

        {/* Answer options */}
        <div className="grid grid-cols-2 gap-3">
          {problem.options.map((opt, i) => {
            const isChosen = feedback && feedback.correct && opt === problem.answer;
            const isWrongChosen = feedback && !feedback.correct;
            const isCorrectShown = feedback && !feedback.correct && opt === problem.answer;

            return (
              <motion.button
                key={i}
                whileHover={!feedback ? { scale: 1.05 } : {}}
                whileTap={!feedback ? { scale: 0.95 } : {}}
                onClick={() => onAnswer(opt)}
                disabled={!!feedback}
                className={`py-5 rounded-2xl text-2xl font-black border-b-4 transition-all ${
                  isChosen ? "bg-emerald-500 text-white border-emerald-700" :
                  isCorrectShown ? "bg-emerald-400 text-white border-emerald-600 animate-pulse" :
                  feedback ? "bg-slate-100 text-slate-400 border-slate-200" :
                  "bg-white text-slate-700 border-slate-300 hover:border-indigo-400 hover:bg-indigo-50"
                }`}
                style={{ fontFamily: "'Baloo 2', cursive" }}
              >
                {opt.toLocaleString()} {problem.unit}
              </motion.button>
            );
          })}
        </div>

        {/* Feedback */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-5 p-4 rounded-2xl text-center font-black text-xl ${
                feedback.correct ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
              }`}
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              <div className="text-3xl mb-1">{feedback.correct ? "🎉" : "💪"}</div>
              {feedback.msg}
              {!feedback.correct && (
                <div className="text-sm font-bold text-slate-600 mt-1">
                  La respuesta era {feedback.correctAnswer} {problem.unit}
                </div>
              )}
              {feedback.correct && (
                <div className="text-sm font-bold text-emerald-600 mt-1">
                  +10 pts y avanzas 1 casilla extra
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// END SCREEN
// ============================================================
function EndScreen({ winner, players, onRestart }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="w-full max-w-xl bg-white/90 backdrop-blur-md rounded-[2.5rem] p-8 md:p-10 border-4 border-white shadow-2xl text-center z-10"
    >
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [-5, 5, -5] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="text-8xl mb-3"
      >
        🏆
      </motion.div>
      <h2
        className="text-4xl md:text-5xl font-black mb-2"
        style={{
          fontFamily: "'Baloo 2', cursive",
          background: "linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        ¡{winner?.name} gana!
      </h2>
      <p className="text-lg font-bold text-slate-600 mb-6">
        {winner?.emoji} ¡Has dominado las medidas!
      </p>

      <div className="bg-slate-50 rounded-2xl p-4 mb-6">
        <h3 className="font-black text-slate-700 mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
          📊 Resultados finales
        </h3>
        <div className="space-y-2">
          {sorted.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3 p-2 bg-white rounded-xl">
              <div className="text-2xl font-black w-8">{["🥇", "🥈", "🥉", "4️⃣"][i]}</div>
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-xl shadow"
                style={{ backgroundColor: p.color }}
              >
                {p.emoji}
              </div>
              <div className="flex-1 text-left font-bold text-slate-700">{p.name}</div>
              <div className="font-black text-indigo-600 text-lg">{p.score} pts</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-indigo-50 rounded-2xl p-4 mb-6">
        <h4 className="font-black text-indigo-700 mb-1" style={{ fontFamily: "'Baloo 2', cursive" }}>
          📚 Lo que aprendiste
        </h4>
        <p className="text-sm text-slate-600 font-medium">
          Conversiones de longitud, peso, capacidad y tiempo. ¡Cada problema te hace más fuerte en matemáticas! 💪
        </p>
      </div>

      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={onRestart}
        className="w-full py-4 rounded-3xl text-white text-2xl font-black shadow-xl border-b-8 active:border-b-4 active:translate-y-1 transition-all"
        style={{
          fontFamily: "'Baloo 2', cursive",
          background: "linear-gradient(135deg, #4F46E5 0%, #22C55E 100%)",
          borderColor: "#1E40AF",
        }}
      >
        🔄 ¡REVANCHA!
      </motion.button>
    </motion.div>
  );
}

// ============================================================
// DECORATIVE EFFECTS
// ============================================================
function FloatingDecor() {
  const shapes = ["📐", "📏", "🧮", "✏️", "⭐", "🎯", "🪿", "🎲"];
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {shapes.map((s, i) => (
        <motion.div
          key={i}
          className="absolute text-4xl opacity-20"
          style={{
            left: `${(i * 13) % 100}%`,
            top: `${(i * 17) % 100}%`,
          }}
          animate={{
            y: [0, -20, 0],
            rotate: [0, 10, -10, 0],
          }}
          transition={{
            duration: 4 + i,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.3,
          }}
        >
          {s}
        </motion.div>
      ))}
    </div>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 60 });
  const colors = ["#4F46E5", "#22C55E", "#F59E0B", "#EF4444", "#EC4899", "#06B6D4"];
  return (
    <div className="fixed inset-0 pointer-events-none z-40">
      {pieces.map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-3 h-3 rounded-sm"
          style={{
            left: `${Math.random() * 100}%`,
            top: "-5%",
            backgroundColor: colors[i % colors.length],
          }}
          animate={{
            top: "110%",
            rotate: 360 * (Math.random() > 0.5 ? 1 : -1) * 3,
            x: (Math.random() - 0.5) * 200,
          }}
          transition={{
            duration: 2.5 + Math.random() * 2,
            ease: "easeIn",
            delay: Math.random() * 0.5,
          }}
        />
      ))}
    </div>
  );
}
