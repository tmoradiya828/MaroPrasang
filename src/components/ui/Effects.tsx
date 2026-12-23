"use client";

import { useEffect } from "react";

/**
 * Site-wide motion layer (mounted once in the root layout):
 *  - staggered scroll-reveal for cards and sections (also for content rendered after data loads)
 *  - click ripple on buttons / pills / nav links
 *  - a soft trailing cursor ring + gold dot on desktop pointers, with a spotlight in the home hero
 * Everything is skipped automatically for touch-only devices and for `prefers-reduced-motion: reduce`.
 */

const REVEAL_SELECTOR = [
  ".section-title",
  ".feature-card",
  ".step",
  ".template-tile",
  ".price-card",
  ".faq-item",
  ".stat",
  ".card",
  ".gallery-card",
].join(",");

const REVEAL_SKIP = ".editor-root, .modal, .modal-backdrop, .no-reveal";

const RIPPLE_TARGETS = ".btn, .chip, .tab, .rsvp-choice, .side-link";

const CURSOR_HOVER = "a, button, .btn, .chip, .tab, .rsvp-choice, .gallery-preview, summary, label, [role='button']";
const CURSOR_FIELD = "input:not([type='checkbox']):not([type='radio']):not([type='range']), textarea, select";

export default function Effects() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const cleanups: Array<() => void> = [];

    /* ---------- 1. Scroll reveal ---------- */
    if (!reduceMotion && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as HTMLElement;
            el.classList.add("is-visible");
            io.unobserve(el);
            // Once the entrance finishes, drop the reveal classes so normal hover transitions (card lifts, etc.) take over.
            const delay = parseFloat(el.style.getPropertyValue("--reveal-delay")) || 0;
            window.setTimeout(() => {
              el.classList.remove("reveal", "is-visible");
              el.style.removeProperty("--reveal-delay");
            }, 680 + delay);
          }
        },
        { threshold: 0.05, rootMargin: "0px 0px -3% 0px" },
      );

      const register = (el: Element) => {
        if (!(el instanceof HTMLElement)) return;
        if (el.classList.contains("is-visible") || el.classList.contains("no-reveal")) return;
        if (el.closest(REVEAL_SKIP)) return;
        if (!el.style.getPropertyValue("--reveal-delay")) {
          // Cascade siblings slightly so grids settle in one after another.
          const parent = el.parentElement;
          const idx = parent ? Array.prototype.indexOf.call(parent.children, el) : 0;
          el.style.setProperty("--reveal-delay", `${Math.min(Math.max(idx, 0), 5) * 55}ms`);
        }
        el.classList.add("reveal");
        io.observe(el);
      };

      document.querySelectorAll(REVEAL_SELECTOR).forEach(register);

      // Cards rendered after mount (dashboard stats, gallery grids, lists) get picked up here.
      const mo = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          mutation.addedNodes.forEach((node) => {
            if (!(node instanceof HTMLElement)) return;
            if (node.matches(REVEAL_SELECTOR)) register(node);
            node.querySelectorAll(REVEAL_SELECTOR).forEach(register);
          });
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });

      cleanups.push(() => {
        mo.disconnect();
        io.disconnect();
        document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => el.classList.remove("reveal"));
      });
    }

    /* ---------- 2. Click ripple ---------- */
    if (!reduceMotion) {
      const onPointerDown = (event: PointerEvent) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        const target = event.target as Element | null;
        const host = target?.closest?.(RIPPLE_TARGETS) as HTMLElement | null;
        if (!host || host.classList.contains("disabled")) return;
        const rect = host.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const size = Math.max(rect.width, rect.height) * 2.2;
        const ink = document.createElement("span");
        ink.className = "mp-ripple";
        ink.style.width = `${size}px`;
        ink.style.height = `${size}px`;
        ink.style.left = `${event.clientX - rect.left - size / 2}px`;
        ink.style.top = `${event.clientY - rect.top - size / 2}px`;
        host.appendChild(ink);
        window.setTimeout(() => ink.remove(), 700);
      };
      document.addEventListener("pointerdown", onPointerDown, { passive: true });
      cleanups.push(() => document.removeEventListener("pointerdown", onPointerDown));
    }

    /* ---------- 3. Cursor ring + hero spotlight (desktop pointers only) ---------- */
    if (finePointer && !reduceMotion) {
      const ring = document.createElement("div");
      ring.className = "mp-cursor-ring";
      ring.setAttribute("aria-hidden", "true");
      const dot = document.createElement("div");
      dot.className = "mp-cursor-dot";
      dot.setAttribute("aria-hidden", "true");
      document.body.append(ring, dot);
      const root = document.documentElement;

      let x = -100;
      let y = -100;
      let rx = -100;
      let ry = -100;
      let raf = 0;
      let visible = false;

      // Position via the independent `translate` property (not `transform`): it composes AFTER the CSS `scale`
      // state, so growing/shrinking the ring around the pointer never moves its centre off the cursor.
      const frame = () => {
        rx += (x - rx) * 0.18;
        ry += (y - ry) * 0.18;
        ring.style.translate = `${rx.toFixed(1)}px ${ry.toFixed(1)}px`;
        raf = requestAnimationFrame(frame);
      };

      const show = () => {
        if (visible) return;
        visible = true;
        rx = x;
        ry = y;
        root.classList.add("mp-cursor-on");
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      };
      const hide = () => {
        visible = false;
        root.classList.remove("mp-cursor-on");
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        x = event.clientX;
        y = event.clientY;
        dot.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
        show();

        const target = event.target as Element | null;
        const field = !!target?.closest?.(CURSOR_FIELD);
        const hover = !field && !!target?.closest?.(CURSOR_HOVER);
        ring.classList.toggle("is-hover", hover);
        ring.classList.toggle("is-field", field);

        // Spotlight follows the pointer inside the marketing hero.
        const hero = target?.closest?.(".hero") as HTMLElement | null;
        if (hero) {
          const rect = hero.getBoundingClientRect();
          hero.style.setProperty("--hero-mx", `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
          hero.style.setProperty("--hero-my", `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
        }
      };
      const onDown = () => ring.classList.add("is-down");
      const onUp = () => ring.classList.remove("is-down");
      const onBlur = () => hide();

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("pointercancel", onUp, { passive: true });
      window.addEventListener("touchstart", hide, { passive: true });
      window.addEventListener("blur", onBlur);
      root.addEventListener("pointerleave", hide);
      root.addEventListener("pointerenter", show);

      cleanups.push(() => {
        cancelAnimationFrame(raf);
        ring.remove();
        dot.remove();
        root.classList.remove("mp-cursor-on");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        window.removeEventListener("touchstart", hide);
        window.removeEventListener("blur", onBlur);
        root.removeEventListener("pointerleave", hide);
        root.removeEventListener("pointerenter", show);
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
