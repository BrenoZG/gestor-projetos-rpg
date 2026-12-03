import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';

import { cadastrarMissao, excluirMissaoAberta, expect, nomeUnico, test } from './apoio/fixtures';

const secao = (pagina: Page) => pagina.getByRole('region', { name: /^Tarefas · \d+$/ });
const historico = (pagina: Page) => secao(pagina).getByRole('list', { name: 'Tarefas do projeto' });
const item = (pagina: Page, titulo: string): Locator =>
  historico(pagina)
    .getByRole('listitem')
    .filter({ has: pagina.getByRole('heading', { level: 4, name: titulo }) });

/** Adiciona uma tarefa pelo formulário do detalhe do projeto aberto. */
async function registrar(pagina: Page, titulo: string, descricao = `O que foi feito em ${titulo}.`) {
  const formulario = secao(pagina).getByRole('form', { name: 'Nova tarefa' });
  await formulario.getByRole('textbox', { name: 'Título' }).fill(titulo);
  await formulario.getByRole('textbox', { name: 'Descrição' }).fill(descricao);
  await formulario.getByRole('button', { name: 'Adicionar tarefa' }).click();
  await expect(item(pagina, titulo)).toBeVisible();
}

test.describe('Tarefas', () => {
  test('adiciona no fim do detalhe e lista a mais recente primeiro (RF-05, RF-06, RF-09)', async ({
    page,
  }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto com histórico'), stacks: 'Go,' });
    await expect(
      secao(page).getByText('Nenhuma tarefa neste projeto ainda. Adicione a primeira acima.'),
    ).toBeVisible();

    await registrar(page, 'Primeira atualização', 'Linha 1\nLinha 2');
    await registrar(page, 'Segunda atualização');
    const formulario = secao(page).getByRole('form', { name: 'Nova tarefa' });
    await expect(formulario.getByRole('textbox', { name: 'Título' }), 'o formulário se limpa').toHaveValue(
      '',
    );

    await expect(historico(page).getByRole('heading', { level: 4 })).toHaveText([
      'Segunda atualização',
      'Primeira atualização',
    ]);
    await expect(secao(page).getByRole('heading', { level: 3 })).toContainText('Tarefas · 2');
    await expect(item(page, 'Primeira atualização'), 'quebras de linha preservadas').toContainText(
      'Linha 1\nLinha 2',
    );

    const ordem = await page.evaluate(() => {
      const posicao = (rotulo: string) =>
        [...document.querySelectorAll('dt, h3, a, button')].findIndex(
          (el) => el.textContent?.trim() === rotulo,
        );
      return {
        datas: posicao('Conclusão'),
        atualizacoes: posicao('Tarefas · 2'),
        editar: posicao('Editar projeto'),
      };
    });
    expect(ordem.atualizacoes, 'depois dos dados do projeto').toBeGreaterThan(ordem.datas);
    expect(ordem.editar, 'antes de Editar e Excluir').toBeGreaterThan(ordem.atualizacoes);

    await page.reload();
    await expect(item(page, 'Segunda atualização'), 'gravado no banco').toBeVisible();
    await excluirMissaoAberta(page);
  });

  test('tarefa com prazo vencido aparece em Atrasados na tela Hoje (RF-31, RF-33, RN-23)', async ({
    page,
  }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto com prazo'), stacks: 'Go,' });
    const urlMissao = page.url();
    const titulo = nomeUnico('Tarefa atrasada');
    const formulario = secao(page).getByRole('form', { name: 'Nova tarefa' });
    await formulario.getByRole('textbox', { name: 'Título' }).fill(titulo);
    await formulario.getByRole('textbox', { name: 'Descrição' }).fill('Prazo no passado.');
    await formulario.getByRole('combobox', { name: 'Prioridade' }).selectOption({ label: 'Alta' });
    await formulario.getByLabel(/^Prazo/).fill('2020-01-15');
    await formulario.getByRole('button', { name: 'Adicionar tarefa' }).click();
    await expect(item(page, titulo)).toContainText('Alta');

    await page.goto('/');
    const atrasados = page.getByRole('region', { name: /^Atrasados/ });
    await expect(atrasados.getByRole('link', { name: titulo })).toBeVisible();

    await page.goto(urlMissao);
    await item(page, titulo).getByRole('group').getByRole('button', { name: 'Concluído' }).click();
    await expect(item(page, titulo).getByRole('button', { name: 'Concluído' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.goto('/');
    await expect(page.getByRole('link', { name: titulo }), 'tarefa concluída sai de Hoje').toHaveCount(0);

    await page.goto(urlMissao);
    await excluirMissaoAberta(page);
  });

  test('mostra os erros por campo e leva o foco ao título', async ({ page }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto com erro'), stacks: 'Go,' });
    const formulario = secao(page).getByRole('form', { name: 'Nova tarefa' });
    await formulario.getByRole('textbox', { name: 'Título' }).fill('Ab');
    await formulario.getByRole('button', { name: 'Adicionar tarefa' }).click();

    await expect(formulario.getByText('O título precisa ter de 3 a 120 caracteres.')).toBeVisible();
    await expect(formulario.getByText('Descreva a tarefa.')).toBeVisible();
    await expect(formulario.getByRole('textbox', { name: 'Título' })).toBeFocused();
    await expect(formulario.getByRole('textbox', { name: 'Título' }), 'nada se perde').toHaveValue('Ab');
    await excluirMissaoAberta(page);
  });

  test('muda o status pelos três botões, sem abrir a edição', async ({ page }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto com status'), stacks: 'Go,' });
    await registrar(page, 'Atualização com status');
    const status = item(page, 'Atualização com status').getByRole('group', {
      name: 'Status de Atualização com status',
    });
    await expect(status.getByRole('button', { name: 'Backlog' })).toHaveAttribute('aria-pressed', 'true');

    await status.getByRole('button', { name: 'Concluído' }).click();
    await expect(status.getByRole('button', { name: 'Concluído' })).toHaveAttribute('aria-pressed', 'true');
    await expect(status.getByRole('button', { name: 'Backlog' })).toHaveAttribute('aria-pressed', 'false');
    await expect(item(page, 'Atualização com status')).toContainText(/Concluída em \d{2}\/\d{2}\/\d{4}/);

    await page.reload();
    await expect(
      item(page, 'Atualização com status').getByRole('button', { name: 'Concluído' }),
      'gravado no banco',
    ).toHaveAttribute('aria-pressed', 'true');
    await excluirMissaoAberta(page);
  });

  test('edita e move a tarefa para outro projeto (RF-07, RN-01)', async ({ page }) => {
    const destino = nomeUnico('Projeto de destino');
    await cadastrarMissao(page, { nome: destino, stacks: 'Go,' });
    const urlDestino = page.url();
    await cadastrarMissao(page, { nome: nomeUnico('Projeto de origem'), stacks: 'Go,' });
    const urlOrigem = page.url();
    await registrar(page, 'Atualização viajante');

    await item(page, 'Atualização viajante')
      .getByRole('button', { name: 'Editar Atualização viajante' })
      .click();
    const edicao = item(page, 'Atualização viajante').getByRole('form', { name: 'Editar tarefa' });
    await edicao.getByRole('textbox', { name: 'Título' }).fill('Atualização que mudou de projeto');
    await edicao.getByRole('combobox', { name: 'Projeto' }).selectOption({ label: destino });
    await edicao.getByRole('button', { name: 'Salvar' }).click();

    await expect(historico(page)).toHaveCount(0);
    await expect(
      secao(page).getByText('Nenhuma tarefa neste projeto ainda. Adicione a primeira acima.'),
    ).toBeVisible();
    await page.goto(urlDestino);
    await expect(item(page, 'Atualização que mudou de projeto')).toBeVisible();

    await excluirMissaoAberta(page);
    await page.goto(urlOrigem);
    await excluirMissaoAberta(page);
  });

  test('exclui uma tarefa com confirmação (RF-08)', async ({ page }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto que perde uma'), stacks: 'Go,' });
    await registrar(page, 'Atualização descartável');

    await item(page, 'Atualização descartável')
      .getByRole('button', { name: 'Excluir Atualização descartável' })
      .click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByRole('button', { name: 'Cancelar' }), 'foco no caminho seguro').toBeFocused();
    await dialogo.getByRole('button', { name: 'Excluir tarefa' }).click();
    await expect(item(page, 'Atualização descartável')).toHaveCount(0);
    await excluirMissaoAberta(page);
  });

  test('excluir o projeto avisa quantas tarefas vão junto (RN-04)', async ({ page }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto com duas'), stacks: 'Go,' });
    await registrar(page, 'Uma');
    await registrar(page, 'Outra');

    await page.getByRole('button', { name: 'Excluir', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('2 tarefas');
    await page.keyboard.press('Escape');
    await excluirMissaoAberta(page);
  });

  test('detalhe com tarefas, edição aberta e diálogo sem violações de acessibilidade (axe)', async ({
    page,
  }) => {
    const niveis = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
    const violacoes = async () =>
      (await new AxeBuilder({ page }).withTags(niveis).analyze()).violations.map((v) => `${v.id}: ${v.help}`);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await cadastrarMissao(page, { nome: nomeUnico('Projeto auditado'), stacks: 'Go,' });
    await registrar(page, 'Atualização auditada');
    await item(page, 'Atualização auditada')
      .getByRole('group')
      .getByRole('button', { name: 'Concluído' })
      .click();
    expect(await violacoes(), 'ficha com histórico').toEqual([]);

    await item(page, 'Atualização auditada')
      .getByRole('button', { name: 'Editar Atualização auditada' })
      .click();
    expect(await violacoes(), 'edição aberta').toEqual([]);
    await item(page, 'Atualização auditada').getByRole('button', { name: 'Cancelar' }).click();

    await item(page, 'Atualização auditada')
      .getByRole('button', { name: 'Excluir Atualização auditada' })
      .click();
    expect(await violacoes(), 'diálogo de exclusão').toEqual([]);
    await page.keyboard.press('Escape');
    await excluirMissaoAberta(page);
  });
});
