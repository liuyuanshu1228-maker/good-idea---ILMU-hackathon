"use client";
// P3 (Yunxi Kang): "🎥 Watch how to cook it" on a dish card. Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-01 to R-06).
// No YouTube key on the server (`hasKey` false): the button is a plain link to a YouTube search, no server call.
// With a key: nothing loads until the tap; then GET /api/video, cached in this browser (lib/video.ts), and a
// youtube-nocookie player. Any miss falls back to the search link.
import { useState } from "react";
import { useT } from "@/lib/i18n/useLang";
import type { Lang } from "@/lib/types";
import { cacheKey, cleanVideo, embedUrl, loadVideoCache, remember, saveVideoCache, youtubeSearchUrl, type VideoAnswer } from "@/lib/video";
import s from "./meals.module.css";

type State = { status: "closed" } | { status: "loading" } | { status: "done"; video: VideoAnswer };

export default function VideoBox({ dish, lang, hasKey }: { dish: string; lang: Lang; hasKey: boolean }) {
  const t = useT();
  const [state, setState] = useState<State>({ status: "closed" });
  const search = youtubeSearchUrl(dish, lang);

  if (!hasKey) {
    return (
      <a className={`${s.ghost} ${s.videoLink}`} href={search} target="_blank" rel="noopener noreferrer">
        {t("meals.videoBtn")} ↗
      </a>
    );
  }

  async function open() {
    if (state.status !== "closed") {
      setState({ status: "closed" });
      return;
    }
    const key = cacheKey(dish, lang);
    const cached = loadVideoCache()[key];
    if (cached?.videoId) {
      setState({ status: "done", video: cached });
      return;
    }
    setState({ status: "loading" });
    let video: VideoAnswer = { videoId: null };
    try {
      const res = await fetch(`/api/video?${new URLSearchParams({ q: dish, lang })}`);
      if (res.ok) video = cleanVideo(await res.json());
    } catch {
      // offline or server down: show the search link
    }
    if (video.videoId) saveVideoCache(remember(loadVideoCache(), key, video));
    setState({ status: "done", video });
  }

  return (
    <div className={s.videoBox}>
      <button className={s.ghost} onClick={open} aria-expanded={state.status !== "closed"} disabled={state.status === "loading"}>
        {state.status === "loading" ? t("meals.videoLoading") : state.status === "done" ? t("meals.videoHide") : t("meals.videoBtn")}
      </button>
      {state.status === "done" && (
        <div className={s.videoPanel}>
          {state.video.videoId && (
            <>
              <div className={s.videoFrame}>
                <iframe
                  src={embedUrl(state.video.videoId)}
                  title={t("meals.videoFrame", { dish })}
                  loading="lazy"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
              {state.video.title && (
                <p className={s.videoTitle}>
                  {state.video.title}
                  {state.video.channel && <span className={s.meta}> · {state.video.channel}</span>}
                </p>
              )}
              <p className={s.nutriNote}>⚠️ {t("meals.videoNote")}</p>
            </>
          )}
          <a className={s.linkBtn} href={search} target="_blank" rel="noopener noreferrer">
            {state.video.videoId ? t("meals.videoMore") : `${t("meals.videoBtn")} ↗`}
          </a>
        </div>
      )}
    </div>
  );
}
