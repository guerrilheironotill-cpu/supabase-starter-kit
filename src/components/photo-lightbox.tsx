import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type LightboxPhoto = { url: string; caption?: string | null };

/** Full-screen photo viewer: click outside, X or Esc closes; arrows (or keys) change the photo. */
export function PhotoLightbox({
  photos,
  index,
  onChange,
  onClose,
}: {
  photos: LightboxPhoto[];
  index: number | null;
  onChange: (next: number) => void;
  onClose: () => void;
}) {
  const open = index !== null && photos[index] !== undefined;

  useEffect(() => {
    if (!open || index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (photos.length > 1 && event.key === "ArrowRight") onChange((index + 1) % photos.length);
      if (photos.length > 1 && event.key === "ArrowLeft")
        onChange((index - 1 + photos.length) % photos.length);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, index, photos.length, onChange, onClose]);

  if (!open || index === null) return null;
  const photo = photos[index];
  const step = (direction: number) => onChange((index + direction + photos.length) % photos.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Foto ampliada"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
      >
        <X className="h-6 w-6" />
      </button>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Foto anterior"
            onClick={(event) => {
              event.stopPropagation();
              step(-1);
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            aria-label="Próxima foto"
            onClick={(event) => {
              event.stopPropagation();
              step(1);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <ChevronRight className="h-7 w-7" />
          </button>
        </>
      )}
      <img
        src={photo.url}
        alt={photo.caption || "Foto ampliada"}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[85vh] max-w-full object-contain"
      />
      {(photo.caption || photos.length > 1) && (
        <p className="mt-3 text-center text-sm text-white/80">
          {photo.caption}
          {photos.length > 1 && (
            <span className="ml-2 text-white/60">
              {index + 1} / {photos.length}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
