"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Memutar ulang satu adegan demo setiap `duration` ms, mulai saat terlihat di layar. */
export function LoopScene({ scene, duration }: { scene: ReactNode; duration: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(-1);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRound((value) => (value < 0 ? 0 : value));
          if (!reduced && !timer)
            timer = setInterval(() => setRound((value) => value + 1), duration);
        } else if (timer) {
          clearInterval(timer);
          timer = undefined;
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [duration]);

  return (
    <div ref={ref} className="career-card hd-card hd-card-solo">
      {round >= 0 && (
        <div key={round} className="hd-stage">
          {scene}
        </div>
      )}
    </div>
  );
}
