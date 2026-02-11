// src/electron/renderer.js
const $ = (sel) => document.querySelector(sel);

window.addEventListener("DOMContentLoaded", () => {
  const $btnSelect = $("#btnSelect");
  const $btnPickOutput = $("#btnPickOutput");
  const $btnRun = $("#btnRun");
  const $btnOpenFolder = $("#btnOpenFolder");
  const $btnOpenPrecCsv = $("#btnOpenPrecCsv");
  const $btnOpenPremCsv = $("#btnOpenPremCsv");
  const $btnOpenIrecCsv = $("#btnOpenIrecCsv");

  const $pdfPath = $("#pdfPath");
  const $outputDir = $("#outputDir");

  const $status = $("#status");
  const $countPrec = $("#countPrec");
  const $countPrem = $("#countPrem");
  const $countIrec = $("#countIrec");

  // Preview section + blocks
  const $previewSection = $("#previewSection");
  const $previewBlockPrec = $("#previewBlockPrec");
  const $previewBlockPrem = $("#previewBlockPrem");
  const $previewBlockIrec = $("#previewBlockIrec");

  const $previewPrec = $("#previewPrec");
  const $previewPremExt = $("#previewPremExt");
  const $previewIrec = $("#previewIrec");
  const $previewPrecMeta = $("#previewPrecMeta");
  const $previewPremMeta = $("#previewPremMeta");
  const $previewIrecMeta = $("#previewIrecMeta");

  const $files = $("#files");

  const $detailsWrap = $("#detailsWrap");
  const $details = $("#details");

  let lastOutputDir = null;
  let lastCsvPrec = null;
  let lastCsvPrem = null;
  let lastCsvIrec = null;

  function esc(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function setStatus(text, kind = "info") {
    if (!$status) return;
    $status.textContent = text;
    $status.className = `status ${kind}`;
  }

  function refreshRunState() {
    const canRun = !!($pdfPath?.value || "").trim() && !!($outputDir?.value || "").trim();
    if ($btnRun) $btnRun.disabled = !canRun;
  }

  function setBusy(isBusy) {
    if ($btnSelect) $btnSelect.disabled = isBusy;
    if ($btnPickOutput) $btnPickOutput.disabled = isBusy;

    const canRun = !!($pdfPath?.value || "").trim() && !!($outputDir?.value || "").trim();
    if ($btnRun) $btnRun.disabled = isBusy || !canRun;

    if ($btnOpenFolder) $btnOpenFolder.disabled = isBusy || !lastOutputDir;
    if ($btnOpenPrecCsv) $btnOpenPrecCsv.disabled = isBusy || !lastCsvPrec;
    if ($btnOpenPremCsv) $btnOpenPremCsv.disabled = isBusy || !lastCsvPrem;
    if ($btnOpenIrecCsv) $btnOpenIrecCsv.disabled = isBusy || !lastCsvIrec;
    document.body.classList.toggle("busy", isBusy);
  }

  function clearErrorDetails() {
    if ($detailsWrap) $detailsWrap.hidden = true;
    if ($details) $details.textContent = "";
  }

  function resetResultsUI() {
    if ($countPrec) $countPrec.textContent = "—";
    if ($countPrem) $countPrem.textContent = "—";
    if ($countIrec) $countIrec.textContent = "—";
    if ($files) $files.innerHTML = "";

    // Preview some/none: start hidden
    if ($previewSection) $previewSection.hidden = true;
    if ($previewBlockPrec) $previewBlockPrec.hidden = true;
    if ($previewBlockPrem) $previewBlockPrem.hidden = true;
    if ($previewBlockIrec) $previewBlockIrec.hidden = true;
    if ($previewPrec) $previewPrec.innerHTML = "";
    if ($previewPremExt) $previewPremExt.innerHTML = "";
    if ($previewIrec) $previewIrec.innerHTML = "";
    if ($previewPrecMeta) $previewPrecMeta.textContent = "";
    if ($previewPremMeta) $previewPremMeta.textContent = "";
    if ($previewIrecMeta) $previewIrecMeta.textContent = "";

    lastCsvPrec = null;
    lastCsvPrem = null;
    lastCsvIrec = null;
  }

  function showError(message, details) {
    // ✅ erro “acima dos resultados”: é o #status
    setStatus(`Erro: ${message}`, "err");

    // não “toma a tela”, só limpa resultados e preview
    resetResultsUI();

    // detalhes técnicos ficam escondidos por padrão (pra não poluir)
    clearErrorDetails();
    if (details && $detailsWrap && $details) {
      // se você quiser mostrar detalhes só quando clicar, pode manter hidden.
      // aqui eu deixo disponível (mas colapsado)
      $detailsWrap.hidden = false;
      $details.textContent = details;
    }

    setBusy(false);
  }

  function renderFiles(data) {
    const { csvPrecPath, csvPremExtPath, csvIrecLc123Path, outputDir } = data || {};

    lastOutputDir = outputDir || null;
    lastCsvPrec = csvPrecPath || null;
    lastCsvPrem = csvPremExtPath || null;
    lastCsvIrec = csvIrecLc123Path || null;

    if ($files) {
      $files.innerHTML = `
        <div class="fileline"><b>CSV (PREC-MENOR-MIN):</b> <code>${esc(csvPrecPath || "-")}</code></div>
        <div class="fileline"><b>CSV (PREM-EXT):</b> <code>${esc(csvPremExtPath || "-")}</code></div>
        <div class="fileline"><b>CSV (IREC-LC123):</b> <code>${esc(csvIrecLc123Path || "-")}</code></div>
      `;
    }

    setBusy(false);
  }

  function renderTablePrec(rows) {
    if (!rows?.length) {
      if ($previewBlockPrec) $previewBlockPrec.hidden = true;
      if ($previewPrecMeta) $previewPrecMeta.textContent = "";
      if ($previewPrec) $previewPrec.innerHTML = "";
      return false;
    }

    if ($previewBlockPrec) $previewBlockPrec.hidden = false;
    if ($previewPrecMeta) $previewPrecMeta.textContent = `${rows.length} registros`;

    const show = rows;
    if ($previewPrec) {
      $previewPrec.innerHTML = `
        <table class="tbl">
          <thead>
            <tr>
              <th>Compet.</th>
              <th>Contribuição</th>
              <th>Salário Contrib.</th>
              <th>Data Pgto</th>
              <th>Indicador</th>
            </tr>
          </thead>
          <tbody>
            ${show
              .map(
                (r) => `
                <tr>
                  <td>${esc(r.competencia)}</td>
                  <td>${esc(r.contribuicao)}</td>
                  <td>${esc(r.salarioContrib)}</td>
                  <td>${esc(r.dataPgto)}</td>
                  <td>${esc(r.indicador)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <div class="muted">Mostrando ${show.length} de ${rows.length} registros.</div>
      `;
    }
    return true;
  }

  function renderTablePremExt(rows) {
    if (!rows?.length) {
      if ($previewBlockPrem) $previewBlockPrem.hidden = true;
      if ($previewPremMeta) $previewPremMeta.textContent = "";
      if ($previewPremExt) $previewPremExt.innerHTML = "";
      return false;
    }

    if ($previewBlockPrem) $previewBlockPrem.hidden = false;
    if ($previewPremMeta) $previewPremMeta.textContent = `${rows.length} registros`;

    const show = rows;
    if ($previewPremExt) {
      $previewPremExt.innerHTML = `
        <table class="tbl">
          <thead>
            <tr>
              <th>Competência</th>
              <th>Estab. Contrat.</th>
              <th>Remuneração</th>
              <th>Indicadores</th>
            </tr>
          </thead>
          <tbody>
            ${show
              .map(
                (r) => `
                <tr>
                  <td>${esc(r.competencia)}</td>
                  <td>${esc(r.estabelecimentoContrat)}</td>
                  <td>${esc(r.remuneracao)}</td>
                  <td>${esc(r.indicadores)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <div class="muted">Mostrando ${show.length} de ${rows.length} registros.</div>
      `;
    }
    return true;
  }

  function renderTableIrecLc123(rows) {
      if (!rows?.length) {
      if ($previewBlockIrec) $previewBlockIrec.hidden = true;
      if ($previewIrecMeta) $previewIrecMeta.textContent = "";
      if ($previewIrec) $previewIrec.innerHTML = "";
      return false;
    }

    if ($previewBlockIrec) $previewBlockIrec.hidden = false;
    if ($previewIrecMeta) $previewIrecMeta.textContent = `${rows.length} registros`;

    const show = rows;
    if ($previewIrec) {
      $previewIrec.innerHTML = `
        <table class="tbl">
          <thead>
            <tr>
              <th>Compet.</th>
              <th>Contribuição</th>
              <th>Salário Contrib.</th>
              <th>Data Pgto</th>
              <th>Indicador</th>
            </tr>
          </thead>
          <tbody>
            ${show
              .map(
                (r) => `
                <tr>
                  <td>${esc(r.competencia)}</td>
                  <td>${esc(r.contribuicao)}</td>
                  <td>${esc(r.salarioContrib)}</td>
                  <td>${esc(r.dataPgto)}</td>
                  <td>${esc(r.indicador)}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <div class="muted">Mostrando ${show.length} de ${rows.length} registros.</div>
      `;
    }
    return true;
  }

  function renderPreview(data) {
    // ✅ “renderizar o section todo do preview após processar”
    // Mostra somente o que existir (blocos independentes)
    const hasPrec = renderTablePrec(data.previewPrec || []);
    const hasPrem = renderTablePremExt(data.previewPremExt || []);
    const hasIrec = renderTableIrecLc123(data.previewIrecLc123 || []);
    if ($previewSection) {
      $previewSection.hidden = !(hasPrec || hasPrem || hasIrec);
    }
  }

  // --- Events ---
  $btnSelect?.addEventListener("click", async () => {
    try {
      clearErrorDetails();
      const file = await window.api.selectPdf();
      if (!file) return;

      $pdfPath.value = file;
      setStatus("2) Agora escolha a pasta de destino.", "info");
      refreshRunState();
    } catch (e) {
      showError(e?.message || String(e), e?.stack || null);
    }
  });

  $btnPickOutput?.addEventListener("click", async () => {
    try {
      clearErrorDetails();
      const dir = await window.api.selectOutputDir();
      if (!dir) {
        setStatus("Seleção de pasta cancelada.", "info");
        return;
      }

      $outputDir.value = dir;
      lastOutputDir = dir; // já permite "Abrir pasta"
      setStatus("3) Tudo pronto. Clique em Processar.", "info");
      refreshRunState();
      setBusy(false);
    } catch (e) {
      showError(e?.message || String(e), e?.stack || null);
    }
  });

  $pdfPath?.addEventListener("input", refreshRunState);
  $outputDir?.addEventListener("input", refreshRunState);

  $btnOpenFolder?.addEventListener("click", async () => {
    if (!lastOutputDir) return;
    await window.api.openFolder(lastOutputDir);
  });

  $btnOpenPrecCsv?.addEventListener("click", async () => {
    if (!lastCsvPrec) return;
    const res = await window.api.openPath(lastCsvPrec);
    if (!res?.ok) setStatus(res?.message || "Não foi possível abrir o CSV.", "err");
  });

  $btnOpenPremCsv?.addEventListener("click", async () => {
    if (!lastCsvPrem) return;
    const res = await window.api.openPath(lastCsvPrem);
    if (!res?.ok) setStatus(res?.message || "Não foi possível abrir o CSV.", "err");
  });

  $btnOpenIrecCsv?.addEventListener("click", async () => {
    if (!lastCsvIrec) return;
    const res = await window.api.openPath(lastCsvIrec);
    if (!res?.ok) setStatus(res?.message || "Não foi possível abrir o CSV.", "err");
  });

  $btnRun?.addEventListener("click", async () => {
    try {
      clearErrorDetails();
      setBusy(true);

      // ao processar, preview aparece depois (não antes)
      if ($previewSection) $previewSection.hidden = true;
      if ($previewBlockPrec) $previewBlockPrec.hidden = true;
      if ($previewBlockPrem) $previewBlockPrem.hidden = true;
      if ($previewBlockIrec) $previewBlockIrec.hidden = true;
      setStatus("Processando PDF…", "info");

      if ($countPrec) $countPrec.textContent = "…";
      if ($countPrem) $countPrem.textContent = "…";
      if ($countIrec) $countIrec.textContent = "…";
      if ($files) $files.innerHTML = "";
      if ($previewPrec) $previewPrec.innerHTML = "";
      if ($previewPremExt) $previewPremExt.innerHTML = "";
      if ($previewIrec) $previewIrec.innerHTML = "";
      if ($previewPrecMeta) $previewPrecMeta.textContent = "";
      if ($previewPremMeta) $previewPremMeta.textContent = "";

      lastCsvPrec = null;
      lastCsvPrem = null;

      const payload = {
        pdfPath: ($pdfPath?.value || "").trim(),
        outputDir: ($outputDir?.value || "").trim() || undefined,
      };

      if (!payload.pdfPath || !payload.outputDir) {
        showError("Selecione um PDF e uma pasta de destino antes de processar.");
        return;
      }

      const res = await window.api.processPdf(payload);

      if (!res?.ok) {
        showError(res?.message || "Falha ao processar o PDF.", res?.details);
        return;
      }

      const data = res.data;

      setStatus("✅ Processado com sucesso!", "ok");

      if ($countPrec) $countPrec.textContent = String(data.totalPrec ?? 0);
      if ($countPrem) $countPrem.textContent = String(data.totalPremExt ?? 0);
      if ($countIrec) $countIrec.textContent = String(data.totalIrecLc123 ?? 0);

      renderFiles(data);
      renderPreview(data);

      setBusy(false);
    } catch (e) {
      showError(e?.message || String(e), e?.stack || null);
    } finally {
      setBusy(false);
    }
  });

  window.api.getDefaultOutputDir().then(dir => {
  if (dir && !$outputDir.value) {
    $outputDir.value = dir;
    lastOutputDir = dir;
    refreshRunState();
  }
  });

  // init
  setBusy(false);
  refreshRunState();
  resetResultsUI();
  setStatus("Aplicação para filtrar indicadores PREC-MENOR-MIN e PREM-EXT", "info");
});
