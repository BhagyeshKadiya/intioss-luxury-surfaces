"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { motion, useScroll, useTransform, useMotionValueEvent, AnimatePresence } from "motion/react";
import { Volume2, VolumeX, Pause, Play } from "lucide-react";
import NextImage from "next/image";
import Link from "next/link";

interface HeroMediaItem {
  type: "image";
  src: string;
  alt: string;
  duration: number; // in milliseconds
}

const HERO_MEDIA: HeroMediaItem[] = [
  {
    type: "image",
    src: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
    alt: "Intioss Golden Statuario Living Room Flooring",
    duration: 5500,
  },
  {
    type: "image",
    src: "/hero/Intioss_Michael-Angelo_Bathroom-Wall-Cladding_04.webp",
    alt: "Intioss Michael Angelo Wall Cladding",
    duration: 5500,
  },
  {
    type: "image",
    src: "/hero/Intioss_White-Travertine_Dining-Table-Top_05.webp",
    alt: "Intioss White Travertine Dining Table Top",
    duration: 5500,
  },
];

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoPlayPaused, setIsAutoPlayPaused] = useState(false);
  // Section 11: Audio is strictly off by default. Only plays on explicit toggle.
  const userExplicitlyEnabled = useRef(false);
  const isOutOfHero = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const pathname = usePathname();
  const { scrollY } = useScroll();

  // Preload upcoming slides into memory
  useEffect(() => {
    if (typeof window === "undefined") return;
    for (let i = 1; i <= 3; i++) {
      const nextItem = HERO_MEDIA[(currentIndex + i) % HERO_MEDIA.length];
      if (nextItem) {
        const img = new Image();
        img.src = nextItem.src;
      }
    }
  }, [currentIndex]);

  // Scroll morph: as user scrolls 0 to 400px, logo shrinks and travels up into navbar position
  const logoScale = useTransform(scrollY, [0, 400], [1, 0.4]);
  const logoY = useTransform(scrollY, [0, 400], [0, -180]);
  const scrollCueOpacity = useTransform(scrollY, [0, 120], [1, 0]);
  const taglineOpacity = useTransform(scrollY, [0, 140], [1, 0]);

  const handlePrevSlide = useCallback(() => {
    if (HERO_MEDIA.length > 0) {
      setCurrentIndex((prev) => (prev - 1 + HERO_MEDIA.length) % HERO_MEDIA.length);
    }
  }, []);

  const handleNextSlide = useCallback(() => {
    if (HERO_MEDIA.length > 0) {
      setCurrentIndex((prev) => (prev + 1) % HERO_MEDIA.length);
    }
  }, []);

  const currentItem = HERO_MEDIA[currentIndex] || HERO_MEDIA[0];

  // Auto-advance timer (respects prefers-reduced-motion and manual pause)
  useEffect(() => {
    if (HERO_MEDIA.length <= 1 || isAutoPlayPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const duration = currentItem.duration || 5500;
    timerRef.current = setTimeout(() => {
      handleNextSlide();
    }, duration);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [currentIndex, handleNextSlide, currentItem.duration, isAutoPlayPaused]);

  // Stop ambient music
  const stopAudio = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  // Play ambient music ONLY when user explicitly enabled it
  const playAudio = useCallback(() => {
    if (!audioRef.current || !userExplicitlyEnabled.current || isOutOfHero.current) return;
    audioRef.current.volume = 0.45;
    audioRef.current
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        setIsPlaying(false);
      });
  }, []);

  // Audio lifecycle: default strictly off, pauses when tab is hidden
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAudio();
      } else if (!isOutOfHero.current && userExplicitlyEnabled.current) {
        playAudio();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, [playAudio, stopAudio]);

  // Stop music when navigating away from home
  useEffect(() => {
    if (pathname !== "/") {
      stopAudio();
    }
  }, [pathname, stopAudio]);

  // Monitor scroll: stop audio when scrolled past Hero
  useMotionValueEvent(scrollY, "change", (latest) => {
    if (latest > 400) {
      if (!isOutOfHero.current) {
        isOutOfHero.current = true;
        stopAudio();
      }
    } else if (latest < 200) {
      if (isOutOfHero.current) {
        isOutOfHero.current = false;
        if (userExplicitlyEnabled.current) {
          playAudio();
        }
      }
    }
  });

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!audioRef.current) return;

    if (isPlaying) {
      userExplicitlyEnabled.current = false;
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      userExplicitlyEnabled.current = true;
      audioRef.current.volume = 0.45;
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(console.error);
    }
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full h-screen-dvh min-h-[540px] max-lg:landscape:min-h-[340px] lg:min-h-[640px] flex items-center justify-center overflow-hidden bg-maroon-deep select-none touch-pan-y"
    >
      {/* Background Classical Violin Audio (Strictly manual, no autoplay) */}
      <audio
        ref={audioRef}
        src="/nastelbom-violin-299793.mp3"
        loop
        preload="none"
      />

      {/* Top App Story Progress Indicators */}
      <div className="absolute top-[calc(4.1rem+env(safe-area-inset-top,0px))] sm:top-24 max-lg:landscape:top-16 left-4 right-4 z-30 flex items-center gap-1.5 max-w-md mx-auto pointer-events-auto">
        {HERO_MEDIA.map((item, idx) => (
          <button
            key={`${item.src}-${idx}`}
            type="button"
            onClick={() => setCurrentIndex(idx)}
            aria-label={`Jump to slide ${idx + 1}`}
            className="flex-1 min-h-[44px] flex items-center focus:outline-none cursor-pointer"
          >
            <div className="w-full h-1 rounded-full bg-white/25 overflow-hidden transition-all duration-300 relative">
              {idx === currentIndex ? (
                <motion.div
                  key={`progress-${idx}`}
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: (item.duration || 5500) / 1000, ease: "linear" }}
                  className="h-full bg-gold shadow-[0_0_8px_#DDB62B]"
                />
              ) : idx < currentIndex ? (
                <div className="h-full w-full bg-[#DDB62B]/75" />
              ) : (
                <div className="h-full w-0 bg-transparent" />
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Background Cinematic WebP Image Sequence with Ken Burns & Swipe Gesture */}
      <AnimatePresence mode="popLayout">
        <motion.img
          key={currentItem.src}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={(_, info) => {
            if (info.offset.x < -40) {
              handleNextSlide();
            } else if (info.offset.x > 40) {
              handlePrevSlide();
            }
          }}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.99 }}
          transition={{
            opacity: { duration: 1.0, ease: "easeInOut" },
            scale: { duration: 7.5, ease: "easeOut" },
          }}
          src={currentItem.src}
          alt={currentItem.alt || "Intioss Luxury Surfaces"}
          fetchPriority={currentIndex === 0 ? "high" : "auto"}
          className="absolute inset-0 w-full h-full object-cover z-0 cursor-grab active:cursor-grabbing will-change-[opacity,transform]"
        />
      </AnimatePresence>

      {/* Center Hero Logo with Scroll Morph */}
      <div className="relative z-20 flex flex-col items-center justify-center text-center px-4 max-w-5xl mx-auto">
        <h1 className="sr-only">
          INTIOSS Luxury Surfaces — Imported Italian Marble, Exotic Quartzite and Semi-Precious Stone Slabs
        </h1>
        <motion.div
          style={{
            scale: logoScale,
            y: logoY,
            opacity: taglineOpacity,
          }}
          className="flex flex-col items-center"
        >
          <div className="relative flex flex-col items-center">
            {/* Option 2: Ultra-thin Frosted Crystal Pill (Architectural Sheer Glass — Veins Flow Through) */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
              className="relative flex flex-col items-center w-[min(92vw,312px)] md:w-auto px-5 py-3.5 md:px-8 md:py-4.5 rounded-[22px] sm:rounded-[26px] border border-white/50 shadow-[0_8px_32px_0_rgba(0,0,0,0.14)] ring-1 ring-white/30 backdrop-blur-xl select-none bg-white/45 md:bg-white/[0.28]"
              style={{
                opacity: taglineOpacity,
              }}
            >
              {/* Original Colored Logo (Maroon & Gold, Compact) - Clickable to Home / Scroll to Top */}
              <Link
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  if (typeof window !== "undefined") {
                    const lenis = (window as any).__lenis;
                    if (lenis) {
                      lenis.scrollTo(0, { duration: 0.8 });
                    }
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className="w-full max-w-[260px] sm:w-[240px] md:w-[270px] lg:w-[300px] md:max-w-[300px] flex items-center justify-center cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
                aria-label="INTIOSS Luxury Surfaces - Return to Home"
              >
                <NextImage
                  src="/Intioss_logo_transparent.png"
                  alt="INTIOSS Luxury Surfaces"
                  width={1024}
                  height={359}
                  className="w-full h-auto object-contain drop-shadow-[0_1px_2px_rgba(255,255,255,0.4)]"
                  priority
                />
              </Link>

              {/* Exclusive Hero Tagline - Readable >= 11px on mobile, exact desktop alignment preserved */}
              <div
                className="mt-2.5 sm:mt-3 w-full md:w-[270px] lg:w-[300px] max-w-[300px] flex items-center justify-center pointer-events-none md:pl-[2.5%] md:pr-[3.0%]"
              >
                <p
                  style={{
                    fontSynthesis: "none",
                  }}
                  className="font-marcellus font-normal text-[11px] leading-snug tracking-[0.03em] md:text-[11.4px] lg:text-[12.6px] md:tracking-[0.0655em] text-maroon-deep text-center md:whitespace-nowrap [text-transform:none]"
                >
                  Breathtaking Stones For The Discerning Few
                </p>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Mobile Swipe Hint Pill — outer scroll fade isolated from inner unified mount animation */}
        <motion.div
          style={{ opacity: taglineOpacity }}
          className="sm:hidden max-lg:landscape:hidden mt-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.35 }}
            className="flex items-center gap-2"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#300C16]/80 backdrop-blur-md rounded-full border border-[#DDB62B]/40 text-[11px] font-montserrat tracking-wider text-ivory/95">
              <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
              <span>Slide {currentIndex + 1} / {HERO_MEDIA.length} · Swipe to explore</span>
            </div>
            <button
              type="button"
              onClick={() => setIsAutoPlayPaused((prev) => !prev)}
              aria-label={isAutoPlayPaused ? "Play slideshow" : "Pause slideshow"}
              className="min-w-[44px] min-h-[44px] -my-2 flex items-center justify-center rounded-full bg-[#300C16]/80 border border-[#DDB62B]/40 text-gold active:scale-95 transition-transform"
            >
              {isAutoPlayPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </motion.div>
        </motion.div>
      </div>

      {/* Luxury Sound Controller */}
      <motion.div
        style={{ opacity: scrollCueOpacity }}
        className="absolute bottom-[calc(var(--mobile-dock-height,62px)+var(--mobile-safe-bottom,0px)+14px)] md:bottom-8 max-lg:landscape:bottom-3 left-3.5 sm:left-10 z-20 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? "Sound On — Mute ambient music" : "Sound — Play ambient music"}
          className="group min-h-[44px] md:min-h-0 flex items-center gap-2 px-3.5 py-2 md:px-3 md:py-1.5 bg-[#300C16]/85 hover:bg-[#300C16]/95 border border-[#DDB62B]/45 hover:border-gold text-ivory/95 hover:text-gold transition-all duration-300 backdrop-blur-xl shadow-lg rounded-full cursor-pointer active:scale-90"
        >
          {isPlaying ? (
            <Volume2 className="w-3.5 h-3.5 text-gold animate-pulse" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-ivory/60 group-hover:text-gold transition-colors" />
          )}

          <div className="flex items-end gap-0.5 h-3 w-3">
            <span
              className={`w-0.5 bg-gold rounded-full transition-all duration-300 ${
                isPlaying ? "h-full animate-pulse" : "h-1 bg-ivory/40"
              }`}
            />
            <span
              className={`w-0.5 bg-gold rounded-full transition-all duration-300 ${
                isPlaying ? "h-2/3 animate-pulse" : "h-1.5 bg-ivory/40"
              }`}
            />
            <span
              className={`w-0.5 bg-gold rounded-full transition-all duration-300 ${
                isPlaying ? "h-5/6 animate-pulse" : "h-1 bg-ivory/40"
              }`}
            />
          </div>

          <span className="font-raleway text-[9px] uppercase tracking-[0.2em] font-medium text-ivory/80 group-hover:text-gold transition-colors">
            {isPlaying ? "Sound On" : "Sound"}
          </span>
        </button>
      </motion.div>

      {/* Minimal Scroll Cue: Pulsing Gold Indicator */}
      <motion.div
        style={{ opacity: scrollCueOpacity }}
        className="hidden sm:flex absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex-col items-center gap-2 pointer-events-none"
      >
        <span className="font-raleway text-[9px] uppercase tracking-[0.3em] text-ivory/60">
          Scroll
        </span>
        <div className="w-[1px] h-10 bg-white/20 relative overflow-hidden">
          <motion.div
            animate={{
              y: ["-100%", "100%"],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="w-full h-1/2 bg-gold"
          />
        </div>
      </motion.div>
    </section>
  );
}
