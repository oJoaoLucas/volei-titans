-- 0023: mão dominante e pé de impulsão na avaliação em quadra (pré-preenchidos da anamnese)
-- e a assinatura desenhada no dedo na ficha (imagem no bucket privado athlete-documents).
alter table public.assessments
  add column if not exists dominant_hand text check (dominant_hand is null or dominant_hand in ('destra', 'canhota', 'ambidestra')),
  add column if not exists takeoff_foot text check (takeoff_foot is null or takeoff_foot in ('direito', 'esquerdo', 'nao_sei'));

alter table public.health_screenings
  add column if not exists signature_path text check (signature_path is null or char_length(signature_path) <= 300);
