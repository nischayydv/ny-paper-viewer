"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const TOTAL = 75;

const STATUS = {
  NOTVISITED: "notvisited",
  SKIPPED: "skipped",
  ANSWERED: "answered",
  MARKED: "marked",
  ANSWMARKED: "answmarked",
};

const STATUS_LABEL = {
  notvisited: "Not Visited",
  skipped: "Skipped",
  answered: "Answered",
  marked: "Marked for Review",
  answmarked: "Answered & Marked for Review",
};

const STATUS_COLORS = {
  notvisited: "bg-[#1c2733] text-slate-300 border-[#2a3948]",
  skipped: "bg-cyber-danger/90 text-white border-cyber-danger",
  answered: "bg-cyber-accent2/90 text-black border-cyber-accent2",
  marked: "bg-cyber-purple/90 text-white border-cyber-purple",
  answmarked: "bg-cyber-accent/90 text-black border-cyber-accent",
};

function initialState() {
  const s = {};
  for (let i = 1; i <= TOTAL; i++) s[i] = STATUS.NOTVISITED;
  return s;
}

export default function Page() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [current, setCurrent] = useState(1);
  const [state, setState] = useState(initialState);
  const [devtoolsOpen, setDevtoolsOpen] = useState(false);
  const [summary, setSummary] = useState(null);

  // check for existing session on load
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setUnlocked(Boolean(d.unlocked)))
      .catch(() => setUnlocked(false))
      .finally(() => setCheckingSession(false));
  }, []);

  // deterrents
  useEffect(() => {
    const blockContext = (e) => e.preventDefault();
    const blockDrag = (e) => e.preventDefault();
    const blockSelect = (e) => e.preventDefault();
    const blockCopy = (e) => e.preventDefault();
    const blockKeys = (e) => {
      const k = e.key.toLowerCase();
      if (e.ctrlKey && ["s", "u", "c", "p", "a"].includes(k)) e.preventDefault();
      if (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(k)) e.preventDefault();
      if (e.key === "F12") e.preventDefault();
    };

    document.addEventListener("contextmenu", blockContext);
    document.addEventListener("dragstart", blockDrag);
    document.addEventListener("selectstart", blockSelect);
    document.addEventListener("copy", blockCopy);
    document.addEventListener("cut", blockCopy);
    document.addEventListener("keydown", blockKeys);

    const threshold = 160;
    const interval = setInterval(() => {
      const widthDiff = window.outerWidth - window.innerWidth > threshold;
      const heightDiff = window.outerHeight - window.innerHeight > threshold;
      setDevtoolsOpen(Boolean(widthDiff || heightDiff));
    }, 800);

    return () => {
      document.removeEventListener("contextmenu", blockContext);
      document.removeEventListener("dragstart", blockDrag);
      document.removeEventListener("selectstart", blockSelect);
      document.removeEventListener("copy", blockCopy);
      document.removeEventListener("cut", blockCopy);
      document.removeEventListener("keydown", blockKeys);
      clearInterval(interval);
    };
  }, []);

  const handleUnlock = useCallback(async () => {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: keyInput }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setUnlocked(true);
      } else {
        setError(data.message || "Incorrect key. Access denied.");
        setShake(true);
        setKeyInput("");
        setTimeout(() => setShake(false), 500);
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSubmitting(false);
    }
  }, [keyInput]);

  const handleLogout = useCallback(async () => {
    await fetch("/api/logout", { method: "POST" });
    setUnlocked(false);
    setState(initialState());
    setCurrent(1);
    setSummary(null);
  }, []);

  const progress = useMemo(() => {
    let answered = 0, marked = 0, skipped = 0, notvisited = 0;
    for (let i = 1; i <= TOTAL; i++) {
      const s = state[i];
      if (s === STATUS.ANSWERED) answered++;
      else if (s === STATUS.ANSWMARKED) { answered++; marked++; }
      else if (s === STATUS.MARKED) marked++;
      else if (s === STATUS.SKIPPED) skipped++;
      else notvisited++;
    }
    return { answered, marked, skipped, notvisited };
  }, [state]);

  const goTo = useCallback((i) => {
    if (i < 1 || i > TOTAL) return;
    setCurrent(i);
  }, []);

  const setStatusFor = useCallback((i, status) => {
    setState((prev) => ({ ...prev, [i]: status }));
  }, []);

  const saveAndNext = useCallback(() => {
    setState((prev) => {
      const cur = prev[current];
      const next = cur === STATUS.MARKED || cur === STATUS.ANSWMARKED ? STATUS.ANSWMARKED : STATUS.ANSWERED;
      return { ...prev, [current]: next };
    });
    goTo(current + 1);
  }, [current, goTo]);

  const markForReview = useCallback(() => {
    setState((prev) => {
      const cur = prev[current];
      const next = cur === STATUS.ANSWERED || cur === STATUS.ANSWMARKED ? STATUS.ANSWMARKED : STATUS.MARKED;
      return { ...prev, [current]: next };
    });
    goTo(current + 1);
  }, [current, goTo]);

  const clearResponse = useCallback(() => {
    setStatusFor(current, STATUS.SKIPPED);
  }, [current, setStatusFor]);

  const submitTest = useCallback(() => {
    setSummary(progress);
  }, [progress]);

  useEffect(() => {
    const onKey = (e) => {
      if (!unlocked) return;
      if (e.key === "ArrowRight") goTo(current + 1);
      if (e.key === "ArrowLeft") goTo(current - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unlocked, current, goTo]);

  return (
    <main
      onContextMenu={(e) => e.preventDefault()}
      className="scanlines grid-bg min-h-screen bg-cyber-bg text-slate-200 relative overflow-hidden"
    >
      <AnimatePresence>{devtoolsOpen && <DevtoolsBlock key="dt" />}</AnimatePresence>

      <AnimatePresence mode="wait">
        {checkingSession ? (
          <motion.div
            key="checking"
            className="min-h-screen flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <span className="text-cyber-accent text-glow animate-pulse text-sm tracking-widest">
              INITIALIZING SECURE SESSION...
            </span>
          </motion.div>
        ) : !unlocked ? (
          <LockScreen
            key="lock"
            keyInput={keyInput}
            setKeyInput={setKeyInput}
            onUnlock={handleUnlock}
            error={error}
            shake={shake}
            submitting={submitting}
          />
        ) : (
          <Viewer
            key="viewer"
            current={current}
            goTo={goTo}
            state={state}
            progress={progress}
            saveAndNext={saveAndNext}
            markForReview={markForReview}
            clearResponse={clearResponse}
            submitTest={submitTest}
            onLogout={handleLogout}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {summary && (
          <SummaryModal
            key="summary"
            summary={summary}
            onClose={() => setSummary(null)}
          />
        )}
      </AnimatePresence>

      <Footer />
    </main>
  );
}

function DevtoolsBlock() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[999] bg-black flex items-center justify-center text-center px-6"
    >
      <div>
        <div className="text-4xl mb-3">&#9888;</div>
        <p className="text-slate-200 text-sm tracking-wide">
          Developer tools detected.<br />Content hidden for protection.
        </p>
      </div>
    </motion.div>
  );
}

function LockScreen({ keyInput, setKeyInput, onUnlock, error, shake, submitting }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen flex items-center justify-center px-4 relative z-10"
    >
      <motion.div
        animate={shake ? { x: [0, -12, 12, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm bg-cyber-panel/90 backdrop-blur border border-cyber-border rounded-xl p-8 shadow-glow"
      >
        <motion.div
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 14 }}
          className="w-14 h-14 mx-auto mb-5 rounded-full border border-cyber-accent/40 flex items-center justify-center text-cyber-accent text-2xl text-glow"
        >
          &#128274;
        </motion.div>
        <h1 className="text-center text-cyber-accent text-glow font-bold tracking-widest text-sm mb-1">
          RESTRICTED ACCESS
        </h1>
        <p className="text-center text-slate-400 text-xs mb-6">
          Server-side authentication required.<br />Enter the access key to continue.
        </p>

        <input
          type="password"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onUnlock()}
          placeholder="ACCESS KEY"
          autoComplete="off"
          className="w-full bg-black/60 border border-cyber-border focus:border-cyber-accent outline-none text-center tracking-[0.3em] uppercase text-cyber-accent placeholder:text-slate-600 rounded-lg py-3 text-sm transition-colors"
        />

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={onUnlock}
          disabled={submitting}
          className="w-full mt-4 py-3 rounded-lg bg-cyber-accent text-black font-bold tracking-widest text-xs disabled:opacity-50"
        >
          {submitting ? "VERIFYING..." : "UNLOCK"}
        </motion.button>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="text-cyber-danger text-xs text-center mt-3"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

function Viewer({ current, goTo, state, progress, saveAndNext, markForReview, clearResponse, submitTest, onLogout }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="min-h-screen flex flex-col relative z-10"
    >
      <header className="flex items-center justify-between px-5 py-3 border-b border-cyber-border bg-cyber-panel/80 backdrop-blur">
        <div>
          <h1 className="text-sm font-bold text-cyber-accent text-glow tracking-wide">
            SECURE QUESTION PAPER VIEWER
          </h1>
          <p className="text-[11px] text-slate-500">75 Questions &middot; Server-authenticated access</p>
        </div>
        <button
          onClick={onLogout}
          className="text-[11px] px-3 py-1.5 rounded-md border border-cyber-border text-slate-400 hover:text-cyber-danger hover:border-cyber-danger transition-colors"
        >
          Lock &amp; Exit
        </button>
      </header>

      <div className="px-5 py-2 bg-cyber-panel/50 border-b border-cyber-border flex items-center justify-between text-[11px] flex-wrap gap-2">
        <span className="text-cyber-accent font-semibold">Question {current} of {TOTAL}</span>
        <span className="text-slate-400">
          <span className="text-cyber-accent2">Answered {progress.answered}</span>
          {"  |  "}
          <span className="text-cyber-purple">Marked {progress.marked}</span>
          {"  |  "}
          <span className="text-cyber-danger">Skipped {progress.skipped}</span>
          {"  |  "}
          <span className="text-slate-500">Unvisited {progress.notvisited}</span>
        </span>
      </div>

      <div className="flex-1 flex overflow-hidden flex-col lg:flex-row">
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto flex items-start justify-center p-6 relative">
            <AnimatePresence mode="wait">
              <motion.img
                key={current}
                src={`/api/image/${current}`}
                alt={`Question ${current}`}
                draggable={false}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
                className="max-w-full h-auto rounded-lg border border-cyber-border shadow-lg select-none"
              />
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap gap-2 p-4 border-t border-cyber-border bg-cyber-panel/60">
            <ActionButton onClick={markForReview} color="bg-cyber-purple">
              Mark for Review &amp; Next
            </ActionButton>
            <ActionButton onClick={clearResponse} color="bg-slate-600">
              Clear / Skip
            </ActionButton>
            <ActionButton onClick={() => goTo(current - 1)} color="bg-slate-700">
              &larr; Previous
            </ActionButton>
            <ActionButton onClick={saveAndNext} color="bg-cyber-accent2" dark>
              Save &amp; Next &rarr;
            </ActionButton>
            <ActionButton onClick={submitTest} color="bg-cyber-accent" dark extra="ml-auto">
              Submit
            </ActionButton>
          </div>
        </div>

        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-cyber-border bg-cyber-panel/40 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-cyber-border grid grid-cols-2 gap-2 text-[10.5px]">
            <Legend color={STATUS_COLORS.notvisited} label="Not Visited" />
            <Legend color={STATUS_COLORS.skipped} label="Skipped" />
            <Legend color={STATUS_COLORS.answered} label="Answered" />
            <Legend color={STATUS_COLORS.marked} label="Marked" />
            <Legend color={STATUS_COLORS.answmarked} label="Ans + Marked" extra="col-span-2" />
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: TOTAL }, (_, idx) => idx + 1).map((i) => (
                <motion.button
                  key={i}
                  onClick={() => goTo(i)}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.93 }}
                  className={`aspect-square rounded-md text-xs font-bold border transition-all ${STATUS_COLORS[state[i]]} ${
                    i === current ? "ring-2 ring-white/80" : ""
                  }`}
                >
                  {i}
                </motion.button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

function ActionButton({ children, onClick, color, dark, extra = "" }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={`px-4 py-2.5 rounded-md text-xs font-bold ${color} ${dark ? "text-black" : "text-white"} ${extra}`}
    >
      {children}
    </motion.button>
  );
}

