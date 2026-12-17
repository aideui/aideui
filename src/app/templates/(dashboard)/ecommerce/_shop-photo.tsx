"use client";

import { useEffect, useRef, useState } from "react";
import { Button, MediaUpload } from "@aideui/core";

// Draft previews belong to the form. Saving transfers the URL to the record provider.
export function useShopPhoto() {
  const pending = useRef("");
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => {
    if (pending.current) URL.revokeObjectURL(pending.current);
  }, []);

  function replace(file?: File) {
    if (file && !file.type.startsWith("image/")) {
      setError("Select an image file.");
      return;
    }
    if (pending.current) URL.revokeObjectURL(pending.current);
    pending.current = file ? URL.createObjectURL(file) : "";
    setPreview(pending.current);
    setError("");
  }

  function save(fallback: string) {
    const src = pending.current || fallback;
    pending.current = "";
    return src;
  }

  const picker = (
    <div className="space-y-2">
      <MediaUpload
        message="Drop an image here or select one from your device."
        buttonLabel={preview ? "Replace image" : "Add image"}
        onUpload={(files) => replace(files[0])}
        items={preview ? [{ id: "preview", src: preview }] : []}
      />
      {preview && <Button type="button" size="sm" variant="tertiary" onClick={() => replace()}>Remove image</Button>}
      {error && <p className="text-sm text-fg-red" role="alert">{error}</p>}
      <p className="text-xs text-fg-grey-700">Local preview only. No files are uploaded.</p>
    </div>
  );
  return { picker, save };
}
