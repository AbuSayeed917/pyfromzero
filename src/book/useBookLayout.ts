"use client";

import { useEffect, useState } from "react";
import { computeBookLayout, REGULAR_PAGE, type BookLayout } from "./bookGeometry";

const INITIAL_LAYOUT: BookLayout = { mode: "single", scale: 1, bookWidth: REGULAR_PAGE.width, pageSize: REGULAR_PAGE };

export function useBookLayout(): BookLayout {
  const [layout, setLayout] = useState<BookLayout>(INITIAL_LAYOUT);
  useEffect(() => {
    const update = () => setLayout(computeBookLayout(window.innerWidth, window.innerHeight));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return layout;
}
