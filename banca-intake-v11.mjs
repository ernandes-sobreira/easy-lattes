// Leitura local de atas e declarações de banca (modelo SIGAA e textos equivalentes).
// Só devolve o que está escrito no documento. Campo não encontrado fica vazio.

const flat = s => String(s || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const tidy = s => flat(s).replace(/^["“”'«\s:–-]+|["“”'»\s.,;:–-]+$/g, '').trim();

// Cabeçalho e rodapé que o navegador acrescenta ao imprimir uma página em PDF.
const PRINT_NOISE = [
  /^\d{1,2}\/\d{1,2}\/\d{4},?\s+\d{1,2}:\d{2}\b.*$/,
  /^https?:\/\/\S+(?:\s+\d+\/\d+)?$/i,
  /^\d+\/\d+$/,
  /^SIGAA\s*\|.*$/i,
  /^Emitido em \d{1,2}\/\d{1,2}\/\d{4}.*$/i
];

export function stripPrintNoise(text) {
  return String(text || '').split(/\r?\n/)
    .filter(line => { const t = line.trim(); return !PRINT_NOISE.some(p => p.test(t)); })
    .join('\n');
}

export const BANCA_KINDS = {
  q_mestrado: 'Qualificação de mestrado',
  q_doutorado: 'Qualificação de doutorado',
  mestrado: 'Dissertação de mestrado',
  doutorado: 'Tese de doutorado',
  tcc: 'Trabalho de conclusão de curso de graduação',
  especializacao: 'Monografia de especialização'
};

export function bancaKind(sentence) {
  const s = fold(sentence);
  const mestrado = /mestrad|dissertac/.test(s), doutorado = /doutorad|\btese\b/.test(s);
  if (/qualificac/.test(s)) {
    if (doutorado && !mestrado) return 'q_doutorado';
    if (mestrado && !doutorado) return 'q_mestrado';
    return '';
  }
  if (doutorado && !mestrado) return 'doutorado';
  if (mestrado && !doutorado) return 'mestrado';
  if (/trabalho de conclusao de curso|\btcc\b/.test(s)) return 'tcc';
  if (/especializac/.test(s)) return 'especializacao';
  return '';
}

export function isBancaText(text) {
  const s = fold(flat(text).slice(0, 7000));
  return /comissao examinadora|banca examinadora|membros da banca|\bbanca de\b|ata d[ae] (?:defesa|qualificacao|exame)/.test(s)
    && /intitulad|sob o titulo|com o titulo|titulo\s*:/.test(s);
}

export function extractBanca(rawText) {
  const text = flat(stripPrintNoise(rawText));
  if (!isBancaText(text)) return null;

  const titleMatch = text.match(/(?:intitulad[oa]s?|sob o t[ií]tulo|com o t[ií]tulo)\s*:?\s*(.{5,600}?)\s*(?:,?\s+n[oa]\s+PROGRAMA\b|,?\s+d[oa]\s+PROGRAMA\b|,?\s+n[oa]\s+curso\b|,?\s+d[oa]\s+curso\b|,?\s+junto a[o]?\b|,?\s+em sess[aã]o\b|,?\s+realizad[oa]\b|["”]\s*[.,]|$)/i);
  const title = tidy(titleMatch?.[1]);
  if (!title) return null;

  const before = text.slice(0, titleMatch.index);
  const personMatch = before.match(/(?:p[oó]s-graduand[oa]|mestrand[oa]|doutorand[oa]|discente|candidat[oa]|acad[eê]mic[oa]|alun[oa])(?:\s*\(a\))?\s*:?\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’. -]{3,110}?)\s*,?\s*$/i);
  const person = tidy(personMatch?.[1]);

  // O tipo vem só da frase que descreve a banca, nunca do nome do programa.
  const sentenceStart = Math.max(before.search(/comiss[aã]o examinadora|banca examinadora|\bbanca de\b|ata d[ae]\b/i), 0);
  const kind = bancaKind(before.slice(sentenceStart));

  const after = text.slice(titleMatch.index + titleMatch[0].length - (titleMatch[0].match(/,?\s+(?:n[oa]|d[oa])\s+(?:PROGRAMA|curso)\b$/i)?.[0].length || 0));
  const placeMatch = after.match(/^,?\s*(?:n[oa]|d[oa])\s+(?:PROGRAMA DE\s+)?((?:PROGRAMA|CURSO)\b.{3,220}?)\s+d[ao]\s+((?:UNIVERSIDADE|INSTITUTO|FUNDA[CÇ][AÃ]O|CENTRO|FACULDADE|ESCOLA)\b.{3,200}?)\s*(?:,|\.|\s+em sess[aã]o\b|\s+realizad[oa]\b|$)/i);
  const program = tidy(placeMatch?.[1]);
  const institution = tidy(placeMatch?.[2]);

  const dateMatch = text.match(/(?:realizad[oa]|ocorrid[oa])\s+(?:n?o\s+dia|em)\s+(\d{1,2})\s+de\s+([A-Za-zçÇ]+)\s+de\s+((?:19|20)\d{2})/i)
    || text.match(/\bdia\s+(\d{1,2})\s+de\s+([A-Za-zçÇ]+)\s+de\s+((?:19|20)\d{2})/i);
  const year = dateMatch?.[3] || '';
  const sessionDate = dateMatch ? `${dateMatch[1]} de ${dateMatch[2]} de ${dateMatch[3]}` : '';

  return { title, person, year, institution, program, kind, kindLabel: BANCA_KINDS[kind] || '', sessionDate };
}
