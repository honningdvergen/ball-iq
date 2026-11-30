import { useEffect, useLayoutEffect, useRef, useState } from "react";

// The one way a header line may change its FORM when there is no room: a
// hidden copy of the long form (`sizer`) stands in the box and its width is
// compared with the box's (30 Nov 2026, screens/QuizEngine.jsx). A part that
// is only shown or hidden needs none of this: a wrapping row one line high
// does it (components/GameHeader.jsx). Measured before the first paint, again
// when the font is in and when the window changes; `key` is everything that
// decides the long form. No window (a test's render) means the long form.
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useFits(key) {
  const box = useRef(null);
  const sizer = useRef(null);
  const [fits, setFits] = useState(true);
  useBeforePaint(() => {
    let live = true;
    const measure = () => {
      if (!live || !box.current || !sizer.current) return;
      setFits(sizer.current.getBoundingClientRect().width <= box.current.getBoundingClientRect().width);
    };
    measure();
    document.fonts?.ready?.then(measure);
    window.addEventListener("resize", measure);
    return () => { live = false; window.removeEventListener("resize", measure); };
  }, [key]);
  return [box, sizer, fits];
}
