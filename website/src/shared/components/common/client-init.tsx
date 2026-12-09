'use client';

import { useEffect } from 'react';

export function ClientInit() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Helper to determine if an element or anything under the pointer is an image or has a background image
    const checkIsImage = (el: Element | null): boolean => {
      if (!el || !(el instanceof HTMLElement || el instanceof SVGElement)) return false;
      const tag = el.tagName ? el.tagName.toUpperCase() : '';
      if (['IMG', 'PICTURE', 'SVG', 'CANVAS', 'VIDEO'].includes(tag)) return true;
      if (el.getAttribute('role') === 'img') return true;
      if (el.closest && el.closest('img, picture, svg, canvas, video, [role="img"]')) return true;

      if (el.style && el.style.backgroundImage && el.style.backgroundImage !== 'none') return true;
      try {
        const bg = window.getComputedStyle(el).backgroundImage;
        if (bg && bg !== 'none' && bg.includes('url(')) return true;
      } catch {
        // ignore
      }
      return false;
    };

    const isImageTarget = (target: EventTarget | null, clientX?: number, clientY?: number): boolean => {
      if (!target) return false;

      if (target instanceof Element) {
        if (checkIsImage(target)) return true;

        let curr: Element | null = target.parentElement;
        let depth = 0;
        while (curr && curr !== document.body && curr !== document.documentElement && depth < 8) {
          if (checkIsImage(curr)) return true;
          curr = curr.parentElement;
          depth++;
        }
      }

      if (typeof clientX === 'number' && typeof clientY === 'number' && typeof document.elementsFromPoint === 'function') {
        try {
          const stack = document.elementsFromPoint(clientX, clientY);
          for (let i = 0; i < stack.length; i++) {
            if (checkIsImage(stack[i])) return true;
          }
        } catch {
          // ignore
        }
      }

      return false;
    };

    // Block right-click / context menu on any image or background image
    const handleContextMenu = (e: MouseEvent) => {
      if (isImageTarget(e.target, e.clientX, e.clientY)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };

    // Block drag and drop on any image or background image
    const handleDragStart = (e: DragEvent) => {
      if (isImageTarget(e.target, e.clientX, e.clientY)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };

    window.addEventListener('contextmenu', handleContextMenu, { capture: true, passive: false });
    window.addEventListener('dragstart', handleDragStart, { capture: true, passive: false });

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu, true);
      window.removeEventListener('dragstart', handleDragStart, true);
    };
  }, []);

  return null;
}
