import type { Page } from '@playwright/test';

import { cadastrarMissao, excluirMissaoAberta, expect, nomeUnico, test } from './apoio/fixtures';

/** Cadastra um cliente pela tela e espera o detalhe dele abrir. */
async function cadastrarCliente(
  pagina: Page,
  { nome, empresa, contato }: { nome: string; empresa?: string; contato?: string },
): Promise<void> {
  await pagina.goto('/clientes/novo');
  await pagina.getByRole('textbox', { name: 'Nome' }).fill(nome);
  if (empresa) await pagina.getByRole('textbox', { name: /^Empresa/ }).fill(empresa);
  if (contato) await pagina.getByRole('textbox', { name: /^Contato/ }).fill(contato);
  await pagina.getByRole('button', { name: 'Cadastrar cliente' }).click();
  await pagina.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
}

/** Exclui o cliente aberto no detalhe, confirmando no diálogo. */
async function excluirClienteAberto(pagina: Page): Promise<void> {
  await pagina.getByRole('button', { name: 'Excluir', exact: true }).click();
  await pagina.getByRole('dialog').getByRole('button', { name: 'Excluir cliente' }).click();
  await pagina.waitForURL('/clientes');
}

test.describe('Clientes (RF-32, RN-22)', () => {
  test('cadastra, liga a um projeto, mascara o contato na lista e exclui sem apagar o projeto', async ({
    page,
  }) => {
    const cliente = nomeUnico('Loja da Ana');
    await cadastrarCliente(page, { nome: cliente, empresa: 'Ana Modas', contato: 'ana@lojadaana.example' });
    const urlCliente = page.url();
    await expect(page.getByRole('textbox', { name: /^Contato/ }), 'inteiro no detalhe').toHaveValue(
      'ana@lojadaana.example',
    );

    const projeto = nomeUnico('Site da loja');
    await page.goto('/missoes/nova');
    await page.getByRole('combobox', { name: /^Cliente/ }).selectOption({ label: cliente });
    await page.getByRole('textbox', { name: 'Nome' }).fill(projeto);
    await page.getByRole('textbox', { name: 'Descrição' }).fill('Site para a loja.');
    await page.getByRole('combobox', { name: 'Stacks' }).fill('Next.js,');
    await page.getByRole('radio', { name: 'Monolito', exact: true }).check();
    await page.getByRole('textbox', { name: 'Estrutura e arquitetura' }).fill('Páginas estáticas.');
    await page.getByRole('button', { name: 'Criar projeto' }).click();
    await page.waitForURL(/\/missoes\/[0-9a-f-]{36}$/);
    const urlProjeto = page.url();
    await expect(page.getByText(`Cliente: ${cliente}`)).toBeVisible();

    await page.goto('/clientes');
    const cartao = page
      .getByRole('list', { name: 'Clientes' })
      .getByRole('link', { name: new RegExp(cliente) });
    await expect(cartao).toContainText('Ana Modas');
    await expect(cartao).toContainText('1 projeto');
    await expect(cartao, 'contato mascarado na lista').toContainText('a***@lojadaana.example');
    await expect(cartao).not.toContainText('ana@lojadaana.example');

    await cartao.click();
    await expect(page).toHaveURL(urlCliente);
    await expect(
      page.getByRole('region', { name: /^Projetos · 1/ }).getByRole('link', { name: projeto }),
    ).toBeVisible();

    await page.getByRole('textbox', { name: /^Empresa/ }).fill('Ana Modas Ltda');
    // O sucesso redireciona para a mesma URL: sem esperar a resposta da Server
    // Action, o reload cancela o envio e a tela volta com o valor antigo.
    const gravou = page.waitForResponse(
      (resposta) => resposta.request().method() === 'POST' && 'next-action' in resposta.request().headers(),
    );
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await gravou;
    await page.reload();
    await expect(page.getByRole('textbox', { name: /^Empresa/ }), 'edição gravada').toHaveValue(
      'Ana Modas Ltda',
    );

    await page.getByRole('button', { name: 'Excluir', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('o projeto ligado fica sem cliente');
    await page.getByRole('dialog').getByRole('button', { name: 'Excluir cliente' }).click();
    await page.waitForURL('/clientes');
    await expect(page.getByRole('link', { name: new RegExp(cliente) })).toHaveCount(0);

    await page.goto(urlProjeto);
    await expect(page.getByRole('heading', { level: 2, name: projeto }), 'o projeto continua').toBeVisible();
    await expect(page.getByText(`Cliente: ${cliente}`)).toHaveCount(0);
    await excluirMissaoAberta(page);
  });

  test('barra nome repetido e mostra o erro no campo', async ({ page }) => {
    const nome = nomeUnico('Cliente único');
    await cadastrarCliente(page, { nome });

    await page.goto('/clientes/novo');
    await page.getByRole('textbox', { name: 'Nome' }).fill(nome.toUpperCase());
    await page.getByRole('button', { name: 'Cadastrar cliente' }).click();
    await expect(page.getByText('Já existe um cliente com esse nome.')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Nome' })).toHaveAttribute('aria-invalid', 'true');

    await page.goto('/clientes');
    await page.getByRole('link', { name: new RegExp(nome) }).click();
    await excluirClienteAberto(page);
  });

  test('telefone aparece só com os últimos dígitos na lista, e a lista não rola a 360 px', async ({
    page,
  }) => {
    const nome = nomeUnico('Cliente por telefone');
    await cadastrarCliente(page, { nome, contato: '(11) 98765-4321' });

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/clientes');
    const cartao = page.getByRole('link', { name: new RegExp(nome) });
    await expect(cartao).toContainText('4321');
    await expect(cartao).not.toContainText('98765');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await cartao.click();
    await excluirClienteAberto(page);
  });

  test('projeto pode ficar sem cliente, e a tela de projeto oferece "Sem cliente"', async ({ page }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto sem cliente'), stacks: 'Go,' });
    await expect(page.getByText(/^Cliente: /)).toHaveCount(0);
    await page.goto(`${page.url()}/editar`);
    await expect(page.getByRole('combobox', { name: /^Cliente/ })).toHaveValue('');
    await page.goBack();
    await excluirMissaoAberta(page);
  });
});
