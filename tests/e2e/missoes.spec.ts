import {
  cadastrarMissao,
  coluna,
  excluirMissaoAberta,
  expect,
  nomeUnico,
  opcaoDeEstilo,
  test,
} from './apoio/fixtures';

test.describe('Projetos', () => {
  test('cadastra, muda a fase e exclui um projeto (RF-01 a RF-04, RF-30)', async ({ page }) => {
    const nome = nomeUnico('Projeto do fluxo');

    await page.goto('/projetos');
    await expect(page.getByRole('heading', { level: 1, name: 'Projetos' })).toBeVisible();
    await page.getByRole('link', { name: /Novo projeto/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Novo projeto' })).toBeVisible();
    await page.getByRole('textbox', { name: 'Nome' }).fill(nome);
    await page.getByRole('textbox', { name: 'Descrição' }).fill('Prova do fluxo completo.');
    const stacks = page.getByRole('combobox', { name: 'Stacks' });
    await stacks.fill('Next.js');
    await stacks.press('Enter');
    await expect(page, 'Enter nas stacks não envia o formulário').toHaveURL(/\/missoes\/nova$/);
    await stacks.fill('next.js ');
    await stacks.press('Enter');
    await stacks.fill('Supabase');
    await stacks.press('Enter');
    await expect(page.getByRole('button', { name: /^Remover / }), 'repetida vira uma só (RN-05)').toHaveCount(
      2,
    );
    await opcaoDeEstilo(page, 'Hexagonal / Clean').check();
    for (const capacidade of ['Autenticação', 'Banco de dados', 'CI/CD e deploy']) {
      await page.getByRole('checkbox', { name: capacidade }).check();
    }
    await page
      .getByRole('textbox', { name: 'Estrutura e arquitetura' })
      .fill('Camadas: domínio, dados e telas.');
    await page.getByRole('combobox', { name: 'Prioridade' }).selectOption({ label: 'Alta' });
    await page.getByRole('combobox', { name: 'Fase inicial' }).selectOption({ label: 'Desenho' });

    await page.getByRole('button', { name: 'Criar projeto' }).click();
    await expect(page).toHaveURL(/\/missoes\/[0-9a-f-]{36}$/);
    const urlMissao = page.url();
    await expect(page.getByRole('heading', { level: 2, name: nome })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Fase' })).toHaveValue('desenho');
    await expect(page.getByText('Autenticação, Banco de dados, CI/CD e deploy')).toBeVisible();

    await page.goto('/projetos');
    const cartao = coluna(page, 'Desenho')
      .getByRole('listitem')
      .filter({ has: page.getByRole('link', { name: new RegExp(nome) }) });
    await expect(cartao).toBeVisible();
    await expect(cartao).toContainText('Alta');

    await page.goto(`${urlMissao}/editar`);
    await expect(page.getByRole('heading', { level: 1, name: 'Editar projeto' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Nome' })).toHaveValue(nome);
    await expect(
      page.getByRole('combobox', { name: 'Fase inicial' }),
      'a edição não muda a fase',
    ).toHaveCount(0);

    await page.goto(urlMissao);
    await page.getByRole('combobox', { name: 'Fase' }).selectOption({ label: 'Desenvolvimento' });
    await expect(page.getByRole('status').filter({ hasText: `${nome}: Desenvolvimento.` })).toBeAttached();
    await page.reload();
    await expect(page.getByRole('combobox', { name: 'Fase' }), 'continua ao recarregar').toHaveValue(
      'desenvolvimento',
    );
    const mudouEm = page.locator('dt', { hasText: 'Fase mudou em' }).locator('xpath=following-sibling::dd');
    await expect(mudouEm, 'data da fase gravada (RN-20)').toHaveText(/\d{2}\/\d{2}\/\d{4}/);

    await page.goto('/projetos');
    await expect(coluna(page, 'Desenvolvimento').getByRole('link', { name: new RegExp(nome) })).toBeVisible();

    await page.goto(urlMissao);
    await page.getByRole('button', { name: 'Excluir', exact: true }).click();
    const dialogo = page.getByRole('dialog');
    await expect(
      dialogo.getByRole('button', { name: 'Cancelar' }),
      'foco começa no caminho seguro',
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialogo).toBeHidden();
    await excluirMissaoAberta(page);
    await expect(page.getByRole('link', { name: new RegExp(nome) })).toHaveCount(0);
  });

  test('fixa em Hoje e esconde o botão quando o projeto termina (RF-34, RN-21)', async ({ page }) => {
    const nome = nomeUnico('Projeto em foco');
    await cadastrarMissao(page, { nome, stacks: 'Go,' });
    const urlMissao = page.url();

    const fixar = page.getByRole('button', { name: `Fixar em Hoje: ${nome}` });
    await expect(fixar).toHaveAttribute('aria-pressed', 'false');
    // O botão é otimista: fica pressionado antes de a Server Action responder.
    // Sem esperar a resposta, o goto seguinte cancela o envio e nada é fixado.
    const gravou = page.waitForResponse(
      (resposta) => resposta.request().method() === 'POST' && 'next-action' in resposta.request().headers(),
    );
    await fixar.click();
    await gravou;
    await expect(fixar).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/');
    const foco = page.locator('section', { has: page.getByRole('heading', { name: /Foco do dia/ }) });
    await expect(foco.getByRole('link', { name: nome })).toBeVisible();

    await page.goto(urlMissao);
    await page.getByRole('combobox', { name: 'Fase' }).selectOption({ label: 'Em produção' });
    await expect(page.getByRole('status').filter({ hasText: `${nome}: Em produção.` })).toBeAttached();
    await page.reload();
    await expect(page.getByRole('button', { name: `Fixar em Hoje: ${nome}` })).toHaveCount(0);
    await page.goto('/');
    await expect(page.getByRole('link', { name: nome }), 'projeto terminado sai de Hoje').toHaveCount(0);

    await page.goto(urlMissao);
    await excluirMissaoAberta(page);
  });

  test('mostra os erros por campo e leva o foco ao primeiro', async ({ page }) => {
    await page.goto('/missoes/nova');
    await page.getByRole('button', { name: 'Criar projeto' }).click();

    const campoNome = page.getByRole('textbox', { name: 'Nome' });
    await expect(page.getByText('O nome precisa ter de 3 a 80 caracteres.')).toBeVisible();
    await expect(campoNome).toBeFocused();
    await expect(campoNome).toHaveAttribute('aria-invalid', 'true');
    for (const mensagem of [
      'A descrição é obrigatória.',
      'Adicione de 1 a 20 stacks.',
      'Escolha o estilo arquitetural do projeto.',
      'Descreva a estrutura e a arquitetura do projeto.',
    ]) {
      await expect(page.getByText(mensagem)).toBeVisible();
    }
  });

  test('barra nome repetido sem perder o que foi digitado', async ({ page }) => {
    const nome = nomeUnico('Projeto original');
    await cadastrarMissao(page, { nome, stacks: 'Go,' });
    const urlOriginal = page.url();

    await page.goto('/missoes/nova');
    await page.getByRole('textbox', { name: 'Nome' }).fill(`  ${nome.toUpperCase()} `);
    await page.getByRole('textbox', { name: 'Descrição' }).fill('Duplicada.');
    await page.getByRole('combobox', { name: 'Stacks' }).fill('Go');
    await opcaoDeEstilo(page, 'Script ou automação').check();
    await page.getByRole('textbox', { name: 'Estrutura e arquitetura' }).fill('Um script.');
    await page.getByRole('button', { name: 'Criar projeto' }).click();

    await expect(page.getByText('Já existe um projeto com esse nome. Escolha outro.')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Descrição' })).toHaveValue('Duplicada.');

    await page.goto(urlOriginal);
    await excluirMissaoAberta(page);
  });

  test('lista de stacks colada vira chips sem cortar nada', async ({ page }) => {
    await page.goto('/missoes/nova');
    const stacks = page.getByRole('combobox', { name: 'Stacks' });
    await stacks.fill('Next.js,Supabase,Tailwind,Playwright,Vitest,Go');

    await expect(page.getByRole('button', { name: /^Remover / })).toHaveCount(5);
    await expect(page.getByRole('button', { name: 'Remover Vitest' })).toBeVisible();
    await expect(stacks, 'o pedaço depois da última vírgula fica no campo').toHaveValue('Go');
  });

  test('stack digitada sem Enter vai no envio, sem a vírgula', async ({ page }) => {
    await cadastrarMissao(page, { nome: nomeUnico('Projeto com rascunho'), stacks: 'Rascunho pendente' });
    await expect(page.getByText('Rascunho pendente', { exact: true })).toBeVisible();
    await excluirMissaoAberta(page);
  });

  for (const caminho of ['/missoes/00000000-0000-4000-8000-000000000000', '/missoes/nao-e-uuid']) {
    test(`id inexistente ou malformado mostra a página 404 (${caminho})`, async ({ page }) => {
      await page.goto(caminho);
      await expect(page.getByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeVisible();
    });
  }

  test('no celular (360 px), Quadro, cadastro e detalhe não rolam na horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const semRolagemHorizontal = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

    await cadastrarMissao(page, {
      nome: nomeUnico('Projeto com um nome bem comprido para o celular'),
      stacks: 'Uma stack com nome bem comprido,Outra,',
    });
    expect(await semRolagemHorizontal(), 'detalhe').toBe(true);
    const urlMissao = page.url();

    await page.goto('/missoes/nova');
    expect(await semRolagemHorizontal(), 'cadastro').toBe(true);
    await page.goto('/projetos');
    await expect(page.getByRole('heading', { level: 2, name: 'Ideia' })).toBeVisible();
    expect(await semRolagemHorizontal(), 'Quadro').toBe(true);

    await page.goto(urlMissao);
    await excluirMissaoAberta(page);
  });
});
