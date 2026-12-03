import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { cadastrarMissao, excluirMissaoAberta, expect, nomeUnico, test } from './apoio/fixtures';

/** Critérios WCAG verificados automaticamente (o axe cobre só uma parte da WCAG). */
const NIVEIS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function semViolacoes(pagina: Page, tela: string): Promise<void> {
  const resultado = await new AxeBuilder({ page: pagina }).withTags(NIVEIS_WCAG).analyze();
  const resumo = resultado.violations.map((v) => `${v.id}: ${v.nodes.length} nó(s) — ${v.help}`);
  expect(resumo, `violações de acessibilidade em ${tela}`).toEqual([]);
}

// Movimento reduzido: o axe mede contraste no estado final, não no meio de uma animação de entrada.
test.use({ reducedMotion: 'reduce' });

test('telas dos projetos sem violações de acessibilidade (axe, WCAG 2.2 AA)', async ({ page }) => {
  await cadastrarMissao(page, { nome: nomeUnico('Projeto acessível'), stacks: 'Next.js,Supabase,' });
  await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
  await semViolacoes(page, 'detalhe');
  const urlMissao = page.url();

  await page.getByRole('button', { name: 'Excluir', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await semViolacoes(page, 'diálogo de exclusão');
  await page.keyboard.press('Escape');

  await page.goto(`${urlMissao}/editar`);
  await expect(page.getByRole('textbox', { name: 'Nome' })).toBeVisible();
  await semViolacoes(page, 'edição');

  await page.goto('/projetos');
  await expect(page.getByRole('heading', { level: 2, name: 'Ideia' })).toBeVisible();
  await semViolacoes(page, 'Quadro');

  await page.goto('/missoes/nova');
  await page.getByRole('button', { name: 'Criar projeto' }).click();
  await expect(page.getByText('A descrição é obrigatória.')).toBeVisible();
  await semViolacoes(page, 'cadastro com erros');

  await page.goto(urlMissao);
  await excluirMissaoAberta(page);
});

test('Hoje, Clientes e Configurações sem violações de acessibilidade (axe, WCAG 2.2 AA)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Hoje' })).toBeVisible();
  await semViolacoes(page, 'Hoje');

  await page.goto('/clientes');
  await expect(page.getByRole('heading', { level: 1, name: 'Clientes' })).toBeVisible();
  await semViolacoes(page, 'Clientes');

  await page.goto('/clientes/novo');
  await page.getByRole('button', { name: 'Cadastrar cliente' }).click();
  await expect(page.getByRole('textbox', { name: 'Nome' })).toHaveAttribute('aria-invalid', 'true');
  await semViolacoes(page, 'cadastro de cliente com erros');

  await page.goto('/configuracoes');
  await expect(page.getByRole('heading', { level: 1, name: 'Configurações' })).toBeVisible();
  await semViolacoes(page, 'Configurações');
});

test('no celular, a barra inferior leva às telas principais e marca a atual', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const barra = page.getByRole('navigation', { name: 'Principal' });
  await barra.getByRole('link', { name: 'Clientes' }).click();
  await expect(page).toHaveURL(/\/clientes$/);
  await expect(barra.getByRole('link', { name: 'Clientes' })).toHaveAttribute('aria-current', 'page');
  await barra.getByRole('link', { name: 'Mais' }).click();
  await expect(page).toHaveURL(/\/configuracoes$/);
  await expect(
    page.getByRole('link', { name: 'Gerenciar tags' }),
    'Tags fica em Configurações',
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
