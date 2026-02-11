const fs = require("fs");

function escapeCSV(value) {
  const s = String(value ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function exportCSV(rows, outPath, header = null) {
  if (!Array.isArray(rows)) {
    throw new TypeError(
      `exportCSV esperava um Array, mas recebeu: ${Object.prototype.toString.call(rows)}`
    );
  }

  const finalHeader =
    header || ["competencia", "contribuicao", "salarioContrib", "dataPgto", "indicador"];

  const lines = [finalHeader.join(";")];

  for (const r of rows) {
    lines.push(finalHeader.map((h) => escapeCSV(r?.[h])).join(";"));
  }

  fs.writeFileSync(outPath, lines.join("\n"), "utf8");
}

module.exports = { exportCSV };
