-- Apaga a tabela instagram_posts (criada na 0012).
-- Os embeds do Instagram saíram da landing (viraram "Fale com o Titans") e a aba
-- "Posts salvos" do painel saiu no Lote 4. Nenhum código lê ou grava mais nela.
--
-- Links que estavam salvos (importados do Instagram em 02/10/2026), caso precise de novo:
--   https://www.instagram.com/p/Ddr6Zo2lsaJ/
--   https://www.instagram.com/reel/Dd1jZPMgn-P/
--   https://www.instagram.com/p/Dc_FFHCFqCm/

drop table if exists public.instagram_posts;
