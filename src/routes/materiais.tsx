import { createFileRoute } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useState, type CSSProperties } from "react";
import { PageHero } from "@/components/page-hero";
import { ScrollReveal } from "@/components/scroll-reveal";
import { MaterialLightbox } from "@/components/material-lightbox";
import { useMaterialMedia } from "@/lib/materials";
import {
  CONCRETE_COLORS,
  FIBER_COLORS,
  PAINTS,
  POLISHED,
  RAL,
  TEXTURED_STEEL,
  WASHED,
  WOODS,
  materialKey,
  type CatalogItem,
  type Swatch,
} from "@/lib/materials-data";
import { absoluteUrl } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/materiais")({
  head: () => ({
    meta: [
      { title: "Materiais — Arteno" },
      {
        name: "description",
        content:
          "Conheça os materiais da Arteno: concreto, madeira, ferro e fibra de vidro. Cores, pinturas aceitas, vantagens e onde cada um é usado.",
      },
      { property: "og:title", content: "Materiais — Arteno" },
      {
        property: "og:description",
        content: "Concreto, madeira, ferro e fibra de vidro: cores, acabamentos e aplicações.",
      },
      { property: "og:url", content: absoluteUrl("/materiais") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/materiais") }],
  }),
  component: MateriaisPage,
});

/* ------------------------------------------------------------------ */
/* Dados                                                               */
/* ------------------------------------------------------------------ */

type NavItem = { id: string; label: string; children?: { id: string; label: string }[] };

const NAV: NavItem[] = [
  {
    id: "concreto",
    label: "Concreto",
    children: [
      { id: "concreto-liso", label: "Resinado liso" },
      { id: "concreto-texturizado", label: "Resinado texturizado" },
      { id: "agregado-polido", label: "Agregado polido" },
      { id: "agregado-jateado", label: "Agregado jateado" },
    ],
  },
  { id: "madeira", label: "Madeira" },
  {
    id: "ferro",
    label: "Ferro e aço",
    children: [
      { id: "ferro-cores", label: "Cores RAL" },
      { id: "ferro-texturizadas", label: "Cores texturizadas" },
      { id: "ferro-pinturas", label: "Tipos de pintura" },
    ],
  },
  { id: "fibra-de-vidro", label: "Fibra de vidro" },
];

const TEXTURED_CONCRETE = CONCRETE_COLORS.map((c) => ({ ...c, textured: true }));

const ALL_IDS = NAV.flatMap((n) => [n.id, ...(n.children?.map((c) => c.id) ?? [])]);

/* ------------------------------------------------------------------ */
/* Componentes                                                         */
/* ------------------------------------------------------------------ */

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='120' height='120' filter='url(%23n)'/></svg>\")";

type OpenFn = (group: string, item: CatalogItem, subtitle: string) => void;
const OpenItemContext = createContext<OpenFn>(() => {});

