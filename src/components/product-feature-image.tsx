import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/**
 * Photos shown full width on the product page (before the available finishes), kept out of the
 * gallery. `src` is a light version for the page; `full` is only fetched when the visitor opens it.
 */
const FEATURE_IMAGES: Record<string, { src: string; full: string; width: number; height: number }> =
  {
    "mesa-mendoza": {
      src: "/images/produtos-destaque/mesa-mendoza.webp",
      full: "/images/produtos-destaque/mesa-mendoza-full.webp",
      width: 1920,
      height: 1293,
    },
  };

export function ProductFeatureImage({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const image = FEATURE_IMAGES[slug];
  if (!image) return null;

  return (
    <>
      <section className="w-full bg-[#ececec]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Ampliar foto de ${name}`}
          className="group relative block w-full cursor-zoom-in"
        >
          <img
            src={image.src}
            width={image.width}
            height={image.height}
            alt={name}
            loading="lazy"
            decoding="async"
            className="mx-auto block h-auto max-h-[80vh] w-full object-contain"
          />
          <span className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-background/90 text-foreground shadow-md transition-transform group-hover:scale-110 sm:bottom-6 sm:right-6">
            <Plus className="h-5 w-5" />
          </span>
        </button>
      </section>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setZoomed(false);
        }}
      >
        <DialogContent className="max-h-[95vh] w-[96vw] max-w-[96vw] overflow-auto border-0 bg-[#ececec] p-0 sm:max-w-[96vw]">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">
            Foto ampliada de {name}. Clique na imagem para aproximar os detalhes.
          </DialogDescription>
          {open && (
            <img
              src={image.full}
              alt={name}
              decoding="async"
              onClick={() => setZoomed((current) => !current)}
              className={
                zoomed
                  ? "block h-auto max-w-none cursor-zoom-out"
                  : "mx-auto block h-auto max-h-[92vh] w-full cursor-zoom-in object-contain"
              }
              style={zoomed ? { width: "200%" } : undefined}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
