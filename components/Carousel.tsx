"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

type Slide = {
  id: string;
  title: string;
  content: ReactNode;
  locked?: boolean;
};

export default function Carousel({
  slides,
  index,
  select,
  label,
  loop = false,
}: {
  slides: Slide[];
  index: number;
  select: (index: number) => void;
  label: string;
  loop?: boolean;
}) {
  const touch = useRef<{ clientX: number; clientY: number } | null>(null);
  const count = slides.length;
  const target = (step: number) => (loop ? (index + step + count) % count : index + step);
  const available = (i: number) => slides[i] && !slides[i].locked;
  function move(step: number) {
    const i = target(step);
    if (available(i)) select(i);
  }
  return (
    <section
      className="folio"
      aria-label={label}
      aria-roledescription="karusel"
      onKeyDown={(event) => {
        if ((event.target as HTMLElement).closest("input,textarea,select,[contenteditable],dialog")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div
        className="folio-window"
        onTouchStart={(e) => {
          touch.current = e.touches.length === 1 ? e.touches[0] : null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          if (!start) return;
          const end = e.changedTouches[0],
            dx = end.clientX - start.clientX;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5)
            move(dx < 0 ? 1 : -1);
        }}
      >
        {slides.map((slide, i) => {
          let offset = i - index;
          if (loop && Math.abs(offset) > count / 2) offset -= Math.sign(offset) * count;
          return (
            <div
              key={slide.id}
              className="folio-sheet"
              inert={i !== index}
              data-side={offset < 0 ? "left" : offset > 0 ? "right" : "center"}
              style={{
                transform: `translateX(${offset * 100}%) scale(${offset ? 0.94 : 1})`,
                visibility: Math.abs(offset) > 1 ? "hidden" : "visible",
              }}
            >
              {slide.content}
            </div>
          );
        })}
      </div>
      {count > 1 && (
        <div className="folio-nav">
          <button
            type="button"
            aria-label="Sebelumnya"
            disabled={!available(target(-1))}
            onClick={() => move(-1)}
          >
            <ArrowLeft size={18} />
          </button>
          <span className="sr-only" aria-live="polite">
            {slides[index].title}, {index + 1} dari {count}
          </span>
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              aria-current={i === index ? "step" : undefined}
              aria-label={slide.title}
              title={slide.title}
              disabled={slide.locked}
              onClick={() => select(i)}
            >
              <i />
            </button>
          ))}
          <button
            type="button"
            aria-label="Berikutnya"
            disabled={!available(target(1))}
            onClick={() => move(1)}
          >
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
