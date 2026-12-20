"use client";

import { useEffect, useState } from "react";
import { Button } from "@aideui/core";
import { CopyLinear } from "@aideui/core/icons";

export function ButtonFeedback() {
  const [copy, setCopy] = useState<"idle" | "success" | "error">("idle");
  const [upload, setUpload] = useState<"idle" | "loading" | "success">("idle");
  useEffect(() => {
    if (upload === "idle") return;
    const timer = setTimeout(() => setUpload(upload === "loading" ? "success" : "idle"), 1800);
    return () => clearTimeout(timer);
  }, [upload]);
  useEffect(() => {
    if (copy === "idle") return;
    const timer = setTimeout(() => setCopy("idle"), 1800);
    return () => clearTimeout(timer);
  }, [copy]);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopy("success");
    } catch {
      setCopy("error");
    }
  }
  return <>
    <Button variant="tertiary" color="grey" iconLeft={<CopyLinear size={16} />} onClick={copyLink}
      result={copy} resultLabel={copy === "success" ? "已复制" : "复制失败"}>复制链接</Button>
    <Button loading={upload === "loading"} loadingLabel={<span className="forge-text-shimmer">上传中…</span>}
      result={upload === "success" ? "success" : "idle"} resultLabel="已上传" onClick={() => setUpload("loading")}>上传文件</Button>
  </>;
}
