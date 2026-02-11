// src/utils/parsePremExt.js
function parsePremExt(text) {
  if (!text || typeof text !== "string") return [];

  const normalized = text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, "\n");

  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // Junta linhas quebradas por competência
  const merged = [];
  let buf = "";

  const isCompetLine = (l) => /^\d{2}\/\d{4}\b/.test(l);

  // Quando entrar nesses blocos, não é mais tabela de remunerações (evita “Legenda” virar linha)
  const isLegendOrOtherBlock = (l) =>
    l.includes("Legenda de Indicadores") ||
    l.includes("Indicador Descrição") ||
    l.includes("Salários de Contribuição Consolidados por Ano Civil") ||
    /^Ano\s+Jan\s+Fev\s+Mar\b/.test(l) ||
    /^INSS\b/.test(l) ||
    /^CNIS\b/.test(l) ||
    /^Extrato Previdenciário\b/.test(l);

  for (const l of lines) {
    // corta quando entra na legenda / outras seções
    if (isLegendOrOtherBlock(l)) {
      if (buf) merged.push(buf);
      buf = "";
      continue;
    }

    // ignora cabeçalhos/rodapés comuns
    if (
      l.startsWith("Competência ") ||
      l.startsWith("Remunerações") ||
      l.startsWith("O INSS poderá") ||
      l.startsWith("Página ")
    ) {
      continue;
    }

    if (isCompetLine(l)) {
      if (buf) merged.push(buf);
      buf = l;
    } else if (buf) {
      buf += " " + l;
    }
  }
  if (buf) merged.push(buf);


  const out = [];

  const CNPJ_RE = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g;
  const MONEY_RE = /\b\d{1,3}(?:\.\d{3})*,\d{2}\b/;
  const IND_RE = /\b[A-Z]{2,}(?:-[A-Z0-9]+)+\b/g;

  for (const row of merged) {
    if (!/\bPREM-EXT\b/.test(row)) continue;

    // remuneração (OBRIGATÓRIO)
    const moneyMatch = row.match(MONEY_RE);
    if (!moneyMatch) continue;

    const remuneracao = moneyMatch[0];

    // indicadores (OBRIGATÓRIO)
    const indMatches = row.match(IND_RE) || [];
    const indicadores = indMatches.join(" ");
    if (!/\bPREM-EXT\b/.test(indicadores)) continue;

    // competência (opcional)
    const competenciaMatch = row.match(/^(\d{2}\/\d{4})\b/);
    const competencia = competenciaMatch ? competenciaMatch[1] : "";

    // CNPJs (opcional)
    const cnpjs = row.match(CNPJ_RE) || [];
    const estabelecimentoContrat = cnpjs[0] || "";
    const tomador = cnpjs[1] || "";

    // Forma de prestação (opcional)
    let formaPrestacaoServico = "";

    // tenta extrair texto entre remuneração e indicador
    const moneyIdx = row.indexOf(remuneracao);
    if (moneyIdx >= 0) {
      const afterMoney = row.slice(moneyIdx + remuneracao.length);

      const firstInd = afterMoney.match(IND_RE)?.[0];
      if (firstInd) {
        formaPrestacaoServico = afterMoney
          .split(firstInd)[0]
          .replace(/\bPREM-EXT\b/g, "")
          .trim();
      }
    }

    out.push({
      competencia,
      estabelecimentoContrat,
      tomador,
      formaPrestacaoServico,
      remuneracao,
      indicadores: indicadores || "PREM-EXT",
    });
  }

  return out;
}

module.exports = { parsePremExt };
