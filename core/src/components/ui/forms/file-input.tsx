"use client";

import { useInheritedDisabled } from "../../../internal/disabled-scope";

import { forwardRef, type InputHTMLAttributes } from "react";

export type FileInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue">;

export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(function FileInput(props, ref) {
  const disabled = useInheritedDisabled(props.disabled);
  return <input {...props} disabled={disabled} ref={ref} type="file" />;
});
