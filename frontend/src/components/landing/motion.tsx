"use client";

import Link from "next/link";
// Animasi landing tanpa dependensi: teknik dari prompt MotionSites ("Scroll Landing Page",
// "Editorial Collection CTA") ditulis ulang dengan IntersectionObserver + scroll listener.
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// Mengembalikan true sekali saat elemen pertama kali terlihat di viewport.
function useInView<T extends Element>(margin = "0px 0px -60px 0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      const id = requestAnimationFrame(() => setInView(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: margin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [margin]);
  return { ref, inView };
}

/** Fade + naik (+ blur bila `blur`) saat masuk viewport, sekali saja. */
export function Reveal({
  children,
  delay = 0,
  blur = false,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  blur?: boolean;
  className?: string;
  as?: ElementType;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <Tag
      ref={ref}
      className={`ld-reveal${blur ? " ld-reveal-blur" : ""}${inView ? " is-in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}s` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** Angka yang menghitung naik saat terlihat. */
export function CountUp({
  to,
  suffix = "",
  duration = 1400,
}: {
  to: number;
  suffix?: string;
  duration?: number;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>("0px");
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => setValue(to));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, to, duration]);
  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

/** Bilah progres yang terisi saat terlihat. */
export function GrowBar({ to, className }: { to: number; className: string }) {
  const { ref, inView } = useInView<HTMLDivElement>("0px");
  return (
    <div ref={ref} className="progress-track">
      <div
        className={`progress-fill ${className} ld-grow`}
        style={{ width: inView ? `${to}%` : 0 }}
      />
    </div>
  );
}

/** Teks yang menyala kata per kata mengikuti scroll (ScrollReveal di prompt MotionSites). */
export function ScrollWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = useMemo(() => text.split(/\s+/), [text]);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => setProgress(1));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.85;
      const end = vh * 0.35;
      const p = (start - rect.top) / (start - end + rect.height * 0.6);
      setProgress(Math.max(0, Math.min(1, p)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const stagger = 1 / words.length;
  return (
    <p ref={ref} className={`ld-words ${className}`} style={{ rotate: `${(1 - progress) * 2}deg` }}>
      {words.map((word, index) => {
        const local = Math.max(0, Math.min(1, (progress - index * stagger * 0.8) / (stagger * 3)));
        return (
          <span
            key={index}
            style={{ opacity: 0.12 + 0.88 * local, filter: `blur(${(1 - local) * 4}px)` }}
          >
            {word}{" "}
          </span>
        );
      })}
    </p>
  );
}

/** Garis alur yang terisi mengikuti scroll di section "Cara Kerja". */
export function ScrollLine({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => setProgress(1));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.75 - rect.top) / rect.height;
      setProgress(Math.max(0, Math.min(1, p)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={ref} className="ld-steps" style={{ "--ld-progress": progress } as CSSProperties}>
      <div className="ld-steps-line" aria-hidden="true">
        <span />
      </div>
      {children}
    </div>
  );
}

/** Tombol dengan panah yang terbang keluar-masuk saat hover (pola tombol MotionSites). */
export function ArrowLink({
  href,
  children,
  className = "primary-button",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  const [cycle, setCycle] = useState(0);
  const bump = () => setCycle((value) => value + 1);
  return (
    <Link
      href={href}
      className={`${className} ld-arrow-link`}
      onMouseEnter={bump}
      onMouseLeave={bump}
    >
      {children}
      <span className="ld-arrow" aria-hidden="true">
        {cycle === 0 ? (
          <span>→</span>
        ) : (
          <>
            <span key={`out-${cycle}`} className="ld-fly-out">
              →
            </span>
            <span key={`in-${cycle}`} className="ld-fly-in">
              →
            </span>
          </>
        )}
      </span>
    </Link>
  );
}

/**
 * Panggung 3D yang miring mengikuti kursor. Rumus kemiringan dari template MotionSites
 * "Facet Glass": rotateY = x·7° − 1.2°, rotateX = −y·5.5° + .8°, dihaluskan eksponensial.
 * Anak dengan kelas `ld-layer` dan `--z` melayang di kedalaman berbeda (parallax).
 */
export function Tilt3D({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || window.matchMedia("(hover: none)").matches) return;
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    let last = 0;
    const apply = () => {
      node.style.setProperty("--ry", `${(x * 7 - 1.2).toFixed(3)}deg`);
      node.style.setProperty("--rx", `${(-y * 5.5 + 0.8).toFixed(3)}deg`);
      node.style.setProperty("--mx", x.toFixed(4));
      node.style.setProperty("--my", y.toFixed(4));
    };
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const k = 1 - Math.exp(-dt / 0.12);
      x += (targetX - x) * k;
      y += (targetY - y) * k;
      apply();
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.0005) {
        frame = requestAnimationFrame(step);
      } else {
        frame = 0;
      }
    };
    const run = () => {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(step);
      }
    };
    const clamp = (value: number) => Math.max(-1.2, Math.min(1.2, value));
    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      targetX = clamp((event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2));
      targetY = clamp((event.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2));
      run();
    };
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      run();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="ld-stage">
      <div ref={ref} className={`ld-tilt ${className}`}>
        {children}
      </div>
    </div>
  );
}

/** Video latar dekoratif; disembunyikan bila pengguna memilih gerak dikurangi. */
export function AmbientVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (prefersReducedMotion()) {
      video.pause();
      return;
    }
    video.play().catch(() => {});
  }, []);
  return (
    <video
      ref={ref}
      className={`ld-ambient${ready ? " is-ready" : ""}`}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      onCanPlay={() => setReady(true)}
    />
  );
}
