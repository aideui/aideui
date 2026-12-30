"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton } from "@aideui/core";
import { VolumeLoudLinear } from "@aideui/core/icons";

const VIDEO = "/videos/aideui-intro.mp4";
const POSTER = "/videos/aideui-intro.jpg";

/** 首页介绍片。进入画面后静音循环，点喇叭从头带声音播放。 */
export function HomeVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const video = ref.current;
    // 系统开启「减少动态效果」时不自动播放，只显示封面。
    if (!video || sound || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.15 });
    observer.observe(video);
    return () => observer.disconnect();
  }, [sound]);

  const playWithSound = () => {
    const video = ref.current;
    if (!video) return;
    setSound(true);
    video.muted = false;
    video.currentTime = 0;
    video.focus({ preventScroll: true });
    video.play().catch(() => {});
  };

  return (
    <section className="home-video" aria-label="AideUI 介绍视频">
      <div className="home-video-frame">
        <video ref={ref} src={VIDEO} poster={POSTER} preload="none" playsInline muted={!sound} loop={!sound} controls={sound} tabIndex={sound ? 0 : -1} aria-label="AideUI 介绍视频，1 分 7 秒" />
        {sound ? null : (
          <IconButton color="black" size="md" className="home-video-sound" aria-label="从头播放，打开声音" title="打开声音" onClick={playWithSound}>
            <VolumeLoudLinear size={20} color="currentColor" aria-hidden="true" />
          </IconButton>
        )}
      </div>
    </section>
  );
}
