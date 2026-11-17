-- 0029: novidades do site (pedido do João em 17/11/2026).
-- Notícias curtas que a comissão e o admin publicam pelo painel (Site → Novidades) e que aparecem
-- em /novidades e na página inicial. A capa mora no bucket público site-gallery (o mesmo da galeria).
-- Lida só pelo servidor: RLS ligado e sem policy, como o resto do sistema.

create table if not exists public.site_news (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 90),
  title text not null check (char_length(title) between 4 and 110),
  summary text not null check (char_length(summary) between 10 and 240),
  body text not null check (char_length(body) between 10 and 4000),
  -- dia do acontecimento (ou da publicação); é o que ordena a lista
  news_date date not null,
  cover_path text check (cover_path is null or char_length(cover_path) <= 300),
  cover_width integer check (cover_width is null or cover_width > 0),
  cover_height integer check (cover_height is null or cover_height > 0),
  instagram_url text check (instagram_url is null or instagram_url ~ '^https://www\.instagram\.com/'),
  published boolean not null default true,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_news_date_idx on public.site_news (news_date desc, created_at desc);

alter table public.site_news enable row level security;

-- Notícias antigas, escritas a partir dos posts do Instagram do time (@voleititansararas).
-- Só entram se ainda não existirem (rodar de novo não duplica). Dá pra editar e apagar pelo painel.
insert into public.site_news (slug, title, summary, body, news_date, cover_path, cover_width, cover_height, instagram_url, published, created_by)
values
(
  'clinica-de-volei-titans-com-felipe-felix',
  '1ª Clínica de Vôlei Titans com Felipe Felix',
  'Sábado, 21/11, às 14h, na quadra do Joel Job. Recepção, passe e posicionamento com um ex-jogador do Vôlei Renata.',
  E'A primeira Clínica de Vôlei Titans acontece no sábado, 21 de novembro, às 14h, na E.M.E.F. Profª Joel Job Fachini, em Araras.\n\nO convidado é o Felipe Felix, ex-jogador do Vôlei Renata. Ele começou em 2015 no Programa Atleta do Futuro do SESI, passou pelo Brasil Kirin e viveu campanhas de Superliga, Sul-Americano e Mundial de Clubes. Depois se formou em Educação Física e passou para o outro lado da quadra, como preparador físico e auxiliar técnico da base do Renata.\n\nA clínica trabalha três fundamentos: recepção, passe e posicionamento.\n\nAs vagas são limitadas. A inscrição é pelo Instagram do Titans.',
  '2026-11-09', null, null, null,
  'https://www.instagram.com/p/DfiGjwvmz4B/', true, 'Importado do Instagram'
),
(
  'titans-teens',
  'Chegou o Titans Teens',
  'A turma de vôlei do Titans para jovens de 12 a 15 anos, com treino acompanhado pelo professor Fagner Frutuoso.',
  E'O Titans Teens é a turma de vôlei para jovens de 12 a 15 anos, com treino planejado e acompanhado pelo professor Fagner Frutuoso.\n\nNa quadra a turma aprende os fundamentos, joga em equipe e faz amizades. Lá dentro ninguém joga sozinho.\n\nA turma tem lista de espera. Quem quiser entrar deixa o nome e a equipe chama quando abrir vaga.',
  '2026-11-07', null, null, null,
  'https://www.instagram.com/p/DfdhunkumsK/', true, 'Importado do Instagram'
),
(
  'titans-experience-no-taquaral',
  'Titans Experience: o time foi ver Vôlei Renata x Suzano',
  'Na primeira edição, os atletas do Titans foram de ônibus ao Taquaral, em Campinas, a convite do Vôlei Renata.',
  E'O Titans Experience nasceu pra levar os atletas do Titans a viver o vôlei além do treino: jogos, eventos e bastidores.\n\nNa primeira edição, em 2 de outubro, o time foi ao Taquaral, em Campinas, assistir a Vôlei Renata x Suzano, a convite do Renata. Para muita gente foi a primeira vez vendo um jogo desse nível de perto.\n\nO Titans agradece ao Vôlei Renata pela recepção. Que seja a primeira de muitas.',
  '2026-11-04', null, null, null,
  'https://www.instagram.com/p/DfUWfdvlgiR/', true, 'Importado do Instagram'
),
(
  'torneio-neon-titans',
  'Torneio Neon Titans: luz negra na quadra do Joel Job',
  'Duas noites de torneio interno, com coletes coloridos, troféus e atleta destaque no masculino e no feminino.',
  E'O primeiro Torneio Neon Titans foi um evento interno, só com atletas do time: luz negra, coletes coloridos e muito vôlei.\n\nO masculino jogou na quinta, 29 de outubro, e o feminino na sexta, 30 de outubro, das 19h às 22h. Teve premiação para 1º, 2º e 3º lugar, com troféus e medalhas, e o troféu especial de atleta destaque: Ricardo no masculino e Karina no feminino.\n\nA organização foi do professor Fagner Frutuoso. Foi o primeiro de muitos eventos do Titans.',
  '2026-10-31', null, null, null,
  'https://www.instagram.com/reel/DfLaqcfOKRf/', true, 'Importado do Instagram'
),
(
  'outubro-rosa',
  'Outubro Rosa: homenagem às atletas do Titans',
  'A associação homenageou as turmas femininas e reforçou o recado de prevenção ao câncer de mama.',
  E'Neste Outubro Rosa, a Associação Esportiva Titans Araras fez uma homenagem às atletas das turmas femininas.\n\nNa ocasião, o presidente do projeto, Alexandre Aprígio, deixou uma mensagem de reconhecimento e de incentivo à prevenção.\n\nO recado é simples: cuide-se e faça seus exames. Diante de qualquer alteração nas mamas, procure uma Unidade Básica de Saúde.',
  '2026-10-27', null, null, null,
  'https://www.instagram.com/reel/DfAWjs0A8Be/', true, 'Importado do Instagram'
),
(
  'outubro-de-amistosos',
  'Outubro de amistosos: Mandic, Fúria, Sayão e Servidores Públicos',
  'O Titans jogou quatro amistosos em outubro, em casa e fora, com o feminino e o masculino.',
  E'Outubro foi mês de jogo. O Titans enfrentou a Mandic, recebeu os Servidores Públicos, dividiu a quadra com o Fúria e jogou na casa do Sayão, com as meninas e os meninos.\n\nMais do que amistosos, foram chances de pôr em prática o que o time treina e de sentir aquele friozinho bom de jogo.\n\nO Titans agradece a cada equipe pelo convite e pela presença, e aos patrocinadores, que tornam cada jogo possível.',
  '2026-10-22', null, null, null,
  'https://www.instagram.com/p/DezCoPblos9/', true, 'Importado do Instagram'
),
(
  'mini-torneio-dia-das-criancas',
  '1º Mini Torneio Titans, especial Dia das Crianças',
  'Uma tarde de vôlei, diversão e integração entre os atletas do time.',
  E'Quem disse que adulto não pode comemorar o Dia das Crianças fazendo o que ama?\n\nO 1º Mini Torneio Titans reuniu os atletas do time numa tarde de vôlei, competição e muita integração. Parabéns a todas as equipes pelo empenho.\n\nFotos de Prisma Frame e Bia Debianca.',
  '2026-10-15', null, null, null,
  'https://www.instagram.com/p/Degw6RwlpYa/', true, 'Importado do Instagram'
),
(
  'masculino-30-fecha-o-campeonato',
  'Masculino 30+ fecha o campeonato com a bandeira erguida',
  'O apito final soou, mas a história do Titans está só no começo.',
  E'O Masculino 30+ do Titans fechou o campeonato com a bandeira erguida e já pensa no próximo.\n\nFoi dia de colocar em jogo tudo o que o time construiu junto: força, entrega, experiência e união.\n\nO apito final soou, mas a história do Titans está só no começo.',
  '2026-09-27', '2026-10/4dc012e9-d563-468b-b465-25957c622595.webp', 1200, 1600,
  'https://www.instagram.com/p/Dd0CPiQOCIf/', true, 'Importado do Instagram'
),
(
  'o-trofeu-veio-pra-casa',
  'O troféu veio pra casa: Titans 3 x 2 MANDIC',
  'O feminino venceu a MANDIC por 3 sets a 2 e voltou pra casa com o troféu.',
  E'O feminino do Titans venceu a MANDIC por 3 sets a 2 e voltou pra casa com o troféu.\n\nFoi jogo de acreditar até o fim, de lutar por cada ponto e de se apoiar nos momentos difíceis.\n\nO resultado de um trabalho que começou há poucos meses.',
  '2026-09-24', '2026-10/a3daccad-3b24-445d-b62e-f6a038764857.webp', 1050, 1400,
  'https://www.instagram.com/p/Ddr6Zo2lsaJ/', true, 'Importado do Instagram'
),
(
  -- fica como rascunho: as idades do post (24 e 17) não batem com as turmas do site (30+ e 18+)
  'vagas-abertas-no-feminino',
  'Vagas abertas nas turmas femininas',
  'Sexta às 19h e sábado das 14h às 16h, com o professor Fagner Frutuoso.',
  E'O Titans está com vagas abertas em duas turmas femininas.\n\nSexta-feira, às 19h, a partir de 24 anos. Sábado, das 14h às 16h, a partir de 17 anos.\n\nOs treinos são planejados por nível, com o professor Fagner Frutuoso. As vagas são limitadas: agende sua aula experimental.',
  '2026-11-02', null, null, null,
  'https://www.instagram.com/reel/DfPgEn0xNNh/', false, 'Importado do Instagram'
)
on conflict (slug) do nothing;
