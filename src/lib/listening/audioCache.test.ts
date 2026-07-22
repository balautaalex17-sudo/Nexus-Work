import crypto from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/speech/tts", () => ({ synthesizeSpeech: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

import { findCachedAudioUrl } from "./audioCache";

const SUPABASE_URL = "https://example.supabase.co";

describe("listening audio cache compatibility", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL);
    vi.restoreAllMocks();
  });

  it("reuses a legacy Azure clip after the versioned cache misses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const text = "  Well, THAT was different.  ";
    const voiceId = "en-GB-RyanNeural";
    const legacyText = text.toLowerCase().trim().replace(/\s+/g, " ");
    const legacyHash = crypto
      .createHash("sha256")
      .update(`azure-neural|${voiceId}|${legacyText}`)
      .digest("hex");

    const result = await findCachedAudioUrl({
      text,
      voiceId,
      locale: "en-GB",
      contentType: "listening",
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe(
      `${SUPABASE_URL}/storage/v1/object/public/listening-audio/${legacyHash}.mp3`,
    );
    expect(result).toBe(fetchMock.mock.calls[1][0]);
  });

  it("does not probe the Azure key scheme for a current voice", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      findCachedAudioUrl({
        text: "Bonjour.",
        voiceId: "fr-FR-Marc:MAI-Voice-2",
        locale: "fr-FR",
        contentType: "listening",
      }),
    ).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
