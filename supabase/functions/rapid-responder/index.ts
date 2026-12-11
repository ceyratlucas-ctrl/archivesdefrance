import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@^9";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-password, x-contributor-login, x-contributor-password",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const respond = (body: object, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    if (req.method !== "POST") {
      return respond({ error: "Méthode non autorisée" }, 405);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("ARCHIVES_SERVICE_KEY")!
    );

    const body = await req.json();
    const action = body.action || "publish";

    // Vérification d'un compte contributeur
    async function verifierContributeur(req: Request) {
      const login = req.headers.get("x-contributor-login");
      const password = req.headers.get("x-contributor-password");

      if (!login || !password) return false;

      const { data: user, error } = await supabase
        .from("admin_users")
        .select("salt, hash")
        .eq("login", login)
        .maybeSingle();

      if (error || !user) return false;

      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(user.salt + password)
      );

      const hash = [...new Uint8Array(digest)]
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      return hash === user.hash;
    }

    // Connexion d'un administrateur
    if (action === "user_login") {
      const login = String(body.login || "").trim().toLowerCase();
      const password = String(body.password || "");

      const { data: user, error } = await supabase
        .from("admin_users")
        .select("login, salt, hash, role")
        .eq("login", login)
        .maybeSingle();

      if (error) throw error;

      if (!user) {
        return respond({
          error: "Identifiant ou mot de passe incorrect."
        }, 401);
      }

      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(user.salt + password)
      );

      const hash = [...new Uint8Array(digest)]
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      if (hash !== user.hash) {
        return respond({
          error: "Identifiant ou mot de passe incorrect."
        }, 401);
      }

      return respond({
        success: true,
        user: { login: user.login, role: user.role }
      });
    }

    // Vérification des autorisations
    const adminPassword = req.headers.get("x-admin-password");

    const estProprietaire =
      !!adminPassword &&
      adminPassword === Deno.env.get("ADMIN_PASSWORD");

    const estContributeur = await verifierContributeur(req);

    // Gestion des comptes : propriétaire uniquement
    if (["user_add", "user_list", "user_delete"].includes(action)) {
      if (!estProprietaire) {
        return respond({
          error: "Accès réservé au propriétaire."
        }, 401);
      }
    }
    // Publication, modification et suppression : tous les admins
    else if (!estProprietaire && !estContributeur) {
      return respond({ error: "Accès refusé." }, 401);
    }

    // Ajouter un compte
    if (action === "user_add") {
      const user = body.user;

      if (!user?.login || !user?.salt || !user?.hash) {
        return respond({
          error: "Informations du compte manquantes."
        }, 400);
      }

      const { error } = await supabase
        .from("admin_users")
        .insert({
          login: String(user.login).trim().toLowerCase(),
          salt: user.salt,
          hash: user.hash,
          role: "user"
        });

      if (error) throw error;

      return respond({ success: true });
    }

    // Lister les comptes
    if (action === "user_list") {
      const { data, error } = await supabase
        .from("admin_users")
        .select("login, role")
        .order("login");

      if (error) throw error;

      return respond({ success: true, users: data || [] });
    }

    // Supprimer un compte
    if (action === "user_delete") {
      const login = String(body.login || "").trim().toLowerCase();

      if (!login) {
        return respond({ error: "Identifiant manquant." }, 400);
      }

      const { error } = await supabase
        .from("admin_users")
        .delete()
        .eq("login", login);

      if (error) throw error;

      return respond({ success: true });
    }

    // Récupération du chemin d'un fichier
    function storagePath(url: string | null) {
      if (!url) return null;

      try {
        const parsed = new URL(url);
        const marker = "/storage/v1/object/public/archives-images/";
        const index = parsed.pathname.indexOf(marker);

        if (index === -1) return null;

        return decodeURIComponent(
          parsed.pathname.slice(index + marker.length)
        );
      } catch {
        return null;
      }
    }

    // Envoi d'une image dans Supabase Storage
    async function uploadImage(data: string | null, prefix: string) {
      if (!data) return null;

      const match = data.match(
        /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
      );

      if (!match) {
        throw new Error("Format d'image invalide");
      }

      const mime = match[1];
      const bytes = Uint8Array.from(
        atob(match[2]),
        c => c.charCodeAt(0)
      );

      const ext = mime.split("/")[1].replace("jpeg", "jpg");
      const path = `${crypto.randomUUID()}-${prefix}.${ext}`;

      const { error } = await supabase.storage
        .from("archives-images")
        .upload(path, bytes, { contentType: mime });

      if (error) throw error;

      return supabase.storage
        .from("archives-images")
        .getPublicUrl(path).data.publicUrl;
    }

    // Champs communs aux actes
    function archiveFields(acte: any) {
      return {
        dept: acte.dept,
        deptName: acte.deptName || "",
        commune: acte.commune,
        type: acte.type,
        cat: acte.cat || "",
        year: Number(acte.year),
        nom: acte.nom,
        prenom: acte.prenom || "",
        sexe: acte.sexe || "I",
        ep_sexe: acte.ep_sexe || null,
        lieu: acte.lieu || "",
        lieu_dept: acte.lieu_dept || "",
        ep_lieu: acte.ep_lieu || "",
        ep_lieu_dept: acte.ep_lieu_dept || "",
        naiss: acte.naiss || "",
        deces: acte.deces || "",
        epoux: acte.epoux || "",
        dmar: acte.dmar || "",
        epPre: acte.epPre || "",
        epNaiss: acte.epNaiss || "",
      };
    }

    // Envoi des alertes aux comptes qui suivent une famille ou une commune.
    // Les erreurs d'envoi sont isolées : elles ne bloquent jamais l'enregistrement de l'acte.
    async function envoyerAlertes(acte: any) {
      const host = Deno.env.get("SMTP_HOST");
      const port = Number(Deno.env.get("SMTP_PORT") || "465");
      const smtpUser = Deno.env.get("SMTP_USER");
      const smtpPass = Deno.env.get("SMTP_PASS");

      if (!host || !smtpUser || !smtpPass) {
        console.error("Alertes e-mail ignorées : secrets SMTP manquants.");
        return;
      }

      const normalize = (value: unknown) =>
        String(value || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLocaleLowerCase("fr")
          .replace(/[^a-z0-9]+/g, " ")
          .trim();

      const escapeHtml = (value: unknown) =>
        String(value || "").replace(/[&<>"]/g, char => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
        }[char] || char));

      const commune = normalize(acte.commune);
      const nomsFamille = [acte.nom, acte.epoux, acte.epPre]
        .map(normalize)
        .filter(Boolean);

      if (!commune && !nomsFamille.length) return;

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      try {
        const perPage = 500;

        for (let page = 1; page <= 20; page++) {
          const { data, error } = await supabase.auth.admin.listUsers({
            page,
            perPage,
          });

          if (error) throw error;

          const users = data.users || [];

          for (const user of users) {
            const email = user.email;
            const alertes = Array.isArray(user.user_metadata?.adf_alerts)
              ? user.user_metadata.adf_alerts
              : [];

            if (!email || !alertes.length) continue;

            const correspondances = alertes.filter((alerte: any) => {
              const valeur = normalize(alerte?.value);
              if (!valeur) return false;

              if (alerte.type === "commune") {
                return !!commune && valeur === commune;
              }

              if (alerte.type === "family") {
                return nomsFamille.some(nom =>
                  nom === valeur ||
                  nom.split(" ").includes(valeur) ||
                  valeur.split(" ").includes(nom)
                );
              }

              return false;
            });

            if (!correspondances.length) continue;

            const details = [
              "Type : " + String(acte.type || ""),
              "Commune : " + String(acte.commune || ""),
              "Département : " + String(acte.deptName || acte.dept || ""),
              "Année : " + String(acte.year || ""),
              "Personne : " + [acte.prenom, acte.nom].filter(Boolean).join(" "),
            ];

            const sujet = "Archives de France — " +
              String(acte.type || "Nouvelle archive") +
              " à " + String(acte.commune || "");

            const html = "<h2>Nouvelle archive correspondant à votre alerte</h2>" +
              "<p>Une nouvelle archive vient d'être publiée sur Archives de France.</p>" +
              "<ul>" +
              details.map(ligne => "<li>" + escapeHtml(ligne) + "</li>").join("") +
              "</ul><p>Alertes correspondantes : " +
              correspondances.map((alerte: any) => escapeHtml(alerte.value)).join(", ") +
              "</p><p><a href='https://archivesdefrance.vercel.app/'>Consulter Archives de France</a></p>";

            try {
              await transporter.sendMail({
                from: '"Archives de France" <' + smtpUser + '>',
                to: email,
                subject: sujet,
                text: "Une nouvelle archive correspond à votre alerte.\n\n" +
                  details.join("\n") +
                  "\n\nConsulter : https://archivesdefrance.vercel.app/",
                html,
              });
              console.log("Alerte e-mail envoyée à " + email);
            } catch (mailError) {
              console.error("Échec d'envoi d'une alerte à " + email + " :", mailError);
            }
          }

          if (users.length < perPage) break;
        }
      } finally {
        transporter.close();
      }
    }

    // SUPPRESSION D'UN ACTE
    if (action === "delete") {
      const id = Number(body.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return respond({ error: "Identifiant invalide" }, 400);
      }

      const { data: acte, error } = await supabase
        .from("actes")
        .delete()
        .eq("id", id)
        .select("id, image_url, thumb_url")
        .maybeSingle();

      if (error) throw error;

      if (!acte) {
        return respond({ error: "Acte introuvable" }, 404);
      }

      const paths = [...new Set([
        storagePath(acte.image_url),
        storagePath(acte.thumb_url),
      ].filter((path): path is string => !!path))];

      if (paths.length) {
        const { error: storageError } = await supabase.storage
          .from("archives-images")
          .remove(paths);

        if (storageError) {
          console.error("Erreur suppression images :", storageError);

          return respond({
            success: true,
            warning: "Acte supprimé, mais certaines images n'ont pas pu être supprimées."
          });
        }
      }

      return respond({ success: true });
    }

    // MODIFICATION D'UN ACTE
    if (action === "update") {
      const id = Number(body.id);
      const { acte, image, thumb } = body;

      if (!Number.isSafeInteger(id) || id <= 0) {
        return respond({ error: "Identifiant invalide" }, 400);
      }

      if (
        !acte ||
        !acte.dept ||
        !acte.commune ||
        !acte.type ||
        (!acte.nom && acte.type !== "Recensement") ||
        !acte.year
      ) {
        return respond({
          error: "Informations obligatoires manquantes"
        }, 400);
      }

      const { data: ancien, error: readError } = await supabase
        .from("actes")
        .select("id, image_url, thumb_url")
        .eq("id", id)
        .maybeSingle();

      if (readError) throw readError;

      if (!ancien) {
        return respond({ error: "Acte introuvable" }, 404);
      }

      const nouvelleImage = image
        ? await uploadImage(image, "image")
        : ancien.image_url;

      const nouvelleVignette = thumb
        ? await uploadImage(thumb, "thumb")
        : ancien.thumb_url;

      const { data, error } = await supabase
        .from("actes")
        .update({
          ...archiveFields(acte),
          image_url: nouvelleImage,
          thumb_url: nouvelleVignette,
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      const anciensFichiers = [
        image ? storagePath(ancien.image_url) : null,
        thumb ? storagePath(ancien.thumb_url) : null,
      ].filter((path): path is string => !!path);

      const nouveauxFichiers = [
        image ? storagePath(nouvelleImage) : null,
        thumb ? storagePath(nouvelleVignette) : null,
      ].filter((path): path is string => !!path);

      const fichiersASupprimer = [...new Set(anciensFichiers)]
        .filter(path => !nouveauxFichiers.includes(path));

      if (fichiersASupprimer.length) {
        const { error: storageError } = await supabase.storage
          .from("archives-images")
          .remove(fichiersASupprimer);

        if (storageError) {
          console.error(
            "Erreur suppression anciennes images :",
            storageError
          );
        }
      }

      return respond({ success: true, acte: data });
    }

    // PUBLICATION D'UN NOUVEL ACTE
    const { acte, image, thumb } = body;

    if (
      !acte ||
      !acte.dept ||
      !acte.commune ||
      !acte.type ||
      (!acte.nom && acte.type !== "Recensement") ||
      !acte.year
    ) {
      return respond({
        error: "Informations obligatoires manquantes"
      }, 400);
    }

    const imageUrl = await uploadImage(image || null, "image");
    const thumbUrl = await uploadImage(thumb || null, "thumb");

    const { data, error } = await supabase
      .from("actes")
      .insert({
        ...archiveFields(acte),
        image_url: imageUrl,
        thumb_url: thumbUrl,
        par: acte.par || "lucas",
        created: Date.now(),
        public_visible: true,
      })
      .select()
      .single();

    if (error) throw error;

    // Envoi des e-mails après validation de la publication.
    // Si le service mail échoue, l'acte reste publié.
    try {
      await envoyerAlertes(data);
    } catch (mailError) {
      console.error("Erreur générale des alertes e-mail :", mailError);
    }

    return respond({ success: true, acte: data });

  } catch (error) {
    console.error(error);

    return respond({
      error: error instanceof Error
        ? error.message
        : "Erreur lors de l'enregistrement"
    }, 500);
  }
});
