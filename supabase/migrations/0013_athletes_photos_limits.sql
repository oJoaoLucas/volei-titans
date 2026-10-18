-- Fotos das fichas de atleta: o bucket privado aceitava qualquer arquivo de qualquer tamanho.
-- Agora só JPG, PNG e WebP de até 4 MB (mesmo teto das server actions em next.config.ts).
-- O servidor também confere a assinatura do arquivo antes de enviar (src/lib/storage/photos.ts).
-- Fotos que já estão no bucket não mudam.
-- Aplicada em 18/10/2026 pela API de Storage (updateBucket), com autorização do João.

update storage.buckets
set file_size_limit = 4194304,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
where id = 'athletes-photos';