function Legend({ color, label, extra = "" }) {
  return (
    <div className={`flex items-center gap-2 ${extra}`}>
      <span className={`w-3.5 h-3.5 rounded-sm border ${color}`} />
      <span className="text-slate-400">{label}</span>
    </div>
  );
}

function SummaryModal({ summary, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-sm flex items-center justify-center px-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 12 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="w-full max-w-xs bg-cyber-panel border border-cyber-border rounded-xl p-6"
      >
        <h3 className="text-cyber-accent text-glow font-bold text-sm mb-4 text-center tracking-wide">
          TEST SUMMARY
        </h3>
        <div className="space-y-2 text-xs">
          <Row label="Answered" value={summary.answered} color="text-cyber-accent2" />
          <Row label="Marked for Review" value={summary.marked} color="text-cyber-purple" />
          <Row label="Skipped" value={summary.skipped} color="text-cyber-danger" />
          <Row label="Not Visited" value={summary.notvisited} color="text-slate-400" />
        </div>
        <p className="text-[10px] text-slate-500 mt-4 text-center">
          Offline summary only &mdash; nothing is transmitted elsewhere.
        </p>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={onClose}
          className="w-full mt-5 py-2.5 rounded-md bg-cyber-accent text-black font-bold text-xs"
        >
          Close
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

function Row({ label, value, color }) {
  return (
    <div className="flex justify-between border-b border-cyber-border/60 pb-1.5">
      <span className="text-slate-400">{label}</span>
      <span className={`font-bold ${color}`}>{value}</span>
    </div>
  );
}

function Footer() {
  return (
    <div className="fixed bottom-2 left-0 right-0 text-center text-[10px] text-slate-600 tracking-widest z-10 pointer-events-none">
      DEVELOPED BY <span className="text-cyber-accent/80">NY BOTS</span> &middot; OWNER: NISCHAY
    </div>
  );
}
