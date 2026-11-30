"use client";
import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, Variants, useAnimationFrame, useReducedMotion } from "framer-motion";
import Image from "next/image";
import styles from "./Hero.module.css";

// --- KAIZEN OPTIMIZATION: SHARED MULTI-REF SCRAMBLE HOOK ---
// This hook manages scramble state for multiple DOM elements simultaneously.
// It mutates refs directly to ensure perfect 1:1 character sync between 
// different parallax layers (Solid vs Hollow) without React re-renders.
const useSyncScramble = (text: string, refs: React.RefObject<HTMLSpanElement | null>[], enabled: boolean) => {
  const progressRef = useRef(0);
  const currentTextRef = useRef(text);
  const chars = "ABCEFGHJKLNOPRSTUVXYZ";

  useEffect(() => {
    progressRef.current = 0;
    currentTextRef.current = text;
  }, [text]);

  // Framer Motion's high-perf loop
  useAnimationFrame((_time: number, delta: number) => {
    if (!enabled) return;
    if (progressRef.current >= currentTextRef.current.length) {
      refs.forEach(ref => {
          if (ref.current && ref.current.innerText !== currentTextRef.current) {
              ref.current.innerText = currentTextRef.current;
          }
      });
      return;
    }

    progressRef.current += delta * 0.03;

    let output = "";
    for (let i = 0; i < currentTextRef.current.length; i++) {
      if (i < progressRef.current) {
        output += currentTextRef.current[i];
      } else {
        output += chars[Math.floor(Math.random() * chars.length)];
      }
    }

    refs.forEach(ref => {
        if (ref.current) ref.current.innerText = output;
    });
  });
};

export default function Hero() {
  const containerRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  // --- TEXT CYCLING LOGIC ---
  const [index, setIndex] = useState(0);
  const phrases = [
    ["VIDEO", "EDITOR"],
    ["WEB", "DEVELOPER"],
  ];

  const [animReady, setAnimReady] = useState(false);
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    // Small delay to let the component mount before starting animations
    const t = setTimeout(() => setAnimReady(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!animReady || !isInView || reduceMotion) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % phrases.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [animReady, isInView, phrases.length, reduceMotion]);

  const topText = phrases[index][0];
  const bottomText = phrases[index][1];

  // Sync Refs for all layers
  const topSolidRef = useRef<HTMLSpanElement>(null);
  const bottomSolidRef = useRef<HTMLSpanElement>(null);
  const bottomHollowRef = useRef<HTMLSpanElement>(null);

  // Unified scramble animations (paused automatically when Hero is off-screen)
  useSyncScramble(topText, [topSolidRef], animReady && isInView && !reduceMotion);
  useSyncScramble(bottomText, [bottomSolidRef, bottomHollowRef], animReady && isInView && !reduceMotion);

  // --- PARALLAX & ANIMATION ---
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  // 1. Deep Background (Furthest away) -> Scrolls very slowly
  const yDeep = useTransform(scrollYProgress, [0, 1], [0, 400]); 
  
  // 2. Text Layers (Sandwich) -> Both Solid and Hollow move together for perfect sync
  const yText = useTransform(scrollYProgress, [0, 1], [0, 200]);      
  
  // 3. Image (Midground) -> Standard tracking
  const yImage = useTransform(scrollYProgress, [0, 1], [0, 100]);      
  // Smooth opacity fade
  const opacityFade = useTransform(scrollYProgress, [0, 0.5, 0.8], [1, 1, 0]); 

  const fadeInUp: Variants = { 
    hidden: { opacity: 0, y: 40 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: {
        duration: 0.8,
        ease: [0.6, -0.05, 0.01, 0.99]
      }
    }
  };

  const headlineMotion = reduceMotion ? undefined : { y: yText, opacity: opacityFade };
  const headlineAnimation = {
    style: headlineMotion,
    initial: reduceMotion ? false as const : "hidden",
    animate: animReady || reduceMotion ? "visible" : "hidden",
    variants: fadeInUp,
  };

  return (
    <section ref={containerRef} className={styles.hero}>
      <h1 className="sr-only">Video Editor and Web Developer</h1>

      <motion.div
        aria-hidden="true"
        style={reduceMotion ? undefined : { y: yDeep, opacity: opacityFade }}
        className={styles.glow}
      />

      <motion.div aria-hidden="true" {...headlineAnimation} className={styles.topLine}>
        <span ref={topSolidRef}>{topText}</span>
      </motion.div>
      <motion.div aria-hidden="true" {...headlineAnimation} className={styles.bottomLine}>
        <span ref={bottomSolidRef}>{bottomText}</span>
      </motion.div>

      <motion.div
        style={reduceMotion ? undefined : { y: yImage }}
        initial={false}
        className={styles.portrait}
      >
        <Image
          src="/mereal-complete.webp"
          alt="Portrait"
          fill
          className="object-contain object-bottom"
          priority
          sizes="(orientation: landscape) and (max-height: 540px) and (min-width: 560px) 44vw, (min-width: 1024px) min(52vw, 832px), min(92vw, 544px)"
          draggable={false}
        />
      </motion.div>

      <motion.div aria-hidden="true" {...headlineAnimation} className={styles.outline}>
        <span ref={bottomHollowRef}>{bottomText}</span>
      </motion.div>
    </section>
  );
}
