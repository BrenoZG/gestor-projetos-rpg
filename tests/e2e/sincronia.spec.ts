import AxeBuilder from '@axe-core/playwright';
import type { APIRequestContext, Page } from '@playwright/test';

import { expect, nomeUnico, test } from './apoio/fixtures';

/** Critérios WCAG verificados automaticamente (o axe cobre só uma parte da WCAG). */
const NIVEIS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const FORMATO_CHAVE = /^pts_[A-Za-z0-9_-]{43}$/;
const CHAVE_INEXISTENTE = `pts_${'z'.repeat(43)}`;
const LARGURA_ESTREITA = 360;

async function semViolacoes(pagina: Page, tela: string): Promise<void> {
  const resultado = await new AxeBuilder({ page: pagina }).withTags(NIVEIS_WCAG).analyze();
  const resumo = resultado.violations.map((v) => `${v.id}: ${v.nodes.length} nó(s) — ${v.help}`);
  expect(resumo, `violações de acessibilidade em ${tela}`).toEqual([]);
}

/** Mede a tela na largura estreita e devolve a janela ao tamanho de desktop. */
async function semRolagemHorizontal(pagina: Page, tela: string): Promise<void> {
  await pagina.setViewportSize({ width: LARGURA_ESTREITA, height: 800 });
  const transborda = await pagina.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(transborda, `${tela} não pode rolar na horizontal a ${LARGURA_ESTREITA} px`).toBe(false);
  await pagina.setViewportSize({ width: 1280, height: 800 });
}

async function enviarLote(requisicao: APIRequestContext, chave: string, lote: object): Promise<number> {
  const resposta = await requisicao.post('/api/sincronizar', {
    headers: { Authorization: `Bearer ${chave}` },
    data: lote,
  });
  return resposta.status();
}

/** Lote mínimo no formato que o `uv run sincronizar` do DevNine Agent monta. */
function loteDeTeste(pasta: string, agente: string) {
  const fim = new Date();
  const inicio = new Date(fim.getTime() - 30 * 60 * 1000);
  return {
    projetos: [
      {
        pasta,
        mapa_atualizado: fim.toISOString().slice(0, 10),
        agora: ['Testando a sincronia'],
        proximos: ['Conferir o painel'],
        pendencias: [],
        branch: 'sincronia',
        prs: [{ numero: 7, titulo: 'Sincronia do PC' }],
        ci: 'success',
      },
    ],
    sessoes: [
      {
        sessao: `e2e-${Date.now().toString(36)}`,
        pasta,
        inicio: inicio.toISOString(),
        fim: fim.toISOString(),
        duracao_s: 1800,
        custo_usd: 1.5,
        modelos: ['claude-sonnet-5-5'],
        concluiu: true,
      },
    ],
    agentes: [{ nome: agente, descricao: 'Agente do teste E2E', modelo: 'sonnet', esforco: 'low' }],
    registros: [
      { pasta, tipo: 'decisao', data: fim.toISOString().slice(0, 10), texto: 'Decisão vinda do PC' },
    ],
  };
}

// Movimento reduzido: o axe mede contraste no estado final, não no meio de uma animação de entrada.
test.use({ reducedMotion: 'reduce' });

// Em série: o primeiro teste precisa do usuário sem nada sincronizado (o setup limpa).
test.describe.serial('Sincronia com o PC (RF-35 a RF-39)', () => {
  test('sem envio: aviso no Hoje e telas vazias', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('O PC ainda não sincronizou.')).toBeVisible();
    await semViolacoes(page, 'Hoje sem sincronia');

    await page.goto('/agentes');
    await expect(page.getByRole('heading', { level: 1, name: 'Agentes' })).toBeVisible();
    await expect(page.getByText('aparecem depois da primeira sincronia do PC')).toBeVisible();
    // A equipe aparece mesmo sem sincronia (RF-41): 5 prontos e 1 em estudo.
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(6);
    await expect(page.getByRole('listitem').filter({ hasText: 'Hacker ético' })).toContainText('Em estudo');
    await semViolacoes(page, 'Agentes vazia');

    await page.goto('/sessoes');
    await expect(page.getByRole('heading', { level: 1, name: 'Sessões' })).toBeVisible();
    await expect(page.getByText(/Nenhuma sessão nos últimos/)).toBeVisible();
    await semViolacoes(page, 'Sessões vazia');

    await page.goto('/configuracoes');
    await expect(page.getByText('Nenhuma chave ativa: o PC não consegue enviar.')).toBeVisible();
  });

  test('chave gerada recebe o lote, as telas mostram e a chave revogada é recusada', async ({
    page,
    request,
  }) => {
    const pasta = nomeUnico('Pasta do PC');
    const agente = nomeUnico('agente-e2e').replaceAll(' ', '-');

    await page.goto('/configuracoes');
    await page.getByRole('button', { name: 'Gerar chave', exact: true }).click();
    const campo = page.getByRole('textbox', { name: 'Sua chave nova (aparece só agora)' });
    await expect(campo).toHaveValue(FORMATO_CHAVE);
    const chave = await campo.inputValue();
    await semViolacoes(page, 'Configurações com a chave à mostra');

    expect(await enviarLote(request, CHAVE_INEXISTENTE, loteDeTeste(pasta, agente))).toBe(401);
    expect(await enviarLote(request, chave, { campo_estranho: true })).toBe(400);
    expect(await enviarLote(request, chave, loteDeTeste(pasta, agente))).toBe(200);

    await page.goto('/');
    await expect(page.getByText(/Última sincronia com o PC:/)).toBeVisible();
    await expect(page.getByText('O PC ainda não sincronizou.')).toHaveCount(0);

    await page.goto('/agentes');
    await expect(page.getByRole('heading', { level: 2, name: agente })).toBeVisible();
    const cartao = page.getByRole('listitem').filter({ hasText: agente });
    await expect(cartao).toContainText('Modelosonnet');
    await expect(cartao).toContainText('Esforçolow');
    await semViolacoes(page, 'Agentes');
    await semRolagemHorizontal(page, 'Agentes');

    await page.goto('/sessoes');
    await expect(page.getByRole('row', { name: `${pasta} 1 30 min US$ 1,50` })).toBeVisible();
    await semViolacoes(page, 'Sessões');

    await semRolagemHorizontal(page, 'Sessões');

    // O projeto nasce da pasta (RF-36): o detalhe mostra o bloco "No PC".
    await page.goto('/projetos');
    await page.getByRole('link', { name: pasta }).first().click();
    await expect(page.getByRole('heading', { level: 3, name: 'No PC' })).toBeVisible();
    await expect(page.getByText('Testando a sincronia')).toBeVisible();
    await expect(page.getByText('Decisão vinda do PC')).toBeVisible();
    await expect(page.getByText('#7 Sincronia do PC')).toBeVisible();
    await semViolacoes(page, 'detalhe com No PC');

    await page.goto('/configuracoes');
    await page.getByRole('button', { name: 'Revogar chave' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Revogar', exact: true }).click();
    await expect(page.getByText('Chave revogada. O próximo envio do PC será recusado.')).toBeVisible();

    expect(await enviarLote(request, chave, loteDeTeste(pasta, agente))).toBe(401);
  });
});
