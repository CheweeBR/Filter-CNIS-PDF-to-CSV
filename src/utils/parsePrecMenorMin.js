function parseContribuicoes(text) {
  if (!text || typeof text !== "string") return [];

  let normalized = text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, "\n");

  // ✅ Corta a partir do início da legenda (pra não capturar PREC-MENOR-MIN da legenda)
  const cutIdx1 = normalized.search(/Indicador\s+Descrição/i);
  const cutIdx2 = normalized.search(/Legenda\s+de\s+Indicadores/i);
  const cutIdx =
    cutIdx1 === -1 ? cutIdx2 : cutIdx2 === -1 ? cutIdx1 : Math.min(cutIdx1, cutIdx2);

  if (cutIdx !== -1) normalized = normalized.slice(0, cutIdx);

  // ✅ Competência MM/AAAA, mas NÃO pode ser parte de dd/MM/AAAA (evita 02/2026 vindo de 06/02/2026)
  const COMP_RE = String.raw`(?<!\d{2}\/)\b\d{2}\/\d{4}\b`;

  // ✅ Se quiser mais precisão, dá pra usar MONEY_RE estrito.
  // Mas vou manter igual ao seu IREC (pra não “perder metade”).
  const regex = new RegExp(
    String.raw`(${COMP_RE})\s+([\d.,]+)\s+([\d.,]+)\s+(\b\d{2}\/\d{2}\/\d{4}\b)(?:(?!${COMP_RE})[\s\S])*?\bPREC-MENOR-MIN\b`,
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
      indicador: "PREC-MENOR-MIN",
    });
  }

  return results;
}

module.exports = { parseContribuicoes };
