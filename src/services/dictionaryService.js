const DICT_BASE = "https://api.dictionaryapi.dev/api/v2/entries/en";

export async function lookupDictionaryAudio(word) {
  const fallback = { ipa: "", audioUkUrl: "", audioFallbackUrl: "" };
  try {
    const clean = encodeURIComponent(String(word).trim().toLowerCase());
    const res = await fetch(`${DICT_BASE}/${clean}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return fallback;

    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) return fallback;

    const phonetics = Array.isArray(entry.phonetics) ? entry.phonetics : [];
    const ipa =
      entry.phonetic || phonetics.find((p) => p?.text)?.text || "";

    const audioUrls = phonetics
      .map((p) => (typeof p?.audio === "string" ? p.audio.trim() : ""))
      .filter(Boolean);

    const ukUrl =
      audioUrls.find((u) => u.includes("-uk")) ||
      audioUrls.find((u) => u.toLowerCase().includes("uk")) ||
      "";
    const anyOther =
      audioUrls.find((u) => u.includes("-us")) ||
      audioUrls.find((u) => u !== ukUrl) ||
      "";

    return {
      ipa,
      audioUkUrl: ukUrl,
      audioFallbackUrl: anyOther,
    };
  } catch {
    return fallback;
  }
}