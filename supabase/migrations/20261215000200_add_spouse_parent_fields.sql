ALTER TABLE public.actes
  ADD COLUMN IF NOT EXISTS ep_prenom_pere TEXT,
  ADD COLUMN IF NOT EXISTS ep_nom_pere TEXT,
  ADD COLUMN IF NOT EXISTS ep_prenom_mere TEXT,
  ADD COLUMN IF NOT EXISTS ep_nom_mere TEXT;

NOTIFY pgrst, 'reload schema';
