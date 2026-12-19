import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { PageHero } from "@/components/page-hero";
import { ProductCard } from "@/components/product-card";
import { CustomPiecesSection } from "@/components/custom-pieces-section";
import { AdminEditBar } from "@/components/admin-edit-bar";
import {
  ProductFilters,
  applyFilters,
  type FilterState,
  DEFAULT_FILTERS,
} from "@/components/product-filters";
import {
  fetchCategories,
  fetchCategoryCover,
  expandSizeCards,
  fetchProductsWithSizes,
  categorySlug,
  slugify,
} from "@/lib/products";
import { absoluteUrl } from "@/lib/site-config";

export const Route = createFileRoute("/categoria/$slug")({
  loader: async ({ params }) => {
    const categories = await fetchCategories();
    const category = categories.find((c) => categorySlug(c) === params.slug);
    if (!category) {
      // Old links use the plain name (/categoria/vasos): send them to the canonical address.
      const legacy = categories.find((c) => slugify(c) === params.slug);
      if (legacy) {
        throw redirect({
          to: "/categoria/$slug",
          params: { slug: categorySlug(legacy) },
          statusCode: 301,
        });
      }
      throw notFound();
    }
    const [coverImage, products] = await Promise.all([
      fetchCategoryCover(category),
      fetchProductsWithSizes({ category }),
    ]);
    return { category, coverImage, products };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.category} artesanais para projetos | Arteno`
          : "Categoria — Arteno",
      },
      {
        name: "description",
        content: loaderData
          ? `Conheça a seleção de ${loaderData.category.toLowerCase()} artesanais da Arteno, com design contemporâneo, opções de cores, acabamentos e tamanhos para seu projeto.`
          : "Categoria não encontrada.",
      },
      {
        property: "og:title",
        content: loaderData
          ? `${loaderData.category} artesanais para projetos | Arteno`
          : "Categoria — Arteno",
      },
      ...(loaderData
        ? [
            {
              property: "og:url",
              content: absoluteUrl(`/categoria/${categorySlug(loaderData.category)}`),
            },
          ]
        : []),
    ],
    links: loaderData
      ? [{ rel: "canonical", href: absoluteUrl(`/categoria/${categorySlug(loaderData.category)}`) }]
      : [],
  }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl text-primary">Categoria não encontrada</h1>
    </div>
  ),
  errorComponent: ({ reset }) => (
    <div className="mx-auto max-w-4xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl text-primary">Erro ao carregar produtos</h1>
      <button
        onClick={reset}
        className="mt-4 rounded-full bg-primary px-5 py-2 text-sm text-primary-foreground"
      >
        Tentar novamente
      </button>
    </div>
  ),
  component: CategoryPage,
});

const CUSTOM_PIECES_CATEGORIES = new Set(["bancos", "mesas", "vasos-de-concreto", "jardineiras"]);

function CategoryPage() {
  const { category, coverImage, products: initialProducts } = Route.useLoaderData();
  const categoryPath = categorySlug(category);
  const showFilters = categoryPath !== "mesas" && categoryPath !== "bancos";
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products", "by-category-full", category],
    queryFn: () => fetchProductsWithSizes({ category }),
    initialData: initialProducts,
    staleTime: 60_000,
  });

  const filtered = useMemo(
    () => expandSizeCards(showFilters ? applyFilters(products, filters) : products),
    [products, filters, showFilters],
  );

  const heroImage = coverImage ?? products[0]?.images?.[0];

  return (
    <>
      <AdminEditBar label="Editar categorias" to="/dashboard/categorias" />
      <PageHero
        title={category}
        eyebrow="Categoria"
        count={filtered.length}
        crumbs={[{ label: "Home", to: "/" }, { label: category }]}
        image={heroImage}
      />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          {showFilters && (
            <ProductFilters products={products} value={filters} onChange={setFilters} />
          )}
          {isLoading ? (
            <div className="mt-10 grid grid-cols-2 gap-5 sm:gap-6 lg:grid-cols-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-square animate-pulse rounded-2xl bg-white/60" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="mt-16 text-center text-primary/70">
              Nenhum produto encontrado com esses filtros.
            </p>
          ) : (
            <div className="mt-10 grid grid-cols-2 gap-5 sm:gap-6 lg:grid-cols-3">
              {filtered.map((p, i) => (
                <ProductCard index={i} key={p.cardKey} product={p} headingLevel="h2" />
              ))}
            </div>
          )}
        </div>
      </section>
      {CUSTOM_PIECES_CATEGORIES.has(categoryPath) && <CustomPiecesSection category={category} />}
    </>
  );
}
