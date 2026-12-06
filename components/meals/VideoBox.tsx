"use client";
// P3: real recipe and video under a dish's steps. Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-01, R-03 to R-06)
// and docs/intent/2026-12-06-p3-recipe-sources.md (S-01 to S-08).
// Shown only once the steps are opened (a tap), so nothing loads with the page. Then GET /api/video, cached in this
// browser (lib/video.ts). It shows what our server really found, never a search page:
//   📖 a similar recipe on a real website (labelled as similar: the AI wrote the dish, so it has no source)
//   🎥 a YouTube video that plays here, or a direct link to one video on another free site
// Nothing found: one short line says so.
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/useLang";
import type { Lang } from "@/lib/types";
import { cacheKey, cleanVideo, embedUrl, found, loadVideoCache, remember, saveVideoCache, type VideoAnswer } from "@/lib/video";
import s from "./meals.module.css";

type State = { status: "loading" } | { status: "done"; video: VideoAnswer };

export default function VideoBox({ dish, lang }: { dish: string; lang: Lang }) {
  const t = useT();
  const [state, setState] = useState<State>({ status: "loading" });
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let live = true;
    const key = cacheKey(dish, lang);
    const cached = loadVideoCache()[key];
    if (cached && found(cached)) {
      setState({ status: "done", video: cached });
      return;
    }
    setState({ status: "loading" });
    (async () => {
      let video: VideoAnswer = { videoId: null };
      try {
        const res = await fetch(`/api/video?${new URLSearchParams({ q: dish, lang })}`);
        if (res.ok) video = cleanVideo(await res.json());
      } catch {
        // offline or server down: show "nothing found"
      }
      if (found(video)) saveVideoCache(remember(loadVideoCache(), key, video));
      if (live) setState({ status: "done", video });
    })();
    return () => {
      live = false;
    };
  }, [dish, lang]);

  if (state.status === "loading") return <p className={`${s.meta} ${s.videoBox}`}>{t("meals.videoLoading")}</p>;

  const v = state.video;
  if (!found(v)) return <p className={`${s.meta} ${s.videoBox}`}>{t("meals.noneFound")}</p>;
  const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <div className={s.videoBox}>
      {v.source && (
        <p className={s.sourceLine}>
          {t("meals.sourceLabel")}{" "}
          <a className={s.linkBtn} href={v.source.url} {...ext}>
            {v.source.title} ({v.source.site}) ↗
          </a>
          <br />
          <span className={s.meta}>{t("meals.sourceNote")}</span>
        </p>
      )}

      {v.videoId ? (
        <>
          <button className={s.ghost} onClick={() => setPlaying((p) => !p)} aria-expanded={playing}>
            {playing ? t("meals.videoHide") : t("meals.videoBtn")}
          </button>
          {playing && (
            <div className={s.videoPanel}>
              <div className={s.videoFrame}>
                <iframe
                  src={embedUrl(v.videoId)}
                  title={t("meals.videoFrame", { dish })}
                  loading="lazy"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
              {v.title && (
                <p className={s.videoTitle}>
                  {v.title}
                  {v.channel && <span className={s.meta}> · {v.channel}</span>}
                </p>
              )}
              <p className={s.nutriNote}>⚠️ {t("meals.videoNote")}</p>
              {/* the direct page of this same video, in case the site does not allow it to play here */}
              <a className={s.linkBtn} href={`https://www.youtube.com/watch?v=${v.videoId}`} {...ext}>
                {t("meals.videoOpen", { site: "youtube.com" })}
              </a>
            </div>
          )}
        </>
      ) : v.link ? (
        <>
          <a className={`${s.ghost} ${s.videoLink}`} href={v.link.url} {...ext}>
            {t("meals.videoOn", { site: v.link.site })}
          </a>
          {v.link.title && <p className={s.videoTitle}>{v.link.title}</p>}
          <p className={s.nutriNote}>⚠️ {t("meals.videoNote")}</p>
        </>
      ) : (
        <p className={s.meta}>{t("meals.noVideo")}</p>
      )}
    </div>
  );
}
