import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Loader2, Play, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { DashboardSection } from "@/components/dashboard-layout";
import { fetchMaterialMedia, saveMaterialMedia } from "@/lib/materials";
import {
  MATERIAL_CATALOG,
  materialKey,
  type CatalogItem,
  type MaterialMediaItem,
} from "@/lib/materials-data";
import { uploadOptimizedImage } from "@/lib/vps-media";
import { parseYouTubeId, youtubeThumbnail } from "@/lib/youtube";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/paginas/materiais")({
  head: () => ({
    meta: [{ title: "Materiais — Páginas — Dashboard" }, { name: "robots", content: "noindex" }],
  }),
  component: DashboardMateriaisPage,
});

function DashboardMateriaisPage() {
  const { data: mediaMap = {}, isLoading } = useQuery({
    queryKey: ["material-media"],
    queryFn: fetchMaterialMedia,
  });

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Página de materiais
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quando o visitante clica em um item da página /materiais, abre um carrossel com as fotos e
          vídeos cadastrados aqui. Sem nada cadastrado, mostra só a própria amostra.
        </p>
      </div>
      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
      {MATERIAL_CATALOG.map((group) => (
        <DashboardSection key={group.id} title={group.label}>
          <div className="space-y-2">
            {group.items.map((item) => (
              <ItemEditor
                key={item.name}
                itemKey={materialKey(group.id, item.name)}
                item={item}
                saved={mediaMap[materialKey(group.id, item.name)] ?? []}
              />
            ))}
          </div>
        </DashboardSection>
      ))}
    </>
  );
}

function ItemEditor({
  itemKey,
  item,
  saved,
}: {
  itemKey: string;
  item: CatalogItem;
  saved: MaterialMediaItem[];
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [media, setMedia] = useState<MaterialMediaItem[]>(saved);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  // Mantém a lista em sincronia quando os dados salvos chegam/mudam e não há edição pendente.
  const savedSig = JSON.stringify(saved);
  const [lastSig, setLastSig] = useState(savedSig);
  if (savedSig !== lastSig) {
    setLastSig(savedSig);
    if (!dirty) setMedia(saved);
  }

  const change = (next: MaterialMediaItem[]) => {
    setMedia(next);
    setDirty(true);
  };

  async function upload(files: FileList) {
    setBusy(true);
    try {
      const urls = await Promise.all(
        Array.from(files).map((f) => uploadOptimizedImage(f, "pages")),
      );
      change([...media, ...urls.map((url) => ({ type: "image" as const, url }))]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no upload");
    } finally {
      setBusy(false);
    }
  }

  function addVideo() {
    if (!parseYouTubeId(link)) {
      toast.error("Link do YouTube inválido.");
      return;
    }
    change([...media, { type: "video", url: link.trim() }]);
    setLink("");
  }

  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= media.length) return;
    const next = media.slice();
    [next[i], next[j]] = [next[j], next[i]];
    change(next);
  }

  async function save() {
    setBusy(true);
    try {
      await saveMaterialMedia(itemKey, media);
      await qc.invalidateQueries({ queryKey: ["material-media"] });
      setDirty(false);
      toast.success("Salvo");
    } catch (e) {
      const msg = e instanceof Error ? e.message : (e as { message?: string })?.message;
      toast.error(
        msg?.includes("material_media")
          ? "A tabela material_media ainda não existe no Supabase (rode a migração)."
          : (msg ?? "Falha ao salvar"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <span
          className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted"
          style={{ backgroundColor: item.color }}
        >
          {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{item.name}</span>
        <span className="text-xs text-muted-foreground">
          {saved.length > 0 ? `${saved.length} item(ns)` : "sem mídia"}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 text-muted-foreground transition", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="space-y-3 border-t border-border p-3">
          {media.length === 0 && (
            <p className="text-xs text-muted-foreground">Nenhuma foto ou vídeo ainda.</p>
          )}
          <ul className="space-y-2">
            {media.map((m, i) => {
              const ytId = m.type === "video" ? parseYouTubeId(m.url) : null;
              const src = m.type === "image" ? m.url : ytId ? youtubeThumbnail(ytId) : null;
              return (
                <li key={`${m.url}-${i}`} className="flex items-center gap-2">
                  <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {src && <img src={src} alt="" className="h-full w-full object-cover" />}
                    {m.type === "video" && (
                      <Play className="absolute inset-0 m-auto h-4 w-4 fill-white text-white" />
                    )}
                  </span>
                  <input
                    value={m.caption ?? ""}
                    onChange={(e) =>
                      change(
                        media.map((x, k) =>
                          k === i ? { ...x, caption: e.target.value || undefined } : x,
                        ),
                      )
                    }
                    placeholder={
                      m.type === "video" ? "Legenda do vídeo (opcional)" : "Legenda (opcional)"
                    }
                    className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    aria-label="Subir"
                    className="p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    aria-label="Descer"
                    className="p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => change(media.filter((_, k) => k !== i))}
                    aria-label="Remover"
                    className="p-1.5 text-destructive hover:opacity-70"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files?.length) void upload(e.target.files);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
            >
              <Upload className="h-4 w-4" /> Enviar fotos
            </button>
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addVideo();
                }
              }}
              placeholder="Link do YouTube"
              className="min-w-[200px] flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={addVideo}
              className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
            >
              Adicionar vídeo
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!dirty || busy}
              onClick={save}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
