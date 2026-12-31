-- Ordem dos registros da sincronia (RF-40): as linhas de um lote recebem a mesma
-- `recebido_em`, e as do mesmo dia apareciam em ordem arbitrária no detalhe do
-- Projeto. `ordem` guarda a posição de chegada, que é a ordem do arquivo no PC.
--
-- Só expande (operacao.md §4): a 2.2 no ar não lê a coluna, e `receber_sincronia`
-- a preenche sozinha. As linhas que já existem são numeradas na ordem física da
-- tabela, que só recebe inserções: é a ordem em que chegaram.
-- `exportar_dados()` passa a trazer a coluna (versao_formato 4 do arquivo).
--
-- Reversão (à mão, por migration nova, depois de voltar o app):
--   alter table public.sinc_registros drop column ordem;

alter table public.sinc_registros
  add column ordem bigint generated always as identity;

comment on column public.sinc_registros.ordem is 'Posição de chegada: desempata as linhas do mesmo dia. Tem buracos (reenvio repetido consome número).';
