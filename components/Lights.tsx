import { useEffect, useState } from "react";

/** A light switch made of the same parts as everything else: a surface and a ball. */
export default function Lights() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(document.documentElement.dataset.theme !== "dark"), []);

  const flip = () => {
    const next = !on;
    document.documentElement.dataset.theme = next ? "light" : "dark";
    try {
      localStorage.setItem("lights", next ? "on" : "off");
    } catch {}
    setOn(next);
  };

  return (
    <button type="button" className="tl lights" role="switch" aria-checked={on} onClick={flip}>
      Lights
      <span className="switch" aria-hidden />
    </button>
  );
}
