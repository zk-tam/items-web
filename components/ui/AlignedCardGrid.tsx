"use client";

import { Children, isValidElement, useLayoutEffect, useRef, type ReactNode } from "react";

// Match collapsed summaries across each row, while keeping expanded details
// in independent columns so expansion only moves the cards below it.
export function AlignedCardGrid({ children, label, compact = false }: {
  children: ReactNode;
  label: string;
  compact?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const cards = Children.toArray(children);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const entries = Array.from(root.querySelectorAll<HTMLElement>("[data-card-index]"))
      .map((card) => ({
        index: Number(card.dataset.cardIndex),
        summary: card.querySelector<HTMLElement>("[data-grid-summary]"),
      }));

    const align = () => {
      const heights = new Map<number, number>();
      for (const { index, summary } of entries) {
        const content = summary?.firstElementChild;
        if (!content) continue;
        const row = Math.floor(index / 4);
        heights.set(row, Math.max(heights.get(row) ?? 0, content.getBoundingClientRect().height));
      }
      for (const { index, summary } of entries) {
        if (summary) summary.style.minHeight = desktop.matches
          ? `${heights.get(Math.floor(index / 4)) ?? 0}px`
          : "";
      }
    };

    const observer = new ResizeObserver(align);
    for (const { summary } of entries) {
      if (summary?.firstElementChild) observer.observe(summary.firstElementChild);
    }
    desktop.addEventListener("change", align);
    align();
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", align);
    };
  }, [children]);

  return (
    <main ref={ref} aria-label={label} className="grid gap-12 lg:grid-cols-4 lg:items-start lg:gap-x-7 lg:gap-y-0">
      {Array.from({ length: 4 }, (_, column) => (
        <div key={column} className={`contents lg:flex lg:min-w-0 lg:flex-col ${compact ? "lg:gap-7" : "lg:gap-12"}`}>
          {cards.map((card, index) => index % 4 === column ? (
            <div key={isValidElement(card) ? card.key : index} data-card-index={index} style={{ order: index }} className="min-w-0 break-words">
              {card}
            </div>
          ) : null)}
        </div>
      ))}
    </main>
  );
}
