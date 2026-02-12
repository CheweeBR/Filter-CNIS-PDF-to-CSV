function parseIrecLc123(text) {
  if (!text || typeof text !== "string") return [];

  const normalized = text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, "\n");

  // Captura:
  // COMPETÊNCIA  CONTRIBUIÇÃO  SALÁRIO  DATA  [qualquer coisa que NÃO avance para a próxima COMPETÊNCIA]  IREC-LC123
  const regex =
    /(\b\d{2}\/\d{4}\b)\s+([\d.,]+)\s+([\d.,]+)\s+(\b\d{2}\/\d{2}\/\d{4}\b)(?:(?!\b\d{2}\/\d{4}\b)[\s\S])*?\bIREC-LC123\b/g;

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
