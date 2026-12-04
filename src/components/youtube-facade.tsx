import { useState } from "react";
import { Play } from "lucide-react";
import { parseYouTubeId, youtubeEmbedUrl, youtubeThumbnail } from "@/lib/youtube";

/** Shows the video poster and only loads the YouTube player after the click (keeps the page fast). */
export function YouTubeFacade({ url, title }: { url: string; title: string }) {
  const id = parseYouTubeId(url);
  const [playing, setPlaying] = useState(false);
  if (!id) return null;
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-primary/10">
      {playing ? (
        <iframe
          src={youtubeEmbedUrl(id)}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Assistir: ${title}`}
          className="group absolute inset-0 h-full w-full"
        >
          <img
            src={youtubeThumbnail(id)}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/30">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg">
              <Play className="ml-1 h-7 w-7 fill-current" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
