"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

type FadeInProps = HTMLMotionProps<"div"> & {
  /** Delay in seconds — use small values (≤ 0.3) for staggering siblings. */
  delay?: number;
  /** Vertical travel in px. */
  y?: number;
};

/**
 * The one reusable entrance animation for the site.
 * Fades + lifts content once when it enters the viewport; disabled for reduced-motion users.
 */
export function FadeIn({ delay = 0, y = 16, children, ...props }: FadeInProps) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <motion.div {...props}>{children}</motion.div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
