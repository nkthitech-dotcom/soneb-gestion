// Fonction serveur Supabase « soneb-admin » : création d'un compte d'accès SONEB par un administrateur.
// Projet lthyhnifgjwxpyvoragw (verify_jwt = true). La clé service reste côté serveur uniquement.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "Non connecté : reconnectez-vous." }, 401);
    const { data: me } = await admin.from("soneb_membres").select("role").eq("user_id", u.user.id).maybeSingle();
    if (!me || me.role !== "admin") return json({ error: "Réservé aux administrateurs SONEB" }, 403);

    const body = await req.json();
    if (body.action !== "creer_compte") return json({ error: "Action inconnue" }, 400);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = body.role === "admin" ? "admin" : "utilisateur";
    const d = body.droits && typeof body.droits === "object" ? body.droits : null;
    const droits = role === "admin" || !d ? null : {
      profil: String(d.profil || "perso").slice(0, 30),
      modules: Array.isArray(d.modules) ? d.modules.map((x: unknown) => String(x).slice(0, 40)).slice(0, 60) : [],
      lecture: !!d.lecture,
      magasins: Array.isArray(d.magasins) ? d.magasins.map((x: unknown) => String(x).slice(0, 60)).slice(0, 30) : [],
    };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Adresse e-mail invalide" }, 400);
    if (password.length < 8) return json({ error: "Mot de passe : 8 caractères minimum" }, 400);

    let userId = "";
    const { data: cu, error: ce } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { app: "soneb" } });
    if (ce) {
      if (!/already|registered|exists/i.test(ce.message || "")) return json({ error: ce.message }, 400);
      return json({ error: "Un compte existe déjà pour " + email + " : utilisez « Donner l'accès »." }, 400);
    }
    userId = cu.user!.id;
    const { error: me2 } = await admin.from("soneb_membres").upsert({ user_id: userId, email, role, droits }, { onConflict: "user_id" });
    if (me2) { await admin.auth.admin.deleteUser(userId); return json({ error: me2.message }, 400); }
    return json({ ok: true, email, role });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