function SwatchCard({
  swatch,
  group,
  subtitle,
}: {
  swatch: Swatch;
  group: string;
  subtitle: string;
}) {
  const open = useContext(OpenItemContext);
  const style: CSSProperties = swatch.color
    ? swatch.textured
      ? { backgroundColor: swatch.color, backgroundImage: NOISE }
      : { backgroundColor: swatch.color }
    : {};
  return (
    <button
      type="button"
      onClick={() => open(group, swatch, subtitle)}
      className="group block w-full cursor-zoom-in text-left"
    >
      <div
        className="aspect-square w-full overflow-hidden rounded-2xl border border-black/5 shadow-sm transition-transform duration-300 group-hover:-translate-y-1"
        style={style}
      >
        {swatch.image && (
          <img
            src={swatch.image}
            alt={swatch.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <span className="mt-2 block text-center text-xs font-medium text-primary/80 sm:text-sm">
        {swatch.name}
      </span>
    </button>
  );
}

function SwatchGrid({
  items,
  group,
  subtitle,
}: {
  items: Swatch[];
  group: string;
  subtitle: string;
}) {
  return (
    <div className={"grid grid-cols-3 items-start gap-5 sm:grid-cols-4 sm:gap-7 xl:grid-cols-6"}>
      {items.map((s) => (
        <SwatchCard key={s.name} swatch={s} group={group} subtitle={subtitle} />
      ))}
    </div>
  );
}

function SubSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-28 pt-14">
      <h3 className="font-display text-2xl text-primary sm:text-3xl">{title}</h3>
      <div className="mt-5 space-y-7 text-[15px] leading-8 text-primary/80">{children}</div>
    </div>
  );
}

function InfoBlock({
  uses,
  colors,
  paints,
  advantages,
}: {
  uses: string[];
  colors: string;
  paints: string;
  advantages: string[];
}) {
  return (
    <div className="mt-14 grid gap-6 sm:grid-cols-2">
      <InfoCard title="Onde usamos">
        <BulletList items={uses} />
      </InfoCard>
      <InfoCard title="Vantagens">
        <BulletList items={advantages} />
      </InfoCard>
      <InfoCard title="Cores">
        <p>{colors}</p>
      </InfoCard>
      <InfoCard title="Pintura que aceita">
        <p>{paints}</p>
      </InfoCard>
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-secondary/15 p-7 text-sm leading-7 text-primary/85">
      <h4 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
        {title}
      </h4>
      {children}
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" />
          <span>{i}</span>
        </li>
      ))}
    </ul>
  );
}

function MaterialSection({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 border-b border-primary/10 pb-20 pt-16 first:pt-0">
      <ScrollReveal>
        <span className="text-[10px] font-semibold uppercase tracking-[0.35em] text-primary/60">
          {eyebrow}
        </span>
        <h2 className="mt-2 font-display text-4xl text-primary sm:text-5xl">{title}</h2>
        <p className="mt-6 max-w-3xl text-base leading-8 text-primary/80">{intro}</p>
      </ScrollReveal>
      {children}
    </section>
  );
}

