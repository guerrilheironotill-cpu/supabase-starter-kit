export type Swatch = { name: string; color?: string; image?: string; textured?: boolean };

export const REF = "/materiais/ref/";

export const CONCRETE_COLORS: Swatch[] = [
  { name: "Off-white", color: "#ece8df" },
  { name: "Areia", color: "#cdbfa6" },
  { name: "Cinza", color: "#9a9a98" },
  { name: "Grafite", color: "#4a4c4d" },
  { name: "Preto", color: "#1e1e1f" },
  { name: "Terracota", color: "#b5603f" },
];

// TODO: trocar as fotos de referência (etebg.net) por fotos de amostras próprias da Arteno.
export const POLISHED: Swatch[] = [
  { name: "Branco", image: `${REF}1-biala7x5-proba.jpg` },
  { name: "Misto", image: `${REF}1-prieskana7x5-proba.jpg` },
  { name: "Cinza", image: `${REF}1-siva7x5-proba.jpg` },
  { name: "Marrom", image: `${REF}3-kafiava-8x6-proba2.jpg` },
  { name: "Amarelo", image: `${REF}3-img-0676-4.jpg` },
  { name: "Vermelho", image: `${REF}3-img-0694-3.jpg` },
];

export const WASHED: Swatch[] = [
  { name: "Branco", image: `${REF}1-biala-7x5-proba3.jpg` },
  { name: "Misto", image: `${REF}1-prieskana-7x5-proba-3.jpg` },
  { name: "Cinza", image: `${REF}1-siva-7x5-probva.jpg` },
  { name: "Marrom", image: `${REF}3-img-1316-6x375in-1.jpg` },
];

export const WOODS: (Swatch & { text: string })[] = [
  {
    name: "Pinus tratado",
    color: "#d9b27c",
    text: "Pinus autoclavado: econômico, claro e fácil de pintar ou tingir. Ótimo custo-benefício para bancos, mesas e estruturas.",
  },
  {
    name: "Angelim",
    color: "#8a4b2a",
    text: "Madeira de lei, densa e resistente ao tempo, de tom avermelhado. Dura anos em área externa.",
  },
  {
    name: "Teca (painel)",
    color: "#a9743b",
    text: "Painel de teca: estável, com óleos naturais que repelem umidade e insetos. Visual nobre e uniforme.",
  },
  {
    name: "Eucalipto tratado",
    color: "#b98a5e",
    text: "Eucalipto autoclavado de reflorestamento: fácil de achar na Grande Florianópolis, resistente e sustentável.",
  },
  {
    name: "Cumaru",
    color: "#7a4a2b",
    text: "Madeira muito dura e densa, de tom âmbar a marrom. Excelente em áreas externas.",
  },
];

export const RAL: Swatch[] = [
  { name: "RAL 7024 — Cinza grafite", color: "#474a51" },
  { name: "RAL 9007 — Alumínio cinza", color: "#8f8f8c" },
  { name: "RAL 9006 — Alumínio branco", color: "#a5a8a6" },
  { name: "RAL 3001 — Vermelho sinal", color: "#9b2423" },
  { name: "RAL 9005 — Preto", color: "#0e0e10" },
  { name: "RAL 1021 — Amarelo", color: "#f3a505" },
  { name: "RAL 5015 — Azul céu", color: "#2874b2" },
  { name: "RAL 6032 — Verde sinal", color: "#237f52" },
  { name: "RAL 1037 — Amarelo sol", color: "#f09200" },
];

export const TEXTURED_STEEL: Swatch[] = [
  { name: "Ferrugem escura", image: `${REF}56ro-3112.jpg` },
  { name: "Ferrugem clara", image: `${REF}56pr-4154.jpg` },
  { name: "Cinza perolado", image: `${REF}56mo-2589.jpg` },
  { name: "Preto perolado", image: `${REF}black-pearl2.jpg` },
  { name: "Branco perolado", image: `${REF}51mo-4028-white-perl.jpg` },
  { name: "Prata Versailles", image: `${REF}56wv-6241.jpg` },
  { name: "Ouro Versailles", image: `${REF}56wv-6442.jpg` },
];

export const PAINTS: { name: string; text: string }[] = [
  {
    name: "Pintura eletrostática (com ou sem zincagem)",
    text: "Pó aplicado por carga eletrostática e curado em estufa. Com zincagem prévia (galvanização eletrolítica) a proteção contra corrosão é bem maior — recomendada para áreas externas e litoral.",
  },
  {
    name: "PU automotivo",
    text: "Acabamento de alta qualidade, brilho profundo e enorme variedade de cores. Ideal para peças decorativas e retoques com cor exata.",
  },
  {
    name: "Tinta poliéster",
    text: "Tinta em pó poliéster com ótima resistência a UV e a produtos químicos. Boa durabilidade e custo equilibrado em grandes quantidades.",
  },
];

export const FIBER_COLORS: Swatch[] = [
  { name: "Branco", color: "#f4f4f2" },
  { name: "Off-white", color: "#ece8df" },
  { name: "Areia", color: "#cdbfa6" },
  { name: "Grafite", color: "#4a4c4d" },
  { name: "Preto", color: "#1e1e1f" },
  { name: "Terracota", color: "#b5603f" },
  { name: "Verde", color: "#5f7d5a" },
];

export type MaterialMediaItem = { type: "image" | "video"; url: string; caption?: string };

export type CatalogItem = Swatch & { text?: string };
export type CatalogGroup = { id: string; label: string; items: CatalogItem[] };

const texturedConcrete = CONCRETE_COLORS.map((c) => ({ ...c, textured: true }));

/** Every clickable item on /materiais. The key of an item is `${group.id}/${item.name}`. */
export const MATERIAL_CATALOG: CatalogGroup[] = [
  { id: "concreto-liso", label: "Concreto resinado — liso", items: CONCRETE_COLORS },
  { id: "concreto-texturizado", label: "Concreto resinado — texturizado", items: texturedConcrete },
  { id: "agregado-polido", label: "Agregado polido", items: POLISHED },
  { id: "agregado-jateado", label: "Agregado jateado (em relevo)", items: WASHED },
  { id: "madeira", label: "Madeira", items: WOODS },
  { id: "ferro-cores", label: "Ferro e aço — cores RAL", items: RAL },
  { id: "ferro-texturizadas", label: "Ferro e aço — cores texturizadas", items: TEXTURED_STEEL },
  { id: "ferro-pinturas", label: "Ferro e aço — tipos de pintura", items: PAINTS },
  { id: "fibra-de-vidro", label: "Fibra de vidro", items: FIBER_COLORS },
];

export const materialKey = (groupId: string, name: string) => `${groupId}/${name}`;
