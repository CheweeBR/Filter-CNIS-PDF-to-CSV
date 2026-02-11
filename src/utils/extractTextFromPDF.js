// src/utils/extractTextFromPDF.js
const fs = require("fs");
const { PDFParse } = require("pdf-parse");

async function extractTextFromPDF(filePath) {
  const buffer = fs.readFileSync(filePath);

  // cria a instância de parser
  const parser = new PDFParse({ data: buffer });

  // usa getText() para extrair texto
  const result = await parser.getText();

  return result.text; // aqui vem o texto extraído
}

module.exports = { extractTextFromPDF };
