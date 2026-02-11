const minimist = require("minimist");
const { run } = require("./app");

(async () => {
  try {
    const args = minimist(process.argv.slice(2));
    const pdfPath = args._[0];

    // opcional: permitir --out "C:\...\Downloads"
    const outputDir = args.out || args.outputDir;

    const result = await run(pdfPath, { outputDir });

    console.log(`✅ PDF: ${result.pdfPath}`);
    console.log(`✅ Saída em: ${result.outputDir}`);
    console.log(`✅ JSON: ${result.jsonPath}`);
    console.log(`✅ CSV: ${result.csvPath}`);
    console.log(`Total extraído: ${result.totalExtraido}`);
  } catch (err) {
    console.error("Erro:", err.message || err);
    process.exit(1);
  }
})();
