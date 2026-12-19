import { useState, useEffect, useRef, type ReactNode, type CSSProperties } from "react";

function useInView(threshold = 0.12) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // Ein sehr hoher Block (langer Artikeltext) erreicht den Schwellenwert nie:
        // 8 % von 13.000 px sind höher als das Fenster. Dann zählt die erste Berührung.
        const sichtfeld = entry.rootBounds?.height ?? window.innerHeight;
        const unerreichbar = entry.boundingClientRect.height * threshold > sichtfeld * 0.5;
        if (unerreichbar || entry.intersectionRatio >= threshold) {
          setInView(true);
          obs.unobserve(el);
        }
      },
      { threshold: [0, threshold] }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

export function Reveal({ children, delay = 0, className = "", style = {} }: RevealProps) {
  const [ref, inView] = useInView(0.08);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Server-side (SSR) and before hydration: content is fully visible for crawlers
  // Client-side after hydration: animate in via IntersectionObserver
  const isVisible = !isMounted || inView;

  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(28px)",
        transition: isMounted
          ? `opacity 0.9s cubic-bezier(0.16,1,0.3,1) ${delay}s, transform 0.9s cubic-bezier(0.16,1,0.3,1) ${delay}s`
          : "none",
      }}
    >
      {children}
    </div>
  );
}
