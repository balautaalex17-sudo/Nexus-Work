"use client";

import { useCallback, useRef, useState } from "react";

// Minimal single-clip recorder for the drills (word-stress, shadowing). Records
// one short utterance via MediaRecorder, returns it as base64 + mime. Releases
// the mic stream after each clip so the mic light goes off. getUserMedia runs
// inside the start() gesture (Permissions-Policy already allows microphone=self).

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

export function useSingleRecording(onResult: (base64: string, mimeType: string) => void) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stop = useCallback(() => {
    recorderRef.current?.stop();
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);
        if (blob.size > 0) {
          try {
            const base64 = await blobToBase64(blob);
            onResult(base64, mimeType.split(";")[0]);
          } catch {
            setError("Could not read the recording.");
          }
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access is required. Allow the mic and try again.");
      setRecording(false);
    }
  }, [onResult]);

  return { recording, error, start, stop };
}
