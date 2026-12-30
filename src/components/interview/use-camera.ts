"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const PROBLEMS: Record<string, string> = {
  NotAllowedError: "The camera is blocked. Click the icon beside the address bar, allow the camera, then try again.",
  NotFoundError: "No camera was found. You can go on without it.",
};

/**
 * The learner's own camera, only for the small window in a call. The picture
 * stays in this browser: it is never recorded, sent or judged.
 */
export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const open = useRef<MediaStream | null>(null);
  const wanted = useRef(false);

  const turnOff = useCallback(() => {
    wanted.current = false;
    open.current?.getTracks().forEach((track) => track.stop());
    open.current = null;
    setStream(null);
  }, []);

  const turnOn = useCallback(async () => {
    wanted.current = true;
    setProblem(null);
    setStarting(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera here");
      const opened = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (!wanted.current) {
        // The call ended while the browser was asking.
        opened.getTracks().forEach((track) => track.stop());
        return;
      }
      open.current = opened;
      // Another app may take the camera away.
      opened.getVideoTracks()[0].onended = turnOff;
      setStream(opened);
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (wanted.current) setProblem(PROBLEMS[name] ?? "The camera could not start. You can go on without it.");
    } finally {
      setStarting(false);
    }
  }, [turnOff]);

  // The camera light must not stay on after the call.
  useEffect(() => turnOff, [turnOff]);

  return { stream, starting, problem, turnOn, turnOff };
}
