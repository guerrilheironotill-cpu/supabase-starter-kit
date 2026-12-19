import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { responsiveImage } from "@/lib/img";
import { formatBRL, productPriceRange, type ListingCardProduct, type Product } from "@/lib/products";

const CARD_SIZES = "(min-width: 1280px) 300px, (min-width: 640px) 33vw, 50vw";

type Props = {
  product: Product | ListingCardProduct;
  index?: number;
  variant?: "default" | "home";
  /** "h2" on listing pages whose only heading above the cards is the H1. */
  headingLevel?: "h2" | "h3";
};

export function ProductCard({
  product,
  index = 0,
  variant = "default",
  headingLevel = "h3",
}: Props) {
  const Heading = headingLevel;
  const cardSizeId = "cardSizeId" in product ? product.cardSizeId : undefined;
  const images = (product.images ?? []).filter(Boolean);
  const [imageIndex, setImageIndex] = useState(0);
  const [previousImage, setPreviousImage] = useState<string | null>(null);
  const [imageTransition, setImageTransition] = useState<"fade" | "slide-left" | "slide-right">(
    "fade",
  );
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const img = images[imageIndex];
  const hasGalleryNavigation = images.length > 2;
  const homeStyle = variant === "home";
  const priceRange = productPriceRange(product);

  useEffect(
    () => () => {
      if (transitionTimer.current) clearTimeout(transitionTimer.current);
    },
    [],
  );

  const changeImage = (nextIndex: number, transition: "fade" | "slide-left" | "slide-right") => {
    if (nextIndex === imageIndex || !img) return;
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    setPreviousImage(img);
    setImageTransition(transition);
    setImageIndex(nextIndex);
    transitionTimer.current = setTimeout(
      () => setPreviousImage(null),
      transition === "fade" ? 900 : 520,
    );
  };

  const showGalleryPreview = () => {
    if (images.length > 1 && imageIndex === 0) changeImage(1, "fade");
  };

  const resetGalleryPreview = () => {
    if (imageIndex !== 0) changeImage(0, "fade");
  };

  const navigateImage = (event: MouseEvent, direction: -1 | 1) => {
    event.preventDefault();
    event.stopPropagation();
    const nextIndex = (imageIndex + direction + images.length) % images.length;
    changeImage(nextIndex, direction === 1 ? "slide-left" : "slide-right");
  };

  return (
    <article
      className={
        homeStyle
          ? "group block"
          : "group block animate-fade-in opacity-0 [animation-fill-mode:forwards]"
      }
      style={homeStyle ? undefined : { animationDelay: `${Math.min(index, 20) * 70}ms` }}
    >
      <div
        onMouseEnter={showGalleryPreview}
        onMouseLeave={resetGalleryPreview}
        className={
          homeStyle
            ? "relative aspect-square overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-primary/10 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg"
            : "relative aspect-square overflow-hidden bg-white ring-1 ring-primary/10 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-sm"
        }
      >
        {img ? (
          <>
            {previousImage && (
              <img
                {...responsiveImage(previousImage, {
                  width: 640,
                  maxWidth: 800,
                  sizes: CARD_SIZES,
                })}
                alt=""
                width={800}
                height={800}
                aria-hidden="true"
                className={`absolute inset-0 h-full w-full object-cover product-card-image-out product-card-image-out--${imageTransition}`}
              />
            )}
            <img
              key={`${imageIndex}-${imageTransition}`}
              {...responsiveImage(img, { width: 640, maxWidth: 800, sizes: CARD_SIZES })}
              alt={`${product.name} de concreto`}
              width={800}
              height={800}
              loading="lazy"
              className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 product-card-image-in product-card-image-in--${imageTransition}`}
            />
          </>
        ) : (
          <div className="h-full w-full bg-primary/5" />
        )}

        <Link
          to="/produto/$slug"
          params={{ slug: product.slug }}
          search={{ tamanho: cardSizeId }}
          aria-label={`Ver produto ${product.name}`}
          className="absolute inset-0 z-10"
        />

        {hasGalleryNavigation && (
          <>
            <button
              type="button"
              aria-label={`Imagem anterior de ${product.name}`}
              onClick={(event) => navigateImage(event, -1)}
              className="absolute left-2 top-1/2 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary opacity-100 shadow-md transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={`Próxima imagem de ${product.name}`}
              onClick={(event) => navigateImage(event, 1)}
              className="absolute right-2 top-1/2 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary opacity-100 shadow-md transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {homeStyle ? (
          <div className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-[#2a2f2c]/80 via-[#2a2f2c]/25 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:p-6">
            <span className="pointer-events-auto translate-y-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-primary shadow-lg transition-transform duration-300 group-hover:translate-y-0 sm:text-sm">
              Ver produto
            </span>
          </div>
        ) : (
          <span
            aria-label="Ver produto"
            className="pointer-events-none absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground opacity-0 shadow-sm transition-all duration-300 group-hover:opacity-100 group-hover:bg-primary group-hover:text-primary-foreground"
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        )}
      </div>
      <Link
        to="/produto/$slug"
        params={{ slug: product.slug }}
        search={{ tamanho: cardSizeId }}
        className="block"
      >
        <Heading className="mt-4 font-display text-lg font-semibold text-primary sm:text-xl">
          {product.name}
        </Heading>
        {priceRange && (
          <p className="mt-1 text-sm font-semibold text-primary">
            {product.is_set && "Kit · "}
            {priceRange.min === priceRange.max
              ? formatBRL(priceRange.min)
              : `A partir de ${formatBRL(priceRange.min)}`}
          </p>
        )}
      </Link>
    </article>
  );
}
