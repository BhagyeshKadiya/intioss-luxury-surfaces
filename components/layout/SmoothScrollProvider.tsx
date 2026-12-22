"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import {
  registerNavigationIntent,
  wasRecentPopNavigation,
  markClientNavigation,
} from "@/lib/navigationIntent";

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const firstPathRunRef = useRef(true);

  // Record popstate (Back/Forward) as early as possible so pages can restore state
  useEffect(() => {
    registerNavigationIntent();
  }, []);

  useEffect(() => {
    // Respect prefers-reduced-motion and keep native 120Hz touch scrolling on coarse mobile pointers
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReducedMotion || isCoarsePointer) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 0.95,
      prevent: (node) =>
        Boolean(
          node.closest('[role="dialog"], [data-lenis-prevent], .overflow-y-auto, aside')
        ),
    });

    lenisRef.current = lenis;

    if (typeof window !== "undefined") {
      (window as any).__lenis = lenis;
    }

    // Sync Lenis scroll ticks with window scroll event for framer-motion and navbars
    let dispatchingScroll = false;
    lenis.on("scroll", () => {
      if (dispatchingScroll) return;
      dispatchingScroll = true;
      try {
        window.dispatchEvent(new Event("scroll"));
      } finally {
        dispatchingScroll = false;
      }
    });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      if (typeof window !== "undefined") {
        delete (window as any).__lenis;
      }
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // When navigating to any page, ensure scroll always resets to the top unless an anchor hash is present
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (firstPathRunRef.current) {
      firstPathRunRef.current = false;
    } else {
      markClientNavigation();
    }

    // Browser Back/Forward: let the destination page restore its own scroll position.
    if (wasRecentPopNavigation()) return;

    // Mobile private-viewing deep link (/contact?stone=...): the consultation section
    // validates the stone and positions the form itself, so do not force the top here.
    const isMobileStoneDeepLink =
      window.innerWidth < 768 &&
      window.location.pathname === "/contact" &&
      new URLSearchParams(window.location.search).has("stone");
    if (isMobileStoneDeepLink && !window.location.hash) return;

    const scrollToTopOrHash = () => {
      const hash = window.location.hash;
      if (hash) {
        const targetElement = document.querySelector(hash);
        if (targetElement) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(targetElement as HTMLElement, { offset: -90 });
          } else {
            targetElement.scrollIntoView({ behavior: "smooth" });
          }
          return;
        }
      }

      // No hash: Reset scroll strictly to top (0, 0)
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      }
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    // Immediate reset
    scrollToTopOrHash();

    // Re-verify shortly after DOM hydration to prevent any scroll jump
    const timer = setTimeout(scrollToTopOrHash, 30);
    return () => clearTimeout(timer);
  }, [pathname]);

  return <>{children}</>;
}
