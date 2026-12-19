import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// TODO: trocar por fotos de peças sob encomenda da Arteno (por categoria, se quiser).
const IMAGES = [
  "/personalizados/banco-1.webp",
  "/personalizados/banco-2.webp",
  "/personalizados/banco-3.webp",
];

/** Fecha as páginas de categoria: texto sobre peças sob encomenda + carrossel de uma foto por vez. */
export function CustomPiecesSection({ category }: { category: string }) {
  const [index, setIndex] = useState(0);
  const noun = category.toLowerCase();

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % IMAGES.length), 6000);
    return () => window.clearInterval(timer);
  }, [index]);

  const step = (d: number) => setIndex((i) => (i + d + IMAGES.length) % IMAGES.length);

  return (
    <section className="bg-secondary/10 py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.35em] text-primary/60">
            Sob encomenda
          </span>
          <h2 className="mt-3 font-display text-3xl leading-tight text-primary sm:text-4xl lg:text-5xl">
            Peças personalizadas para o seu projeto
          </h2>
          <p className="mt-6 text-base leading-8 text-primary/80 sm:text-lg">
            Além dos {noun} que estão no catálogo, desenvolvemos peças personalizadas sob encomenda:
            medidas, formatos, cores e acabamentos pensados para o seu espaço.
          </p>
          <a
            href="/projetos-personalizados"
            className="mt-8 inline-block rounded-full bg-primary px-8 py-3 text-sm font-semibold uppercase tracking-wider text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            Quero uma peça sob medida
          </a>
        </div>

        <div className="relative">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-neutral-200 sm:aspect-[5/4]">
            {IMAGES.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={`Peça personalizada ${i + 1}`}
                loading="lazy"
                className={cn(
                  "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
                  i === index ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
            <button
              type="button"
              aria-label="Foto anterior"
              onClick={() => step(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-primary shadow hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Próxima foto"
              onClick={() => step(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-primary shadow hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-4 flex justify-center gap-2">
            {IMAGES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ir para a foto ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-2 rounded-full transition-all",
                  i === index ? "w-6 bg-primary" : "w-2 bg-primary/30",
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
