const fs = require("fs");
const path = require("path");
require("dotenv").config();

const { extractTextFromPDF } = require("./utils/extractTextFromPDF");
const { parseContribuicoes } = require("./utils/parsePrecMenorMin");
const { parsePremExt } = require("./utils/parsePremExt");
const { parseIrecLc123 } = require("./utils/parseIrecLc123");
const { exportCSV } = require("./utils/exportCSV");

function ensureDir(dir) {
  if (!dir) return;
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function safeBaseName(filePath) {
  const base = path.basename(filePath, path.extname(filePath));
  return base.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_").trim() || "arquivo";
}

function resolveOutputDir(outDir) {
  const envDir = process.env.OUTPUT_DIR;
  const chosen = outDir || envDir || process.cwd();
  return path.resolve(chosen);
}

async function run(pdfPath, options = {}) {
  if (!pdfPath) throw new Error("pdfPath é obrigatório.");
  const absPdfPath = path.resolve(pdfPath);

  if (!fs.existsSync(absPdfPath)) {
    throw new Error(`PDF não encontrado: ${absPdfPath}`);
  }

  const outputDir = resolveOutputDir(options.outputDir);
  ensureDir(outputDir);

  const base = safeBaseName(absPdfPath);

  // arquivos separados
  const csvPrecPath = path.join(outputDir, `${base}-prec-menor-min.csv`);
  const csvPremExtPath = path.join(outputDir, `${base}-prem-ext.csv`);
  const csvIrecLc123Path = path.join(outputDir, `${base}-irec-lc123.csv`);

  // 1) extrair texto
  const text = await extractTextFromPDF(absPdfPath);

  // 2) parsear
  const precRows = parseContribuicoes(text); // PREC-MENOR-MIN :contentReference[oaicite:3]{index=3}
  const premExtRows = parsePremExt(text);
  const irecLc123Rows = parseIrecLc123(text);

  console.log(`Encontrados ${precRows.length} indicadores PREC-MENOR-MIN, ${premExtRows.length} PREM-EXT e ${irecLc123Rows.length} IREC-LC123.`);

  if ((!precRows || precRows.length === 0) && (!premExtRows || premExtRows.length === 0) && (!irecLc123Rows || irecLc123Rows.length === 0)) {
    throw new Error("Nenhum indicador PREC-MENOR-MIN, PREM-EXT ou IREC-LC123 foi encontrado neste PDF.");
  }


  if (precRows?.length) {
    exportCSV(precRows, csvPrecPath); 
  }

  if (premExtRows?.length) {
    exportCSV(premExtRows, csvPremExtPath, [
      "competencia",
      "estabelecimentoContrat",
      "remuneracao",
      "indicadores",
    ]);
  }

  if (irecLc123Rows?.length) {
    exportCSV(irecLc123Rows, csvIrecLc123Path, [
      "competencia",
      "contribuicao",
      "salarioContrib",
      "dataPgto",
      "indicador",
    ]);
  }

  return {
    pdfPath: absPdfPath,
    outputDir,

    csvPrecPath: precRows?.length ? csvPrecPath : null,
    csvPremExtPath: premExtRows?.length ? csvPremExtPath : null,
    csvIrecLc123Path: irecLc123Rows?.length ? csvIrecLc123Path : null,

    totalPrec: precRows?.length || 0,
    totalPremExt: premExtRows?.length || 0,
    totalIrecLc123: irecLc123Rows?.length || 0,

    previewPrec: (precRows || []),
    previewPremExt: (premExtRows || []),
    previewIrecLc123: (irecLc123Rows || []),
  };
}

module.exports = { run };
