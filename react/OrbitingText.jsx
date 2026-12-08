"use client";

/**
 * AnimateBox.dev — Orbiting Text (React)
 * https://animatebox.dev
 *
 * Circular word ring that spins continuously; hover can speed, pause, or scale.
 * Client component — mount on a sized container.
 * © AnimateBox.dev — free / licensed use per product terms.
 */

import { useEffect, useRef } from "react";
import { createOrbitingText } from "./orbiting-text.js";
import "./OrbitingText.css";

/**
 * @param {{
 *   words?: string[],
 *   separator?: string,
 *   diameter?: number,
 *   color?: string,
 *   fontFamily?: string,
 *   fontSize?: number,
 *   fontWeight?: string | number,
 *   letterSpacing?: string | number,
 *   duration?: number,
 *   delay?: number,
 *   onHover?: "speed" | "pause" | "scale" | null,
 *   hoverScale?: number,
 *   hoverSpeed?: number,
 *   className?: string,
 *   style?: import("react").CSSProperties,
 * }} props
 */
export function OrbitingText({
  words = ["ORBITING", "TEXT"],
  separator = "⁕",
  diameter = 320,
  color = "#f3f1ec",
  fontFamily = '"DM Sans", "Avenir Next", "Segoe UI", sans-serif',
  fontSize = 24,
  fontWeight = 700,
  letterSpacing = "0.02em",
  duration = 20,
  delay = 0,
  onHover = "speed",
  hoverScale = 0.8,
  hoverSpeed = 5,
  className = "",
  style,
}) {
  const rootRef = useRef(null);
  const wordsKey = Array.isArray(words) ? words.join("\0") : "";

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const instance = createOrbitingText(root, {
      words: Array.isArray(words) ? words : ["ORBITING", "TEXT"],
      separator,
      diameter,
      color,
      fontFamily,
      fontSize,
      fontWeight,
      letterSpacing,
      duration,
      delay,
      onHover,
      hoverScale,
      hoverSpeed,
    });

    return () => instance.destroy();
    // wordsKey stands in for the words array identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    wordsKey,
    separator,
    diameter,
    color,
    fontFamily,
    fontSize,
    fontWeight,
    letterSpacing,
    duration,
    delay,
    onHover,
    hoverScale,
    hoverSpeed,
  ]);

  return (
    <div
      ref={rootRef}
      className={`ab-orbiting-text ${className}`.trim()}
      style={style}
      data-animatebox="orbiting-text"
      data-ab-brand="AnimateBox.dev"
    />
  );
}

export default OrbitingText;
