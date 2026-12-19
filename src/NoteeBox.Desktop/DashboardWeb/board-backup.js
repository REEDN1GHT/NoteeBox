(() => {
  "use strict";
  const maxBytes = 12 * 1024 * 1024;
  let cfg, importing = false;
  const labels = {
    ru:{save:"Скачать доску в JSON",load:"Импортировать доску из JSON",tooBig:"Файл доски больше 12 МиБ.",
      bad:"Не удалось импортировать доску. Нужен JSON NoteeBox версии 1 с корректными объектами. Исходные доски не изменены.",
      exportFail:"Не удалось скачать сохранённую доску. Попробуйте ещё раз."},
    en:{save:"Download board as JSON",load:"Import board from JSON",tooBig:"The board file exceeds 12 MiB.",
      bad:"Could not import this board. Use a valid NoteeBox v1 JSON backup. Existing boards were not changed.",
      exportFail:"Could not download the saved board. Please try again."}
  };
  const id = key => document.getElementById(key);
  const t = () => labels[cfg?.language] ?? labels.en;
  async function exportBoard(boardId) {
    if (!boardId || !cfg || (cfg.current()===boardId && id("board-export-json").disabled)) return;
    try {
      const response = await fetch("api/boards/"+encodeURIComponent(boardId)+"/backup",{cache:"no-store"});
      if (!response.ok) throw Error();
      const blob = await response.blob(), href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.download = "NoteeBox-"+boardId+".json";
      a.href=href;document.body.append(a);a.click();a.remove();
      window.setTimeout(()=>URL.revokeObjectURL(href),30_000);
    } catch { cfg.error(t().exportFail); }
  }
  async function loadFile() {
    const input=id("board-import-file"), file=input.files[0]; input.value="";
    if (!file || importing) return;
    if (file.size>maxBytes) {cfg.error(t().tooBig);return;}
    importing=true; id("board-import-json").disabled=true;
    try {
      const response=await fetch("api/boards/import",{method:"POST",
        headers:{"Content-Type":"application/json","X-Notes-Request":"1"},body:file});
      if(!response.ok) { cfg.error(response.status===413?t().tooBig:t().bad);return; }
      const board=await response.json(); cfg.error(""); cfg.imported(board);
    } catch { cfg.error(t().bad); }
    finally {importing=false;id("board-import-json").disabled=false;}
  }
  function importBoard(){if(cfg&&!importing) id("board-import-file").click();}
  function bind(config){
    cfg=config;const download=id("board-export-json"), upload=id("board-import-json");
    upload.textContent=t().load; download.title=t().save;download.setAttribute("aria-label",t().save);
    upload.addEventListener("click",importBoard);id("board-import-file").addEventListener("change",loadFile);
    download.addEventListener("click",()=>void exportBoard(cfg.current()));
  }
  window.NoteeBoxBackup=Object.freeze({bind,exportBoard,importBoard});
})();
