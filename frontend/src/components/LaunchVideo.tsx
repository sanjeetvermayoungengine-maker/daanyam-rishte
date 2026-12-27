import { useState } from "react";
import { track } from "../analytics/analytics";

const VIDEOS = {
  en: { button: "English", label: "Rishte in one minute, with English captions" },
  hi: { button: "हिंदी", label: "Rishte in one minute, with Hindi captions" },
};
type Language = keyof typeof VIDEOS;

/** The one-minute launch video. Nothing but the still picture loads until someone presses play. */
export function LaunchVideo() {
  const [language, setLanguage] = useState<Language>("en");
  const file = `/video/rishte-launch-${language}`;

  return (
    <div className="launch-video">
      <div className="launch-video__languages" role="group" aria-label="Caption language">
        {(Object.keys(VIDEOS) as Language[]).map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={language === code}
            onClick={() => setLanguage(code)}
          >
            {VIDEOS[code].button}
          </button>
        ))}
      </div>
      <video
        key={language}
        src={`${file}.mp4`}
        poster={`${file}.webp`}
        width={540}
        height={960}
        controls
        playsInline
        preload="none"
        aria-label={VIDEOS[language].label}
        onPlay={(event) => {
          // Only the start counts, not carrying on after a pause.
          if (event.currentTarget.currentTime < 1) {
            track("rishte_video_played", { placement: `home_${language}` });
          }
        }}
      />
    </div>
  );
}
