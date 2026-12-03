import { describe, expect, it } from 'vitest';

import { mensagemDoErroDoCliente, validarFormularioCliente } from '@/acoes/clientes-validacao';

const VALIDO = {
  nome: '  Loja da Ana ',
  empresa: ' Ana Acessórios ME ',
  contato: ' ana@exemplo.com ',
  observacoes: ' Prefere WhatsApp. ',
};

function erroDe(campo: string, valor: unknown): string | undefined {
  const resultado = validarFormularioCliente({ ...VALIDO, [campo]: valor });
  return resultado.ok ? undefined : resultado.erros[campo as keyof typeof resultado.erros];
}

describe('validarFormularioCliente', () => {
  it('aceita um cliente válido e devolve os dados limpos', () => {
    expect(validarFormularioCliente(VALIDO)).toEqual({
      ok: true,
      dados: {
        nome: 'Loja da Ana',
        empresa: 'Ana Acessórios ME',
        contato: 'ana@exemplo.com',
        observacoes: 'Prefere WhatsApp.',
      },
    });
  });

  it('só o nome é obrigatório: opcionais vazios viram null', () => {
    expect(validarFormularioCliente({ nome: 'Ana', empresa: '  ', contato: '', observacoes: null })).toEqual({
      ok: true,
      dados: { nome: 'Ana', empresa: null, contato: null, observacoes: null },
    });
  });

  it.each(['', ' A ', undefined, 'x'.repeat(121)])('recusa o nome %j', (nome) => {
    expect(erroDe('nome', nome)).toBe('O nome precisa ter de 2 a 120 caracteres.');
  });

  it('aceita o nome nas fronteiras', () => {
    expect(erroDe('nome', 'Ab')).toBeUndefined();
    expect(erroDe('nome', 'x'.repeat(120))).toBeUndefined();
  });

  it.each([
    ['empresa', 'x'.repeat(121), 'A empresa aceita até 120 caracteres.'],
    ['contato', 'ab', 'O contato precisa ter de 3 a 254 caracteres.'],
    ['contato', 'x'.repeat(255), 'O contato precisa ter de 3 a 254 caracteres.'],
    ['observacoes', 'x'.repeat(1001), 'As observações aceitam até 1000 caracteres.'],
  ])('recusa %s fora do limite', (campo, valor, mensagem) => {
    expect(erroDe(campo, valor)).toBe(mensagem);
  });

  it('ignora campos que não são do cliente (POST forjado)', () => {
    const resultado = validarFormularioCliente({ ...VALIDO, user_id: 'outro', cpf: '123' });
    expect(resultado.ok && Object.keys(resultado.dados).sort()).toEqual([
      'contato',
      'empresa',
      'nome',
      'observacoes',
    ]);
  });
});

describe('mensagemDoErroDoCliente', () => {
  it('nome repetido vira erro no campo nome', () => {
    expect(mensagemDoErroDoCliente('23505')).toEqual({
      campo: 'nome',
      mensagem: 'Já existe um cliente com esse nome.',
    });
  });

  it('cliente inexistente ou de outro usuário vira aviso geral', () => {
    expect(mensagemDoErroDoCliente('P0002')).toEqual({
      campo: null,
      mensagem: 'Este cliente não existe mais.',
    });
  });

  it.each(['08006', undefined])('erro inesperado (%s) vira mensagem genérica', (codigo) => {
    expect(mensagemDoErroDoCliente(codigo).mensagem).toBe(
      'Não foi possível salvar agora. Tente de novo em instantes.',
    );
  });
});
