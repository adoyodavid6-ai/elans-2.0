"use client";

import { useEffect, useRef } from "react";
import "./navy-home.css";
import { NAVY_HOME_MARKUP } from "./navy-home-markup";
import { mountNavyHome } from "./navy-home-script";

/**
 * The interactive homepage body (D-054). The markup is our own static copy; behaviour mounts
 * after hydration. Without JavaScript the hero, copy and links still render (the portal, explorer,
 * quiz and FAQ fill in once the script runs).
 */
export function NavyHome() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    return mountNavyHome(ref.current);
  }, []);
  return <div ref={ref} className="nvh" dangerouslySetInnerHTML={{ __html: NAVY_HOME_MARKUP }} />;
}
