"use client";

import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import { THREADS, type Thread } from "./_data";

// One shell owns the inbox. Leaving this template resets the demo.
type ThreadState = [Thread[], Dispatch<SetStateAction<Thread[]>>];
export const ThreadContext = createContext<ThreadState>([THREADS, () => undefined]);
export const useThreads = () => useContext(ThreadContext);
