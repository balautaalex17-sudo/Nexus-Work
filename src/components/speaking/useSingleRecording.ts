"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createRecorder } from "@/lib/speaking/recorderMime";

// Minimal single-clip recorder for the drills (word-stress, shadowing). Records
// one short utterance via MediaRecorder, returns it as base64 + mime. Releases
// the mic stream after each clip AND on unmount (so navigating away mid-record
// never leaves the mic light on). getUserMedia runs inside the start() gesture
// (Permissions-Policy already allows microphone=self).

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.slice(result.indexOf(",") + 1)); // strip the data: prefix
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function useSingleRecording(onResult: (base64: string, mimeType: string) => void | Promise<void>) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const stop = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }, []);

  // Hard teardown on unmount: stop a live recorder and release the mic so the
  // stream never outlives the component (e.g. navigate away mid-recording).
  useEffect(() => {
    return () => {
      const rec = recorderRef.current;
      if (rec) rec.onstop = null; // don't fire onResult during teardown
      if (rec && rec.state !== "inactive") {
        try {
          rec.stop();
        } catch {
          /* already stopped */
        }
      }
      releaseStream();
    };
  }, [releaseStream]);

  const start = useCallback(async () => {
    // Re-entry guard: ignore a second start() before the first clip resolves
    // (the UI hides Record while `recording`, but getUserMedia is async).
    if (recorderRef.current && recorderRef.current.state !== "inactive") return;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // If a prior stream somehow survived, release it before tracking the new one.
      releaseStream();
      streamRef.current = stream;
      const recorder = createRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        recorderRef.current = null;
        releaseStream();
        setRecording(false);
        if (blob.size > 0) {
          try {
            const base64 = await blobToBase64(blob);
            await onResult(base64, mimeType.split(";")[0]);
          } catch {
            setError("Could not read the recording.");
          }
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access is required. Allow the mic and try again.");
      releaseStream();
      recorderRef.current = null;
      setRecording(false);
    }
  }, [onResult, releaseStream]);

  return { recording, error, start, stop };
}
