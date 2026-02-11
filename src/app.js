const fs = require("fs");
const path = require("path");
require("dotenv").config();

const { extractTextFromPDF } = require("./utils/extractTextFromPDF");
const { parseContribuicoes } = require("./utils/parsePrecMenorMin");
const { parsePremExt } = require("./utils/parsePremExt"); // 👈 novo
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

  // 1) extrair texto
  const text = await extractTextFromPDF(absPdfPath);

  // 2) parsear
  const precRows = parseContribuicoes(text); // PREC-MENOR-MIN :contentReference[oaicite:3]{index=3}
  const premExtRows = parsePremExt(text);

  if ((!precRows || precRows.length === 0) && (!premExtRows || premExtRows.length === 0)) {
    throw new Error("Nenhum indicador PREC-MENOR-MIN ou PREM-EXT foi encontrado neste PDF.");
  }

  // 3) salvar CSVs (sem JSON)
  if (precRows?.length) {
    exportCSV(precRows, csvPrecPath); // header padrão
  }

  if (premExtRows?.length) {
    exportCSV(premExtRows, csvPremExtPath, [
      "competencia",
      "estabelecimentoContrat",
      "tomador",
      "formaPrestacaoServico",
      "remuneracao",
      "indicadores",
    ]);
  }

  return {
    pdfPath: absPdfPath,
    outputDir,

    csvPrecPath: precRows?.length ? csvPrecPath : null,
    csvPremExtPath: premExtRows?.length ? csvPremExtPath : null,

    totalPrec: precRows?.length || 0,
    totalPremExt: premExtRows?.length || 0,

    // previews pro Electron (8 primeiros de cada)
    previewPrec: (precRows || []),
    previewPremExt: (premExtRows || []),
  };
}

module.exports = { run };
