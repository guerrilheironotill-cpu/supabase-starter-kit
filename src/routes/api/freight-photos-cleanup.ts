import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { unlink } from "node:fs/promises";
import { join } from "node:path";

const RETENTION_DAYS = 30;
const FREIGHT_FILE = /^[\w-]+\.webp$/;

/** Server path of an uploaded freight photo, or null for anything outside uploads/freight. */
function freightFilePath(url: string | null | undefined): string | null {
  const root = process.env.UPLOAD_DIR;
  if (!root || !url) return null;
  const base = (process.env.UPLOAD_BASE_URL ?? "/uploads").replace(/\/$/, "");
  const marker = `${base}/freight/`;
  const index = url.indexOf(marker);
  if (index < 0) return null;
  const filename = url.slice(index + marker.length);
  if (!FREIGHT_FILE.test(filename)) return null;
  return join(root, "freight", filename);
}

type StoredItem = {
  photo_url?: string | null;
  extra_photos?: Array<{ url?: string | null }> | null;
  [key: string]: unknown;
};

/**
 * Deletes the photos uploaded on freight quotes that were closed more than a month ago
 * (only files under uploads/freight, never catalog images) and clears them from the quote.
 * Called by the dashboard when an admin opens the freight page.
 */
export const Route = createFileRoute("/api/freight-photos-cleanup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const noStore = { "cache-control": "no-store" };
        const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
        const publishableKey =
          process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
        const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!supabaseUrl || !publishableKey || !serviceKey || !token) {
          return Response.json(
            { ok: false, error: "Configuração ou sessão ausente." },
            { status: 401, headers: noStore },
          );
        }
        const client = createClient(supabaseUrl, publishableKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: userData, error: userError } = await client.auth.getUser(token);
        if (userError || !userData.user) {
          return Response.json(
            { ok: false, error: "Sessão inválida." },
            { status: 401, headers: noStore },
          );
        }
        const { data: isAdmin } = await createClient(supabaseUrl, publishableKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        }).rpc("has_role", { _user_id: userData.user.id, _role: "admin" });
        if (!isAdmin) {
          return Response.json(
            { ok: false, error: "Acesso restrito." },
            { status: 403, headers: noStore },
          );
        }

        const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
        const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
        const { data: quotes, error } = await admin
          .from("freight_quotes")
          .select("id, items")
          .eq("status", "fechada")
          .not("closed_at", "is", null)
          .lt("closed_at", cutoff)
          .limit(200);
        if (error) {
          return Response.json(
            { ok: false, error: error.message },
            { status: 500, headers: noStore },
          );
        }

        let deletedFiles = 0;
        let cleanedQuotes = 0;
        for (const quote of (quotes ?? []) as Array<{ id: string; items: StoredItem[] | null }>) {
          const items = Array.isArray(quote.items) ? quote.items : [];
          const urls = items.flatMap((item) => [
            item.photo_url,
            ...(Array.isArray(item.extra_photos) ? item.extra_photos.map((p) => p?.url) : []),
          ]);
          const files = urls.map(freightFilePath).filter((path): path is string => Boolean(path));
          if (files.length === 0) continue;
          for (const file of files) {
            try {
              await unlink(file);
              deletedFiles += 1;
            } catch (cause) {
              // Already gone is fine; any other failure keeps the quote for the next run.
              if ((cause as NodeJS.ErrnoException).code !== "ENOENT") throw cause;
            }
          }
          const cleaned = items.map((item) => {
            const next = { ...item };
            delete next.photo_url;
            delete next.extra_photos;
            return next;
          });
          const { error: updateError } = await admin
            .from("freight_quotes")
            .update({ items: cleaned } as never)
            .eq("id", quote.id);
          if (!updateError) cleanedQuotes += 1;
        }
        return Response.json({ ok: true, deletedFiles, cleanedQuotes }, { headers: noStore });
      },
    },
  },
});
