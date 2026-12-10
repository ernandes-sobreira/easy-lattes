import test from 'node:test';
import assert from 'node:assert/strict';
import { extractBanca, bancaKind, stripPrintNoise } from '../banca-intake-v11.mjs';

// Texto fictício no formato das declarações de banca emitidas pelo SIGAA.
const sigaa = `Portal do
Coordenador Stricto
Universidade Federal de Exemplo
Sistema Integrado de Gestão de Atividades
Acadêmicas
Emitido em 02/03/2025 08:28
DECLARAÇÃO
Declaramos que o Prof. FULANO DE TAL, CPF 000.000.000-00, participou como
Examinador da Comissão Examinadora de QUALIFICAÇÃO de Tese de Doutorado do(a) pós-graduando(a) MARIA
DA SILVA SOUZA, intitulada:
EFEITOS DE UM TRATAMENTO FICTÍCIO SOBRE UMA VARIÁVEL DE
TESTE
no PROGRAMA DE PROGRAMA DE PÓS-GRADUAÇÃO STRICTO SENSU EM CIÊNCIAS DE TESTE - XYZ da
UNIVERSIDADE FEDERAL DE EXEMPLO , em sessão pública
realizada no dia 20 de Novembro de 2024 às 14:00.
Membros da Banca
BELTRANO (UFX - Examinador Interno) - ORIENTADOR
02/03/2025, 08:28 Sistema Integrado de Gestão de Atividades Acadêmicas
https://sigaa.exemplo.br/sigaa/stricto/banca_pos/certificado/membros_banca.jsf 1/1`;

test('declaração SIGAA de qualificação de doutorado', () => {
  const b = extractBanca(sigaa);
  assert.equal(b.title, 'EFEITOS DE UM TRATAMENTO FICTÍCIO SOBRE UMA VARIÁVEL DE TESTE');
  assert.equal(b.person, 'MARIA DA SILVA SOUZA');
  assert.equal(b.year, '2024', 'ano da sessão, não o da emissão');
  assert.equal(b.kind, 'q_doutorado');
  assert.equal(b.program, 'PROGRAMA DE PÓS-GRADUAÇÃO STRICTO SENSU EM CIÊNCIAS DE TESTE - XYZ');
  assert.equal(b.institution, 'UNIVERSIDADE FEDERAL DE EXEMPLO');
});

test('defesa de mestrado não vira qualificação', () => {
  const b = extractBanca(sigaa.replace('QUALIFICAÇÃO de Tese de Doutorado', 'DEFESA de Dissertação de Mestrado'));
  assert.equal(b.kind, 'mestrado');
});

test('tipo ambíguo fica vazio', () => {
  assert.equal(bancaKind('qualificação'), '');
  assert.equal(bancaKind('qualificação de mestrado e doutorado'), '');
});

test('rodapé de impressão é descartado', () => {
  assert.ok(!/Sistema Integrado de Gestão de Atividades Acadêmicas$/m.test(stripPrintNoise(sigaa)));
});

test('texto que não é banca devolve null', () => {
  assert.equal(extractBanca('Certificamos que Fulano participou do Congresso de Teste, com carga horária de 20 horas.'), null);
});
