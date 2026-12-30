/* Main workspace navigation and project-scoped code files for the web IDE. */
(function (root) {
  "use strict";

  const STORAGE_KEY = "arduino_ide_workspace_tabs_v1";
  const LIMIT = 48;
  const WORLD_IDS = new Set(["car", "rover", "train", "arm"]);
  const BOARD_IDS = new Set(["lights", "breadboard"]);
  const byId = id => document.getElementById(id);
  const makeId = () => "file-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  let state = null;
  let ready = false;
  let busy = false;

  function safeFileName(raw, fallback = "sketch.ino") {
    let name = String(raw || "").trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/\s+/g, "-").replace(/[. ]+$/, "");
    if (!name) name = fallback;
    if (!/\.(ino|cpp|h|hpp|c)$/i.test(name)) name += ".ino";
    return name.slice(0, 80);
  }

  function templateProject(workspace, id, pair) {
    const templateId = id === "breadboard" ? "lights-buttons" : id;
    const pairValue = pair || localStorage.getItem("arduino_board_pair") || "uno-esp32";
    const template = root.WorkbenchTemplates.get(templateId, pairValue.endsWith("esp32"));
    return {
      id,
      name: workspace === "world" ? "world-" + template.id : "two-boards-" + template.id,
      model: template.model,
      example: template.id,
      pair: pairValue,
      files: [
        { id: makeId(), name: "main-a.ino", board: 1, code: template.sketches[0] || "" },
        { id: makeId(), name: "main-b.ino", board: 2, code: template.sketches[1] || "" }
      ],
      activeId: null
    };
  }

  function freshArduino(id, code, name) {
    return {
      id,
      name: name || (id === "esp32" ? "esp32-project" : "arduino-project"),
      model: id,
      example: "",
      pair: "uno-esp32",
      files: [{ id: makeId(), name: "sketch.ino", board: 1, code: code || root.IDEEditorBridge.defaultSketch() }],
      activeId: null
    };
  }

  function normalizeProject(project, workspace, id) {
    if (!project || !Array.isArray(project.files)) return null;
    const files = project.files.slice(0, LIMIT).map(file => ({
      id: String(file.id || makeId()),
      name: safeFileName(file.name),
      board: Number(file.board) === 2 ? 2 : 1,
      code: typeof file.code === "string" ? file.code.slice(0, 250000) : ""
    }));
    if (!files.length) files.push({ id: makeId(), name: "sketch.ino", board: 1, code: root.IDEEditorBridge.defaultSketch() });
    return {
      id: String(id || project.id || "project"),
      name: String(project.name || "project").slice(0, 80),
      model: String(project.model || ""),
      example: String(project.example || ""),
      pair: ["uno-uno", "uno-esp32", "esp32-uno", "esp32-esp32"].includes(project.pair) ? project.pair : "uno-esp32",
      files,
      activeId: files.some(file => file.id === project.activeId) ? project.activeId : files[0].id,
      config: project.config || null
    };
  }

  function createState() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch (_error) { saved = null; }
    const live = root.IDEEditorBridge.read();
    const arduinoId = live.level === "advanced" ? "esp32" : "uno";
    const projects = { arduino: {}, world: {}, boards: {} };
    if (saved && saved.projects) {
      for (const workspace of Object.keys(projects)) {
        for (const [id, project] of Object.entries(saved.projects[workspace] || {})) {
          const normalized = normalizeProject(project, workspace, id);
          if (normalized) projects[workspace][id] = normalized;
        }
      }
    }
    if (!projects.arduino.uno) projects.arduino.uno = freshArduino("uno", arduinoId === "uno" ? live.code : localStorage.getItem("arduino_code"), localStorage.getItem("arduino_name"));
    if (!projects.arduino.esp32) projects.arduino.esp32 = freshArduino("esp32", arduinoId === "esp32" ? live.code : root.IDEEditorBridge.defaultSketch(), localStorage.getItem("arduino_name"));
    const oldExample = live.example || "traffic-world";
    const initialWorld = WORLD_IDS.has(live.project) ? oldExample : "traffic-world";
    const initialBoard = BOARD_IDS.has(live.project) ? oldExample : "lights-buttons";
    for (const item of root.WorkbenchTemplates.catalog) {
      if (WORLD_IDS.has(item.model) && !projects.world[item.id]) projects.world[item.id] = templateProject("world", item.id, live.pair);
      if (item.model === "lights" && !projects.boards[item.id]) projects.boards[item.id] = templateProject("boards", item.id, live.pair);
    }
    if (!projects.boards.breadboard) projects.boards.breadboard = templateProject("boards", "breadboard", live.pair);
    const selected = {
      arduino: saved?.selected?.arduino === "esp32" ? "esp32" : (saved?.selected?.arduino === "uno" ? "uno" : arduinoId),
      world: saved?.selected?.world || initialWorld,
      boards: saved?.selected?.boards || initialBoard
    };
    if (!projects.world[selected.world]) projects.world[selected.world] = templateProject("world", selected.world, live.pair);
    if (!projects.boards[selected.boards]) projects.boards[selected.boards] = templateProject("boards", selected.boards, live.pair);
    const active = ["arduino", "world", "boards"].includes(saved?.active) ? saved.active : "arduino";
    return { active, selected, projects };
  }

  function currentProject(workspace = state.active) {
    const id = state.selected[workspace];
    const project = state.projects[workspace][id] || null;
    if (project && !project.files.some(file => file.id === project.activeId)) project.activeId = project.files[0]?.id || null;
    return project;
  }

  function currentFile(workspace = state.active) {
    const project = currentProject(workspace);
    return project?.files.find(file => file.id === project.activeId) || project?.files[0] || null;
  }

  function persist() {
    if (!state) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { console.warn("Could not save IDE file tabs:", error); }
  }

  function captureEditor() {
    if (!ready || busy) return;
    const file = currentFile();
    const project = currentProject();
    if (!file || !project) return;
    const live = root.IDEEditorBridge.read();
    file.code = live.code;
    file.board = state.active === "arduino" ? 1 : live.board;
    project.name = live.name || project.name;
    if (state.active !== "arduino") {
      project.pair = live.pair;
      const boardOne = project.files.filter(item => item.board === 1 && /\.ino$/i.test(item.name)).map(item => item.code).join("\n\n");
      const boardTwo = project.files.filter(item => item.board === 2 && /\.ino$/i.test(item.name)).map(item => item.code).join("\n\n");
      root.IDEEditorBridge.setBoardSketches({ 1: boardOne, 2: boardTwo });
    }
    persist();
  }

  function applyCurrentFile() {
    const project = currentProject();
    const file = currentFile();
    if (!project || !file) return;
    busy = true;
    try {
      root.IDEEditorBridge.applyFile(file, project, state.active);
      byId("projectLevel").value = state.active === "arduino" ? (project.id === "esp32" ? "advanced" : "beginner") : "intermediate";
    } finally { busy = false; }
    render();
  }

  function projectOptions() {
    const workspace = state.active;
    const select = byId("worldProjectSelect");
    if (workspace === "arduino") { select.hidden = true; return; }
    select.hidden = false;
    select.replaceChildren();
    const items = root.WorkbenchTemplates.catalog.filter(item => workspace === "world" ? WORLD_IDS.has(item.model) : item.model === "lights");
    const groups = new Map();
    for (const item of items) {
      const groupName = workspace === "world" ? item.group : "Two-board projects";
      if (!groups.has(groupName)) {
        const group = document.createElement("optgroup"); group.label = groupName; groups.set(groupName, group); select.append(group);
      }
      const option = document.createElement("option"); option.value = item.id; option.textContent = item.name; groups.get(groupName).append(option);
    }
    if (workspace === "boards") {
      const option = document.createElement("option"); option.value = "breadboard"; option.textContent = "Two-board breadboard"; select.append(option);
    }
    const activeId = state.selected[workspace];
    if (activeId && ![...select.options].some(option => option.value === activeId)) {
      const option = document.createElement("option"); option.value = activeId; option.textContent = "Custom " + (currentProject(workspace)?.model || "") + " project"; select.append(option);
    }
    select.value = state.selected[workspace];
  }

  function renderFileTabs() {
    const host = byId("workspaceFileTabs");
    if (!host) return;
    host.replaceChildren();
    const project = currentProject();
    if (!project) return;
    const files = project.files;
    for (let start = 0; start < files.length; start += 12) {
      const row = document.createElement("div"); row.className = "workspaceFileRow";
      for (const file of files.slice(start, start + 12)) {
        const cell = document.createElement("div"); cell.className = "workspaceFileCell";
        const button = document.createElement("button"); button.type = "button"; button.setAttribute("role", "tab");
        button.className = "workspaceFileTab" + (file.id === project.activeId ? " is-active" : "");
        button.setAttribute("aria-selected", String(file.id === project.activeId)); button.title = file.name;
        const name = document.createElement("span"); name.className = "workspaceFileTabName"; name.textContent = file.name;
        button.append(name);
        if (state.active !== "arduino") { const badge = document.createElement("span"); badge.className = "workspaceFileTabBoard"; badge.textContent = file.board === 1 ? "A" : "B"; button.append(badge); }
        button.addEventListener("click", () => activateFile(file.id));
        cell.append(button);
        if (files.length > 1) {
          const close = document.createElement("button"); close.type = "button"; close.className = "workspaceFileTabClose"; close.textContent = "×";
          close.title = "Close " + file.name; close.setAttribute("aria-label", "Close " + file.name);
          close.addEventListener("click", event => { event.stopPropagation(); closeFile(file.id); }); cell.append(close);
        }
        row.append(cell);
      }
      host.append(row);
    }
    const add = document.createElement("button"); add.type = "button"; add.className = "workspaceFileTab workspaceFileAdd";
    add.textContent = files.length >= LIMIT ? "48 / 48 files" : "+ New file"; add.disabled = files.length >= LIMIT;
    add.title = files.length >= LIMIT ? "This project already has four rows of 12 files" : "Add a code file to this project";
    add.addEventListener("click", newFile); host.append(add);
    const file = currentFile();
    const title = byId("activeFileName");
    if (title && file) { title.textContent = file.name; title.title = file.name; }
    const controls = byId("workspaceProjectControls");
    controls.dataset.workspace = state.active;
    byId("projectLevel").hidden = state.active !== "arduino";
    byId("boardPair").hidden = state.active === "arduino";
    byId("boardTabButton").hidden = state.active === "arduino";
    byId("editorControlTarget").hidden = state.active !== "world" || state.selected.world !== "traffic-world";
    const hint = byId("workspaceProjectHint");
    hint.textContent = state.active === "arduino" ? (project.id === "esp32" ? "ESP32 project" : "Arduino Uno project") : (state.active === "world" ? "3D World project" : "Two-board project");
    projectOptions();
  }

  function render() {
    if (!ready) return;
    for (const button of document.querySelectorAll(".workspaceMainTab")) {
      const active = button.dataset.workspace === state.active;
      button.classList.toggle("is-active", active); button.setAttribute("aria-selected", String(active));
    }
    const panelIds = { arduino: "workspaceArduinoWorld", world: "workspaceWorld", boards: "workspaceBoards" };
    for (const workspace of ["arduino", "world", "boards"]) {
      const panel = byId(panelIds[workspace]);
      const active = workspace === state.active;
      panel.hidden = !active; panel.classList.toggle("is-active", active);
    }
    renderFileTabs();
  }

  function selectWorkspace(workspace, focus = false) {
    if (!["arduino", "world", "boards"].includes(workspace)) return;
    captureEditor(); state.active = workspace;
    if (workspace === "arduino") {
      const id = state.selected.arduino;
      applyCurrentFile();
      byId("projectLevel").value = id === "esp32" ? "advanced" : "beginner";
    } else {
      const project = currentProject(workspace);
      if (project) root.IDEEditorBridge.setBoardPair(project.pair);
      applyCurrentFile();
    }
    persist(); render();
    if (focus) byId("workspaceMainTabs").querySelector('[data-workspace="' + workspace + '"]').focus();
  }

  function activateFile(id) {
    captureEditor();
    const project = currentProject();
    if (!project?.files.some(file => file.id === id)) return;
    project.activeId = id;
    applyCurrentFile(); persist();
    byId("editor").focus();
  }

  function selectProject(workspace, id, options = {}) {
    if (!state.projects[workspace]) return;
    captureEditor();
    if (!state.projects[workspace][id]) {
      state.projects[workspace][id] = workspace === "arduino" ? freshArduino(id, root.IDEEditorBridge.defaultSketch()) : templateProject(workspace, id, root.IDEEditorBridge.read().pair);
    }
    resetSimulator(workspace);
    state.active = workspace; state.selected[workspace] = id;
    const project = currentProject(workspace);
    if (options.files) {
      project.files = options.files.map(file => ({ id: file.id || makeId(), name: safeFileName(file.name), board: file.board === 2 ? 2 : 1, code: file.code || "" })).slice(0, LIMIT);
      project.activeId = project.files[0]?.id;
    }
    if (options.config) project.config = options.config;
    if (options.name) project.name = options.name;
    if (workspace === "arduino" || !project.config) root.IDEBuilder?.clear();
    else localStorage.setItem("arduino_ide_project_config", JSON.stringify(project.config));
    applyCurrentFile(); persist(); render();
    return project;
  }

  function exportProject() {
    captureEditor();
    const project = currentProject();
    if (!project) return null;
    return { workspace: state.active, projectId: project.id, project: JSON.parse(JSON.stringify(project)) };
  }

  function importProject(data) {
    if (!data || !["arduino", "world", "boards"].includes(data.workspace)) throw new Error("The saved project has an unknown workspace type.");
    const workspace = data.workspace;
    const project = normalizeProject(data.project, workspace, data.projectId);
    if (!project) throw new Error("The saved project does not include a valid code file list.");
    if (project.files.length > LIMIT) throw new Error("A project can contain no more than 48 code files.");
    state.projects[workspace][project.id] = project;
    state.active = workspace; state.selected[workspace] = project.id;
    if (project.config) localStorage.setItem("arduino_ide_project_config", JSON.stringify(project.config));
    else if (workspace === "arduino") root.IDEBuilder?.clear();
    applyCurrentFile(); persist(); render();
  }

  function switchBoard(board) {
    const project = currentProject();
    if (!project || state.active === "arduino") return false;
    captureEditor();
    const next = Number(board) === 2 ? 2 : 1;
    let file = project.files.find(item => item.board === next && item.id === project.activeId) || project.files.find(item => item.board === next);
    if (!file) { file = { id: makeId(), name: next === 1 ? "main-a.ino" : "main-b.ino", board: next, code: "" }; project.files.push(file); }
    project.activeId = file.id; applyCurrentFile(); persist(); return true;
  }

  function addFile() {
    const project = currentProject();
    if (!project || project.files.length >= LIMIT) return;
    const current = currentFile();
    const suggestion = "file-" + (project.files.length + 1) + ".ino";
    const answer = root.prompt("New code filename (for example helpers.h)", suggestion);
    if (answer === null) return;
    const name = safeFileName(answer, suggestion);
    if (project.files.some(file => file.name.toLowerCase() === name.toLowerCase())) { root.alert("A file with that name already exists in this project."); return; }
    const file = { id: makeId(), name, board: state.active === "arduino" ? 1 : (current?.board || 1), code: "" };
    project.files.push(file); project.activeId = file.id; applyCurrentFile(); persist(); render();
  }

  function removeFile(id) {
    const project = currentProject();
    if (!project || project.files.length <= 1) return;
    const file = project.files.find(item => item.id === id);
    if (!file) return;
    const hasSketchOnBoard = project.files.some(item => item.id !== id && item.board === file.board && /\.ino$/i.test(item.name));
    if (/\.ino$/i.test(file.name) && !hasSketchOnBoard) { root.alert("Keep at least one .ino sketch for each board in this project."); return; }
    const index = project.files.findIndex(item => item.id === id); project.files.splice(index, 1);
    if (project.activeId === id) project.activeId = project.files[Math.max(0, index - 1)].id;
    applyCurrentFile(); persist(); render();
  }

  function fileList(board) {
    const project = currentProject();
    if (!project) return [];
    return project.files.filter(file => file.board === Number(board)).map(file => ({ name: file.name, code: file.code }));
  }

  function sourceForBoard(board) {
    const project = currentProject();
    if (!project) return root.IDEEditorBridge.read().code;
    const code = project.files.filter(file => file.board === Number(board) && /\.ino$/i.test(file.name)).map(file => file.code).filter(Boolean).join("\n\n");
    return code || (Number(board) === root.IDEEditorBridge.read().board ? root.IDEEditorBridge.read().code : "");
  }

  function runInFrame(url, workspace) {
    if (workspace === "arduino") {
      const frame = byId("workspaceArduinoFrame");
      const panel = byId("workspaceArduinoWorld");
      if (!frame || !panel) return false;
      captureEditor();
      frame.src = url;
      panel.classList.add("has-frame");
      render(); persist(); return true;
    }
    const frame = byId(workspace === "boards" ? "workspaceBoardsFrame" : "workspaceWorldFrame");
    const panel = byId(workspace === "boards" ? "workspaceBoards" : "workspaceWorld");
    if (!frame || !panel) return false;
    captureEditor(); state.active = workspace; frame.src = url; panel.classList.add("has-frame");
    render(); persist(); return true;
  }

  function resetSimulator(workspace) {
    const frameId = workspace === "arduino" ? "workspaceArduinoFrame" : workspace === "boards" ? "workspaceBoardsFrame" : "workspaceWorldFrame";
    const panelId = workspace === "arduino" ? "workspaceArduinoWorld" : workspace === "boards" ? "workspaceBoards" : "workspaceWorld";
    const frame = byId(frameId), panel = byId(panelId);
    if (!frame || !panel) return;
    frame.src = "about:blank";
    panel.classList.remove("has-frame");
  }

  function syncWorldProject(id) {
    const model = id === "breadboard" ? "breadboard" : root.WorkbenchTemplates.get(id, true).model;
    const workspace = BOARD_IDS.has(model) ? "boards" : "world";
    return selectProject(workspace, id);
  }

  function wrapLegacyActions() {
    const originalSetLevel = root.setProjectLevel;
    root.setProjectLevel = function (level, persistLevel = true) {
      const result = originalSetLevel(level, persistLevel);
      if (!ready || busy) return result;
      if (level === "advanced" || level === "beginner") return selectProject("arduino", level === "advanced" ? "esp32" : "uno");
      if (level === "intermediate") return selectWorkspace(state.active === "world" ? "world" : "boards");
      return result;
    };

    root.toggleEditorBoard = function () {
      if (state.active === "arduino") return selectWorkspace("boards");
      return switchBoard(root.IDEEditorBridge.read().board === 1 ? 2 : 1);
    };

    root.loadWorkbenchProject = function (id) { return syncWorldProject(id); };

    if (root.IDEBuilder) {
      const originalApply = root.IDEBuilder.apply;
      root.IDEBuilder.apply = function (config, sketches, name) {
        busy = true;
        try {
          originalApply(config, sketches, name);
          const workspace = config.type === "breadboard" ? "boards" : "world";
          const id = "custom-" + config.type;
          const files = [
            { name: "main-a.ino", board: 1, code: sketches[0] },
            { name: "main-b.ino", board: 2, code: sketches[1] }
          ];
          selectProject(workspace, id, { files, name: name || id, config });
          const project = currentProject(); project.model = config.type; project.example = config.type === "car" ? "traffic-world" : config.type === "arm" ? "arm-cargo" : "lights-buttons";
          root.IDEEditorBridge.setProject(project);persist();
        } finally { busy = false; }
      };
    }

    byId("worldProjectSelect").addEventListener("change", event => {
      const next = event.target.value;
      if (next) syncWorldProject(next);
    });
    byId("filename").addEventListener("input", () => { const project = currentProject(); if (project) { project.name = byId("filename").value.slice(0, 80); persist(); } });
    byId("workspaceMainTabs").addEventListener("click", event => {
      const button = event.target.closest("[data-workspace]"); if (button) selectWorkspace(button.dataset.workspace);
    });
    byId("workspaceMainTabs").addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const tabs = [...byId("workspaceMainTabs").querySelectorAll("[data-workspace]")];
      const i = tabs.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (i + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
      tabs[next].focus(); tabs[next].click();
    });
    document.addEventListener("keydown", event => {
      const target = event.target;
      const editingField = target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (event.ctrlKey && event.altKey && !event.shiftKey && !event.metaKey && /^[123]$/.test(event.key)) {
        event.preventDefault(); selectWorkspace(["arduino", "world", "boards"][Number(event.key) - 1]); return;
      }
      if (event.ctrlKey && event.altKey && !event.shiftKey && !event.metaKey && event.key === "Enter") { event.preventDefault(); root.runSimulator(); return; }
      if (event.ctrlKey && event.altKey && !event.shiftKey && !event.metaKey && event.key.toLowerCase() === "c") { event.preventDefault(); root.IDEBuilder.compile(); return; }
      if (event.ctrlKey && event.altKey && !event.shiftKey && !event.metaKey && event.key.toLowerCase() === "b") { event.preventDefault(); root.IDEBuilder.open(); return; }
      if (event.key === "F5" && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); root.runSimulator(); return; }
      if (event.key === "F4" && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); root.IDEBuilder.compile(); return; }
      if (event.key === "F3" && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); root.IDEBuilder.open(); return; }
      if (event.ctrlKey && event.altKey && !event.metaKey && !editingField && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
        event.preventDefault(); moveFile(event.key === "ArrowRight" ? 1 : -1);
      }
    }, true);
  }

  function moveFile(direction) {
    const project = currentProject();
    if (!project?.files.length) return;
    const index = project.files.findIndex(file => file.id === project.activeId);
    const next = (index + direction + project.files.length) % project.files.length;
    activateFile(project.files[next].id);
  }

  function boot() {
    if (ready || !root.IDEEditorBridge || !byId("editor")) return;
    state = createState(); ready = true;
    if (!["arduino", "world", "boards"].includes(state.active)) state.active = "arduino";
    wrapLegacyActions();
    applyCurrentFile(); render(); persist();
  }

  root.IDEFileTabs = {
    boot,
    activeWorkspace: () => state?.active || "arduino",
    currentProject: () => currentProject(),
    saveEditorCode(code) {
      if (!ready || busy) return false;
      const file = currentFile(); const project = currentProject();
      if (!file || !project) return false;
      file.code = String(code ?? ""); project.name = byId("filename")?.value || project.name;
      if (state.active !== "arduino") {
        const live = root.IDEEditorBridge.read(); file.board = live.board;
        project.pair = live.pair;
        const codes = { 1: sourceForBoard(1), 2: sourceForBoard(2) };
        codes[live.board] = project.files.filter(item => item.board === live.board && /\.ino$/i.test(item.name)).map(item => item.code).join("\n\n");
        root.IDEEditorBridge.setBoardSketches(codes);
      }
      persist(); return true;
    },
    compileFiles: fileList,
    sourceForBoard,
    openSimulator: runInFrame,
    newFile: addFile,
    closeFile: removeFile,
    activateFile,
    activateBoard: switchBoard,
    selectWorkspace,
    selectProject,
    exportProject,
    importProject
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else queueMicrotask(boot);
})();
