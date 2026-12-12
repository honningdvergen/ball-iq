// A sheet that leaves as it came (motion audit item 24, 12 Dec 2026).
//
// The leave-quiz sheet got its exit first (QuizEngine.jsx, the same pattern
// written out by hand); this is that pattern for the sheets whose open state
// is a plain true/false. `open` keeps its meaning and still turns false at the
// tap: the hook only keeps the sheet DRAWN for its 200 ms exit, and adds
// "is-open" two frames after it mounts so its transitions have a start. The
// look is app.css .sheet-tx: transitions, not keyframes, so a close while it
// opens, or a reopen while it closes, turns around from where the sheet is.
//
//   const friends = useSheetExit(showFriendsPicker);
//   {friends.drawn && <div className={`diff-overlay ${friends.cls}`} aria-hidden={friends.hidden}>…}
import { useEffect, useState } from 'react'

export function useSheetExit(open) {
  const [drawn, setDrawn] = useState(open)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (open) {
      setDrawn(true)
      let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => setShown(true)) })
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const id = setTimeout(() => setDrawn(false), 240)
    return () => clearTimeout(id)
  }, [open])
  return {
    drawn: open || drawn,
    cls: open && shown ? 'sheet-tx is-open' : 'sheet-tx',
    // The leaving sheet is out of the accessibility tree; focus has gone back already.
    hidden: open ? undefined : 'true',
  }
}
