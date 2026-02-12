function parseIrecLc123(text) {
  if (!text || typeof text !== "string") return [];

  let normalized = text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, "\n");

  // ✅ Corta a partir do início da legenda (evita pegar IREC-LC123 da tabela de "Indicador Descrição")
  // Nos seus PDFs isso aparece no final do documento.
  const cutIdx1 = normalized.search(/Indicador\s+Descrição/i);
  const cutIdx2 = normalized.search(/Legenda\s+de\s+Indicadores/i);
  const cutIdx =
    cutIdx1 === -1 ? cutIdx2 : cutIdx2 === -1 ? cutIdx1 : Math.min(cutIdx1, cutIdx2);

  if (cutIdx !== -1) normalized = normalized.slice(0, cutIdx);

  // Competência MM/AAAA, mas NÃO pode ser parte de dd/MM/AAAA (ex: 11/02/2026 não conta "02/2026")
  const COMP_RE = String.raw`(?<!\d{2}\/)\b\d{2}\/\d{4}\b`;

  // Mantém sua lógica: COMP + contrib + salário + data + (qualquer coisa até próxima COMP) + IREC-LC123
  const regex = new RegExp(
    String.raw`(${COMP_RE})\s+([\d.,]+)\s+([\d.,]+)\s+(\b\d{2}\/\d{2}\/\d{4}\b)(?:(?!${COMP_RE})[\s\S])*?\bIREC-LC123\b`,
    "g"
  );

  const results = [];
  let match;

  while ((match = regex.exec(normalized)) !== null) {
    results.push({
      competencia: match[1],
      contribuicao: match[2],
      salarioContrib: match[3],
      dataPgto: match[4],
      indicador: "IREC-LC123",
    });
  }

  return results;
}

module.exports = { parseIrecLc123 };
