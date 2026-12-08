(() => {
  const field = (id) => document.getElementById(id);
  const catalog = window.CUB_PROTOCOLS;
  const keyPrefix = "ursa.protocol-draft.v1.";
  const latestKey = "ursa.last-protocol-draft";
  const schema = "cubos-protocol-draft/v1";
  const drafts = new Map();
  let active;
  let durable = true;
  let prepared = null;

  function blank() {
    return {
      schema,
      title: "",
      summary: "",
      category: "",
      author: "",
      tags: [],
      equipment: [],
      materials: [],
      steps: [{ title: "", body: "" }],
      source: "",
      sourceFile: "",
      sourceUrl: "",
      revision: "",
      validation: "",
    };
  }

  function validDraft(draft) {
    if (!draft || draft.schema !== schema) return false;
    const strings = ["title", "summary", "source"];
    const optionalStrings = [
      "category",
      "author",
      "sourceFile",
      "sourceUrl",
      "revision",
      "validation",
    ];
    const lists = ["tags", "equipment", "materials"];
    return (
      strings.every((key) => typeof draft[key] === "string") &&
      optionalStrings.every(
        (key) => draft[key] == null || typeof draft[key] === "string",
      ) &&
      lists.every(
        (key) =>
          Array.isArray(draft[key]) &&
          draft[key].every((item) => typeof item === "string"),
      ) &&
      Array.isArray(draft.steps) &&
      draft.steps.length > 0 &&
      draft.steps.every(
        (step) =>
          step &&
          typeof step.title === "string" &&
          typeof step.body === "string",
      )
    );
  }

  function loadSaved() {
    try {
      for (const key of Object.keys(localStorage).filter((key) =>
        key.startsWith(keyPrefix),
      )) {
        try {
          const draft = JSON.parse(localStorage.getItem(key));
          if (validDraft(draft)) drafts.set(key.slice(keyPrefix.length), draft);
        } catch {
          /* Other intact drafts can still be opened. */
        }
      }
      return localStorage.getItem(latestKey);
    } catch {
      durable = false;
      return null;
    }
  }

  function options() {
    field("draft-select").replaceChildren(
      ...Array.from(
        drafts,
        ([id, draft]) =>
          new Option(
            draft.title || "Untitled method",
            id,
            false,
            id === active,
          ),
      ),
    );
  }

  function persist() {
    try {
      localStorage.setItem(
        keyPrefix + active,
        JSON.stringify(drafts.get(active)),
      );
      localStorage.setItem(latestKey, active);
      durable = true;
    } catch {
      durable = false;
    }
    field("save-status").textContent = durable
      ? "Saved on this device"
      : "Browser storage unavailable. Export JSON to keep this draft.";
  }

  function clearPrepared() {
    prepared = null;
    field("review-output").hidden = true;
    field("review-json").value = "";
    field("review-link").replaceChildren();
    field("review-status").textContent = "";
    field("review-file").open = false;
  }

  function collect() {
    const draft = drafts.get(active);
    for (const key of ["title", "summary", "author", "category", "validation"])
      draft[key] = field(key).value;
    for (const key of ["equipment", "materials", "tags"]) {
      draft[key] = field(key)
        .value.split(key === "tags" ? "," : "\n")
        .map((v) => v.trim())
        .filter(Boolean);
    }
    draft.source = field("source-text").value;
    draft.steps = [...field("steps-list").children].map((row) => ({
      title: row.querySelector("input").value,
      body: row.querySelector("textarea").value,
    }));
    return draft;
  }

  function paintSteps() {
    clearPrepared();
    const steps = drafts.get(active).steps;
    const rows = steps.map((step, index) => {
      const row = document.createElement("div");
      row.className = "step";
      const num = index + 1;
      // Only integer step numbers enter markup. Draft text is assigned as form values.
      row.innerHTML =
        '<span class="step-num">' +
        num +
        '</span><div class="step-fields">' +
        '<label class="field">Step ' +
        num +
        " title<input data-step-title></label>" +
        '<label class="field">Instructions<textarea data-step-body rows="3"></textarea></label></div>' +
        '<div class="step-actions"></div>';
      row.querySelector("input").value = step.title;
      row.querySelector("textarea").value = step.body;
      const actions = row.querySelector(".step-actions");
      for (const [action, label, symbol, disabled] of [
        ["up", "Move up", "↑", index === 0],
        ["down", "Move down", "↓", index === steps.length - 1],
        ["remove", "Remove", "×", steps.length === 1],
      ]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "iconbtn";
        button.dataset.action = action;
        button.dataset.index = index;
        button.setAttribute("aria-label", label + " step " + num);
        button.textContent = symbol;
        button.disabled = disabled;
        actions.append(button);
      }
      return row;
    });
    field("steps-list").replaceChildren(...rows);
  }

  function openDraft(id) {
    active = id;
    const draft = drafts.get(id);
    if (
      ![...field("category").options].some(
        (option) => option.value === draft.category,
      )
    ) {
      field("category").add(new Option(draft.category, draft.category));
    }
    for (const key of ["title", "summary", "category", "author", "validation"])
      field(key).value = draft[key] || "";
    for (const key of ["equipment", "materials", "tags"])
      field(key).value = draft[key].join(key === "tags" ? ", " : "\n");
    field("source-text").value = draft.source;
    field("source-file").value = "";
    field("file-name").textContent = draft.sourceFile || "No file chosen";
    field("summary-count").textContent = draft.summary.length + " / 280";
    document.querySelectorAll(".error, #form-message").forEach((el) => {
      el.textContent = "";
    });
    paintSteps();
    options();
    persist();
    const url = new URL(location.href);
    url.searchParams.delete("from");
    url.searchParams.set("draft", id);
    history.replaceState(null, "", url);
  }

  function create(draft) {
    const id = crypto.randomUUID();
    drafts.set(id, draft);
    openDraft(id);
  }

  function fileName(title) {
    return (
      title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 70)
        .replace(/^-|-$/g, "") || "protocol"
    );
  }

  function contribution(draft) {
    return {
      schema: "cubos-protocol-contribution/v1",
      date: new Date().toISOString().slice(0, 10),
      title: draft.title,
      summary: draft.summary,
      category: draft.category,
      author: draft.author,
      tags: [...draft.tags],
      equipment: [...draft.equipment],
      materials: [...draft.materials],
      steps: draft.steps.map((step) => ({
        title: step.title,
        body: step.body,
      })),
      validation: draft.validation,
      sourceUrl: draft.sourceUrl,
      revision: draft.revision,
      source: draft.source.split("\n"),
    };
  }

  function download(name, text, type) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function prepareReview(event) {
    event.preventDefault();
    const draft = collect();
    const firstMissing = ["title", "summary"].find((key) => !draft[key].trim());
    for (const key of ["title", "summary"]) {
      document.querySelector('[data-error="' + key + '"]').textContent = draft[
        key
      ].trim()
        ? ""
        : "Required";
    }
    const incomplete = draft.steps.findIndex(
      (step) => !step.title.trim() || !step.body.trim(),
    );
    field("steps-error").textContent =
      incomplete < 0
        ? ""
        : "Complete the title and instructions for step " +
          (incomplete + 1) +
          ".";
    field("source-error").textContent = draft.source.trim()
      ? ""
      : "Add the CubOS YAML.";
    if (firstMissing || incomplete >= 0 || !draft.source.trim()) {
      field("form-message").textContent =
        "Complete the required fields before review.";
      (firstMissing
        ? field(firstMissing)
        : incomplete >= 0
          ? field("steps-list").children[incomplete].querySelector("input")
          : field("source-text")
      ).focus();
      return;
    }
    const payload = contribution(draft);
    const json = JSON.stringify(payload, null, 2);
    const basename = fileName(draft.title) + "-" + active.slice(0, 8) + ".json";
    const submission = { json, basename };
    prepared = submission;
    const output = field("review-output");
    field("review-json").value = json;
    output.hidden = false;
    const link = document.createElement("a");
    link.href =
      "https://github.com/Ursa-Laboratories/CubOS_Protocol_Library/new/main/contributions?filename=" +
      encodeURIComponent(basename);
    link.textContent = "Continue on GitHub";
    link.target = "_blank";
    link.rel = "noopener";
    field("review-link").replaceChildren(link);
    field("form-message").textContent = "";
    function showManualCopy() {
      if (prepared !== submission) return;
      field("review-file").open = true;
      field("review-status").textContent = "Copy the contribution JSON below.";
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(json).then(() => {
        if (prepared === submission) field("review-status").textContent = "Contribution copied.";
      }, showManualCopy);
    } else {
      showManualCopy();
    }
  }

  field("draft-select").addEventListener("change", (e) =>
    openDraft(e.target.value),
  );
  field("new-draft").addEventListener("click", () => {
    create(blank());
    field("title").focus();
  });
  field("protocol-form").addEventListener("input", (e) => {
    if (e.target.type === "file") return;
    clearPrepared();
    collect();
    if (e.target.id === "title")
      field("draft-select").selectedOptions[0].text =
        e.target.value || "Untitled method";
    if (e.target.id === "summary")
      field("summary-count").textContent = e.target.value.length + " / 280";
    field("form-message").textContent = "";
    persist();
  });
  field("add-step").addEventListener("click", () => {
    collect().steps.push({ title: "", body: "" });
    paintSteps();
    persist();
    field("steps-list").lastElementChild.querySelector("input").focus();
  });
  field("steps-list").addEventListener("click", (e) => {
    const button = e.target.closest("button[data-action]");
    if (!button) return;
    const steps = collect().steps;
    const index = Number(button.dataset.index);
    if (button.dataset.action === "remove") steps.splice(index, 1);
    else {
      const dest = index + (button.dataset.action === "up" ? -1 : 1);
      [steps[index], steps[dest]] = [steps[dest], steps[index]];
    }
    paintSteps();
    persist();
  });
  field("import-draft").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    clearPrepared();
    const target = active;
    try {
      const draft = JSON.parse(await file.text());
      if (target !== active || e.target.files[0] !== file) return;
      if (!validDraft(draft)) throw Error();
      create({ ...blank(), ...draft });
    } catch {
      if (target !== active || e.target.files[0] !== file) return;
      field("form-message").textContent =
        "Choose a JSON draft exported from this editor.";
    }
    e.target.value = "";
  });
  field("source-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    clearPrepared();
    const target = active;
    try {
      const source = await file.text();
      if (target !== active || e.target.files[0] !== file) return;
      clearPrepared();
      drafts.get(active).sourceFile = file.name;
      field("source-text").value = source;
      field("file-name").textContent = file.name;
      collect();
      persist();
    } catch {
      if (target !== active || e.target.files[0] !== file) return;
      field("form-message").textContent = "The file could not be read.";
    }
  });
  field("download-draft").addEventListener("click", () => {
    const draft = collect();
    download(
      fileName(draft.title) + "-draft.json",
      JSON.stringify(draft, null, 2),
      "application/json",
    );
  });
  field("download-review").addEventListener("click", () => {
    if (!prepared) return;
    download(prepared.basename, prepared.json, "application/json");
  });
  field("protocol-form").addEventListener("submit", prepareReview);

  async function start() {
    const last = loadSaved();
    const params = new URLSearchParams(location.search);
    const base = catalog.find((p) => p.slug === params.get("from"));
    if (!base) {
      const id = params.get("draft");
      if (drafts.has(id)) openDraft(id);
      else if (drafts.has(last)) openDraft(last);
      else create(blank());
      return;
    }
    const main = field("main");
    main.inert = true;
    let source = "";
    try {
      const response = await fetch("../" + base.file);
      if (response.ok) source = await response.text();
    } catch {
      /* Metadata remains available for adaptation offline. */
    }
    create({
      ...blank(),
      title: base.title,
      summary: base.summary,
      category: base.category,
      equipment: [...base.equipment],
      materials: [...base.materials],
      tags: [...base.tags],
      steps: base.steps.map((step) => ({ ...step })),
      source,
      sourceFile: source ? base.file.split("/").pop() : "",
      sourceUrl: base.source,
      revision: base.revision,
      validation: "Original protocol: " + base.status,
    });
    main.inert = false;
    if (!source)
      field("form-message").textContent =
        "The original YAML could not be loaded. Attach a copy before submitting.";
  }
  start();
})();
