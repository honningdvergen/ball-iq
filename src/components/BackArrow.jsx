// The arrow in a back button: lucide's ArrowLeft as the quiz picker draws it
// (screens/QuizScreen.jsx). It was a typed "←" on about thirty buttons, which
// each phone drew in its own system font (30 Nov 2026). Hidden from screen
// readers: the button round it has the name. It takes the button's colour.
import { ArrowLeft } from "lucide-react";

export default function BackArrow() {
  return <ArrowLeft size={18} strokeWidth={2.25} aria-hidden="true" />;
}
