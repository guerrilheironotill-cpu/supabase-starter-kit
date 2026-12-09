import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { MaterialMediaItem } from "./materials-data";

export type MaterialMediaMap = Record<string, MaterialMediaItem[]>;

export function normalizeMedia(value: unknown): MaterialMediaItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const e = entry as Partial<MaterialMediaItem> | null;
    if (!e || typeof e.url !== "string" || !e.url) return [];
    return [
      {
        type: e.type === "video" ? ("video" as const) : ("image" as const),
        url: e.url,
        caption: typeof e.caption === "string" && e.caption ? e.caption : undefined,
      },
    ];
  });
}

/** Missing table (migration not run yet) or any error just means "no extra media". */
export async function fetchMaterialMedia(): Promise<MaterialMediaMap> {
  const { data, error } = await supabase.from("material_media" as never).select("item_key, media");
  if (error || !data) return {};
  const map: MaterialMediaMap = {};
  for (const row of data as { item_key: string; media: unknown }[]) {
    const media = normalizeMedia(row.media);
    if (media.length > 0) map[row.item_key] = media;
  }
  return map;
}

export function useMaterialMedia() {
  return useQuery({
    queryKey: ["material-media"],
    queryFn: fetchMaterialMedia,
    staleTime: 5 * 60_000,
  });
}

export async function saveMaterialMedia(itemKey: string, media: MaterialMediaItem[]) {
  const { error } = await supabase
    .from("material_media" as never)
    .upsert({ item_key: itemKey, media, updated_at: new Date().toISOString() } as never, {
      onConflict: "item_key",
    });
  if (error) throw error;
}
