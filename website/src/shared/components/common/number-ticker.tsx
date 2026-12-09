'use client';

import React, { useEffect, useRef, useState } from 'react';

interface NumberTickerProps {
  startAt?: number;
  value: string | number;
  duration?: number; // milliseconds
  className?: string;
  style?: React.CSSProperties;
}

const GUJARATI_DIGITS = [
  '\u0AE6', '\u0AE7', '\u0AE8', '\u0AE9', '\u0AEA',
  '\u0AEB', '\u0AEC', '\u0AED', '\u0AEE', '\u0AEF',
];

function toGujaratiNumber(numStr: string): string {
  return numStr.replace(/[0-9]/g, (d) => GUJARATI_DIGITS[parseInt(d, 10)]);
}

function fromGujaratiNumber(str: string): string {
  const guMap: { [key: string]: string; } = {
    '\u0AE6': '0',
    '\u0AE7': '1',
    '\u0AE8': '2',
    '\u0AE9': '3',
    '\u0AEA': '4',
    '\u0AEB': '5',
    '\u0AEC': '6',
    '\u0AED': '7',
    '\u0AEE': '8',
    '\u0AEF': '9',
  };
  return str.replace(/[\u0AE6-\u0AEF]/g, (d) => guMap[d] || d);
}

export function NumberTicker({
  value,
  startAt = 0,
  duration = 1600,
  className,
  style,
}: NumberTickerProps) {
  const rawString = String(value);
  const isGujarati = /[\u0AE6-\u0AEF]/.test(rawString);
  const normalizedString = fromGujaratiNumber(rawString);

  // Check if it's a compound format like "24/7"
  const isCompoundRatio = /^\s*(\d+)\s*\/\s*(\d+)\s*(.*)$/.exec(normalizedString);

  // Single number format like "150+", "10,000+", "100%", "20+ Years"
  const singleMatch = /([^\d]*)([\d,]+)(.*)/.exec(normalizedString);

  const [hasStarted, setHasStarted] = useState(false);
  const [currentProgress, setCurrentProgress] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let observer: IntersectionObserver | null = null;

    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setHasStarted(true);
            if (observer) observer.disconnect();
          }
        },
        { threshold: 0.15 }
      );
      observer.observe(element);
    } else {
      setHasStarted(true);
    }

    return () => {
      if (observer) observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!hasStarted) return;

    let startTime: number | null = null;
    let animationFrameId: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrentProgress(eased);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setCurrentProgress(1);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [hasStarted, duration]);

  // Render formatted ticker output
  let renderedText = rawString;

  if (isCompoundRatio) {
    const num1Target = parseInt(isCompoundRatio[1], 10);
    const num2Target = parseInt(isCompoundRatio[2], 10);
    const suffix = isCompoundRatio[3] || '';

    const current1 = Math.round(num1Target * currentProgress);
    const current2 = Math.round(num2Target * currentProgress);

    let display1 = String(current1);
    let display2 = String(current2);

    if (isGujarati) {
      display1 = toGujaratiNumber(display1);
      display2 = toGujaratiNumber(display2);
    }

    renderedText = `${display1}/${display2}${suffix}`;
  } else if (singleMatch) {
    const prefix = singleMatch[1] || '';
    const numStr = singleMatch[2].replace(/,/g, '');
    const suffix = singleMatch[3] || '';
    const hasCommas = singleMatch[2].includes(',');

    const targetNumber = parseInt(numStr, 10);

    if (!isNaN(targetNumber)) {
      const start = Math.min(startAt, targetNumber);
      const currentVal = Math.round(start + (targetNumber - start) * currentProgress);
      let formattedNumber = hasCommas
        ? currentVal.toLocaleString('en-IN')
        : String(currentVal);

      if (isGujarati) {
        formattedNumber = toGujaratiNumber(formattedNumber);
      }

      renderedText = `${prefix}${formattedNumber}${suffix}`;
    }
  }

  return (
    <span
      ref={ref}
      className={className}
      style={{
        display: 'inline-block',
        fontVariantNumeric: 'tabular-nums',
        ...style,
      }}
    >
      {renderedText}
    </span>
  );
}
