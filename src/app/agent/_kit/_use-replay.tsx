"use client";

import { useEffect, useState } from "react";

export function useReplay(limit: number, delay: number, initial = 0, onReplay?: () => void, elapsed = false) {
  const [frame, seek] = useState(initial);
  const [paused, pause] = useState<boolean>();
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const held = paused ?? reduceMotion;
  const finished = frame >= limit;
  useEffect(() => {
    if (held || finished) return;
    const start = performance.now();
    let ticks = 0;
    const timer = setInterval(() => {
      const next = elapsed ? Math.round((performance.now() - start) / delay) : ticks + 1;
      const delta = next - ticks;
      ticks = next;
      if (delta > 0) seek(prev => Math.min(limit, prev + delta));
    }, delay);
    return () => clearInterval(timer);
  }, [limit, delay, held, finished, elapsed]);
  function replay() { onReplay?.(); seek(0); pause(false); }
  const controls = <div className="mt-2 flex flex-wrap justify-end gap-3 text-[13px] text-fg-grey-800">
    <button type="button" className="cursor-pointer" onClick={finished ? replay : () => pause(!held)}>{finished ? "重播" : held ? "继续" : "暂停"}</button>
    {!finished && <><button type="button" className="cursor-pointer" onClick={() => { pause(true); seek(frame + 1); }}>下一步</button>
      <button type="button" className="cursor-pointer" onClick={() => seek(limit)}>查看完整记录</button></>}
  </div>;
  return { frame, finished, replay, controls, pause, held };
}
