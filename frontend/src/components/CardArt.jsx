import { useRef } from "react";

export default function CardArt({ src, alt = "", foil = false }) {
  const ref = useRef(null);

  function move(e) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (foil) {
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
    }
    if (e.pointerType === "mouse") {
      el.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
      el.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
    }
  }

  function leave() {
    ref.current?.style.removeProperty("--rx");
    ref.current?.style.removeProperty("--ry");
  }

  return (
    <div
      ref={ref}
      className={`art-wrap${foil ? " is-foil" : ""}`}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      {src ? (
        <img className="art" loading="lazy" src={src} alt={alt} />
      ) : (
        <div className="art" />
      )}
      {foil && (
        <>
          <span className="foil-fx" aria-hidden="true" />
          <span className="foil-glare" aria-hidden="true" />
        </>
      )}
    </div>
  );
}