/** Marca o item ativo conforme a rolagem da página. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const onScroll = () => {
      // Linha de leitura a ~30% da altura da janela.
      const line = window.innerHeight * 0.3;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);
  return active;
}

function SideNav({ active }: { active: string }) {
  const activeParent =
    NAV.find((n) => n.id === active || n.children?.some((c) => c.id === active))?.id ?? NAV[0].id;
  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };
  return (
    <>
      {/* Desktop: barra lateral fixa */}
      <nav aria-label="Materiais" className="hidden lg:block">
        <div className="sticky top-28">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.35em] text-primary/60">
            Materiais
          </p>
          <ul className="space-y-1 border-l border-primary/15">
            {NAV.map((n) => {
              const parentActive = n.id === activeParent;
              return (
                <li key={n.id}>
                  <a
                    href={`#${n.id}`}
                    onClick={go(n.id)}
                    className={cn(
                      "-ml-px block border-l-2 py-1.5 pl-4 text-sm font-semibold transition-colors",
                      parentActive
                        ? "border-secondary text-primary"
                        : "border-transparent text-primary/50 hover:text-primary",
                    )}
                  >
                    {n.label}
                  </a>
                  {n.children && parentActive && (
                    <ul className="mb-2 mt-1 space-y-0.5">
                      {n.children.map((c) => (
                        <li key={c.id}>
                          <a
                            href={`#${c.id}`}
                            onClick={go(c.id)}
                            className={cn(
                              "block py-1 pl-8 text-[13px] transition-colors",
                              c.id === active
                                ? "font-semibold text-primary"
                                : "text-primary/50 hover:text-primary",
                            )}
                          >
                            {c.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Mobile: faixa de atalhos fixa no topo */}
      <nav
        aria-label="Materiais"
        className="sticky top-[64px] z-30 -mx-4 mb-6 overflow-x-auto bg-white/95 px-4 py-3 backdrop-blur lg:hidden"
      >
        <ul className="flex gap-2 whitespace-nowrap">
          {NAV.map((n) => (
            <li key={n.id}>
              <a
                href={`#${n.id}`}
                onClick={go(n.id)}
                className={cn(
                  "inline-block rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors",
                  n.id === activeParent
                    ? "bg-primary text-white"
                    : "bg-secondary/20 text-primary hover:bg-secondary/40",
                )}
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

function MateriaisPage() {
  const active = useActiveSection(ALL_IDS);
  const { data: mediaMap = {} } = useMaterialMedia();
  const [selected, setSelected] = useState<{
    group: string;
    item: CatalogItem;
    subtitle: string;
  } | null>(null);
  const open: OpenFn = (group, item, subtitle) => setSelected({ group, item, subtitle });

  return (
    <OpenItemContext.Provider value={open}>
      <MaterialLightbox
        item={selected?.item ?? null}
        subtitle={selected?.subtitle}
        media={selected ? (mediaMap[materialKey(selected.group, selected.item.name)] ?? []) : []}
        onClose={() => setSelected(null)}
      />
      <PageHero
        title="Materiais"
        eyebrow="Do que as nossas peças são feitas"
        crumbs={[{ label: "Home", to: "/" }, { label: "Materiais" }]}
        image="/materiais/hero.webp"
      />

      <div className="mx-auto max-w-[1400px] px-4 pb-24 pt-10 sm:px-8 lg:grid lg:grid-cols-[220px_1fr] lg:gap-14 lg:px-[50px]">
        <SideNav active={active} />

        <div className="min-w-0">
          {/* CONCRETO */}
          <MaterialSection
            id="concreto"
            eyebrow="01"
            title="Concreto"
            intro="Concreto de alto desempenho com cimento e agregados selecionados, armado para durar. É a base da Arteno: resistente ao sol e à chuva e com acabamento que melhora com o tempo."
          >
            <SubSection id="concreto-liso" title="Concreto resinado — liso">
              <p>
                Superfície lisa, contínua e uniforme, protegida por resina. Visual limpo e
                contemporâneo, fácil de limpar.
              </p>
              <SwatchGrid
                items={CONCRETE_COLORS}
                group="concreto-liso"
                subtitle="Concreto resinado — liso"
              />
            </SubSection>

            <SubSection id="concreto-texturizado" title="Concreto resinado — texturizado">
              <p>
                Mesma base e mesmas cores, com textura aparente que dá profundidade e disfarça
                marcas de uso. Mais rústico ao toque.
              </p>
              <SwatchGrid
                items={TEXTURED_CONCRETE}
                group="concreto-texturizado"
                subtitle="Concreto resinado — texturizado"
              />
            </SubSection>

            <SubSection id="agregado-polido" title="Agregado polido">
              <p>
                O concreto é polido mecânica ou manualmente até revelar as pedras do agregado,
                deixando a superfície lisa como um granilite. Depois recebe impregnante e verniz que
                protegem contra manchas, corrosão e raios UV.
              </p>
              <SwatchGrid items={POLISHED} group="agregado-polido" subtitle="Agregado polido" />
            </SubSection>

            <SubSection id="agregado-jateado" title="Agregado jateado (em relevo)">
              <p>
                Em vez de polir, a camada superficial do cimento é removida por jateamento. As
                pedras ficam salientes e a superfície ganha relevo, com aspecto natural e
                antiderrapante. Recebe a mesma proteção com impregnante e verniz.
              </p>
              <SwatchGrid items={WASHED} group="agregado-jateado" subtitle="Agregado jateado" />
              <p className="text-sm text-primary/60">
                Mistura de agregados naturais (mármore ou granito) com cimento cinza ou branco.
              </p>
            </SubSection>

            <InfoBlock
              uses={[
                "Pisantes",
                "Vasos e jardineiras",
                "Bancos, mesas e mobiliário urbano",
                "Pias e cubas",
                "Condomínios, praças, hotéis e restaurantes",
                "Áreas internas e externas",
              ]}
              colors="Liso e texturizado em off-white, areia, cinza, grafite, preto e terracota. Agregados em tons naturais de pedra."
              paints="Resina acrílica ou PU, verniz, selador hidrofugante e impregnante. Pode ser repintado com tinta mineral ou epóxi sob consulta."
              advantages={[
                "Resistência a sol, chuva e variação de temperatura",
                "Longa vida útil, quase sem manutenção",
                "Peso e estabilidade contra vandalismo e vento",
                "Limpeza simples com água e detergente neutro",
              ]}
            />
          </MaterialSection>

          {/* MADEIRA */}
          <MaterialSection
            id="madeira"
            eyebrow="02"
            title="Madeira"
            intro="Madeiras escolhidas para uso externo e fáceis de encontrar na região da Grande Florianópolis. Combinam com o concreto e o ferro em bancos, mesas e tampos."
          >
            <div className="mt-10 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
              {WOODS.map((w) => (
                <ScrollReveal key={w.name}>
                  <button
                    type="button"
                    onClick={() => open("madeira", w, "Madeira")}
                    className="block h-full w-full cursor-zoom-in overflow-hidden rounded-2xl border border-primary/10 bg-white text-left transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div
                      className="h-36"
                      style={{
                        backgroundColor: w.color,
                        backgroundImage:
                          "repeating-linear-gradient(95deg, rgba(0,0,0,.07) 0 2px, transparent 2px 9px)",
                      }}
                    />
                    <div className="p-5">
                      <h3 className="font-display text-xl text-primary">{w.name}</h3>
                      <p className="mt-3 text-sm leading-7 text-primary/75">{w.text}</p>
                    </div>
                  </button>
                </ScrollReveal>
              ))}
            </div>
            <p className="mt-8 text-sm leading-7 text-primary/60">
              Madeira é natural: veios e tons variam de peça para peça e o tempo pode causar
              pequenas rachaduras. Manutenção periódica é necessária. Trabalhamos com madeira de
              origem legal (DOF/FSC). Cores das amostras ilustrativas.
            </p>

            <InfoBlock
              uses={[
                "Assentos e encostos de bancos",
                "Tampos de mesas",
                "Jardineiras combinadas com ferro ou concreto",
              ]}
              colors="Tons naturais de cada espécie, ou tingida em pinus e eucalipto (imbuia, nogueira, mogno, natural)."
              paints="Verniz marítimo, stain, óleo para madeira e impregnante com filtro UV. Pinus e eucalipto também aceitam tinta esmalte."
              advantages={[
                "Aquece o visual e é agradável ao toque (não esquenta como o metal)",
                "Contraste perfeito com concreto e ferro",
                "Renovável: basta lixar e reaplicar o acabamento",
                "Opções para todo orçamento, do pinus à teca",
              ]}
            />
          </MaterialSection>

          {/* FERRO */}
          <MaterialSection
            id="ferro"
            eyebrow="03"
            title="Ferro e aço"
            intro="Estruturas, pés, grades e detalhes em ferro e aço. O que define a durabilidade é a preparação da superfície e a pintura: jateamento, zincagem e pintura em pó ou líquida."
          >
            <SubSection id="ferro-cores" title="Cores RAL">
              <p>Paleta padrão de cores RAL. Cores fora da paleta podem ter acréscimo.</p>
              <SwatchGrid items={RAL} group="ferro-cores" subtitle="Ferro e aço — cores RAL" />
            </SubSection>

            <SubSection id="ferro-texturizadas" title="Cores texturizadas">
              <p>
                Texturas finas, foscas ou perolizadas. Visual sofisticado que esconde riscos e
                marcas de uso.
              </p>
              <SwatchGrid
                items={TEXTURED_STEEL}
                group="ferro-texturizadas"
                subtitle="Ferro e aço — texturizadas"
              />
            </SubSection>

            <SubSection id="ferro-pinturas" title="Tipos de pintura">
              <div className="grid gap-4 sm:grid-cols-3">
                {PAINTS.map((p) => (
                  <button
                    type="button"
                    key={p.name}
                    onClick={() => open("ferro-pinturas", p, "Tipos de pintura")}
                    className="cursor-zoom-in rounded-2xl border border-primary/10 bg-white p-5 text-left transition-transform duration-300 hover:-translate-y-1"
                  >
                    <h4 className="font-display text-lg text-primary">{p.name}</h4>
                    <p className="mt-3 text-sm leading-7 text-primary/75">{p.text}</p>
                  </button>
                ))}
              </div>
              <p className="text-sm text-primary/60">
                Processo padrão em peças externas: jateamento, zincagem, primer epóxi e pintura em
                pó.
              </p>
            </SubSection>

            <InfoBlock
              uses={[
                "Estruturas e pés de bancos e mesas",
                "Jardineiras e floreiras metálicas",
                "Lixeiras, bicicletários e grades",
                "Detalhes e fixações em peças de concreto e madeira",
              ]}
              colors="Paleta RAL e cores texturizadas (ferrugem, perolizadas, prata e ouro)."
              paints="Eletrostática (com ou sem zincagem), PU automotivo e tinta poliéster."
              advantages={[
                "Alta resistência mecânica com peças esbeltas",
                "Infinitas possibilidades de cor",
                "Com zincagem e pintura em pó, grande proteção contra ferrugem",
                "Retoque e repintura simples",
              ]}
            />
          </MaterialSection>

          {/* FIBRA DE VIDRO */}
          <MaterialSection
            id="fibra-de-vidro"
            eyebrow="04"
            title="Fibra de vidro"
            intro="Resina reforçada com fibra de vidro: material leve, moldável e muito resistente. Permite formas orgânicas e peças grandes que seriam pesadas demais em concreto."
          >
            <div className="mt-8">
              <SwatchGrid items={FIBER_COLORS} group="fibra-de-vidro" subtitle="Fibra de vidro" />
              <p className="mt-4 text-sm text-primary/60">
                Cores ilustrativas — a fibra pode ser pigmentada na massa ou pintada na cor
                desejada.
              </p>
            </div>

            <InfoBlock
              uses={[
                "Vasos grandes e altos, com baixo peso",
                "Floreiras em terraços, coberturas e fachadas",
                "Peças decorativas e esculturas",
                "Mobiliário leve para eventos e interiores",
              ]}
              colors="Qualquer cor, pigmentada na massa (gelcoat) ou pintada."
              paints="PU automotivo, gelcoat pigmentado, esmalte sintético e tinta epóxi, após lixamento e primer."
              advantages={[
                "Muito leve, fácil de transportar e instalar",
                "Não enferruja nem apodrece",
                "Formas livres e acabamento liso",
                "Boa resistência a sol e chuva com pintura adequada",
              ]}
            />
          </MaterialSection>

          <ScrollReveal>
            <div className="mt-12 rounded-3xl bg-primary p-8 text-center text-white sm:p-12">
              <h2 className="font-display text-3xl sm:text-4xl">Quer ver as amostras?</h2>
              <p className="mx-auto mt-3 max-w-xl text-white/80">
                Conte seu projeto e indicamos o material, a cor e o acabamento ideais.
              </p>
              <a
                href="/orcamento"
                className="mt-6 inline-block rounded-full bg-secondary px-8 py-3 text-sm font-semibold uppercase tracking-wider text-primary transition-transform hover:-translate-y-0.5"
              >
                Pedir orçamento
              </a>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </OpenItemContext.Provider>
  );
}
