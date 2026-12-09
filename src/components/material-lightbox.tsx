import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { parseYouTubeId, youtubeEmbedUrl, youtubeThumbnail } from "@/lib/youtube";
import type { MaterialMediaItem, Swatch } from "@/lib/materials-data";
import { cn } from "@/lib/utils";

type Slide = MaterialMediaItem | { type: "swatch" };

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='120' height='120' filter='url(%23n)'/></svg>\")";

/** Carrossel em tela cheia com as fotos e vídeos de um item da página de materiais. */
export function MaterialLightbox({
  item,
  subtitle,
  media,
  onClose,
}: {
  item: (Swatch & { text?: string }) | null;
  subtitle?: string;
  media: MaterialMediaItem[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Sem mídia cadastrada: mostra a própria amostra (foto ou cor) em tamanho grande.
  const slides: Slide[] = media.length > 0 ? media : [{ type: "swatch" }];
  const open = item !== null;

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [item]);

  useEffect(() => {
    setPlaying(false);
  }, [index]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (slides.length > 1 && e.key === "ArrowRight") setIndex((i) => (i + 1) % slides.length);
      if (slides.length > 1 && e.key === "ArrowLeft")
        setIndex((i) => (i - 1 + slides.length) % slides.length);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, slides.length, onClose]);

  if (!item) return null;
  const slide = slides[Math.min(index, slides.length - 1)];
  const step = (d: number) => setIndex((i) => (i + d + slides.length) % slides.length);

  const thumb = (s: Slide) => {
    if (s.type === "video") {
      const id = parseYouTubeId(s.url);
      return id ? youtubeThumbnail(id) : null;
    }
    if (s.type === "image") return s.url;
    return item.image ?? null;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
      >
        <X className="h-6 w-6" />
      </button>

      <div
        className="flex w-full max-w-4xl flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 text-center text-white">
          {subtitle && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/60">
              {subtitle}
            </p>
          )}
          <h3 className="font-display text-2xl">{item.name}</h3>
        </div>

        <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl bg-black">
          {slide.type === "image" && (
            <img
              src={slide.url}
              alt={slide.caption || item.name}
              className="h-full w-full object-contain"
            />
          )}
          {slide.type === "swatch" &&
            (item.image ? (
              <img src={item.image} alt={item.name} className="h-full w-full object-contain" />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  backgroundColor: item.color,
                  backgroundImage: item.textured ? NOISE : undefined,
                }}
              />
            ))}
          {slide.type === "video" &&
            (() => {
              const id = parseYouTubeId(slide.url);
              if (!id) return null;
              return playing ? (
                <iframe
                  src={youtubeEmbedUrl(id)}
                  title={slide.caption || item.name}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  aria-label="Assistir vídeo"
                  className="group absolute inset-0"
                >
                  <img src={youtubeThumbnail(id)} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/35">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg">
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    </span>
                  </span>
                </button>
              );
            })()}

          {slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Anterior"
                onClick={() => step(-1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="Próximo"
                onClick={() => step(1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
        </div>

        {(("caption" in slide && slide.caption) || item.text || slides.length > 1) && (
          <p className="mt-3 max-w-2xl text-center text-sm text-white/80">
            {"caption" in slide && slide.caption ? slide.caption : item.text}
            {slides.length > 1 && (
              <span className="ml-2 text-white/50">
                {index + 1} / {slides.length}
              </span>
            )}
          </p>
        )}

        {slides.length > 1 && (
          <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1">
            {slides.map((s, i) => {
              const src = thumb(s);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Ir para ${i + 1}`}
                  className={cn(
                    "relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-white/10",
                    i === index ? "border-secondary" : "border-transparent opacity-60",
                  )}
                >
                  {src && <img src={src} alt="" className="h-full w-full object-cover" />}
                  {s.type === "video" && (
                    <Play className="absolute inset-0 m-auto h-5 w-5 fill-white text-white" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
