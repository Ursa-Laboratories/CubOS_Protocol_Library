(() => {
  const store = {
    read(key, fallback) {
      try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : fallback;
      } catch {
        return fallback;
      }
    },
    write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* Current-page state remains usable. */
      }
    },
  };
  const savedKey = "ursa.protocols.saved.v1";
  let saved = new Set(store.read(savedKey, []));
  function paintSaves() {
    document.querySelectorAll("[data-save]").forEach((button) => {
      const active = saved.has(button.dataset.save);
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute(
        "aria-label",
        (active ? "Unsave " : "Save ") + button.dataset.title,
      );
      button.title = active ? "Remove from saved protocols" : "Save protocol";
      const label = button.querySelector("span");
      if (label) label.textContent = active ? "Saved" : "Save protocol";
    });
  }
  let refreshList = () => {};
  document.querySelectorAll("[data-save]").forEach((button) =>
    button.addEventListener("click", () => {
      const slug = button.dataset.save;
      if (saved.has(slug)) saved.delete(slug);
      else saved.add(slug);
      store.write(savedKey, [...saved]);
      paintSaves();
      refreshList();
    }),
  );
  window.addEventListener("storage", (event) => {
    if (event.key === savedKey || event.key === null) {
      saved = new Set(store.read(savedKey, []));
      paintSaves();
      refreshList();
    }
  });
  paintSaves();
  const search = document.querySelector("#search");
  if (search) {
    const list = document.querySelector(".records");
    const rows = Array.from(list.children);
    const facets = [...document.querySelectorAll(".facet")];
    const savedFilter = document.querySelector("#saved-filter");
    const collection = document.querySelector("#mobile-collection");
    const sort = document.querySelector("#sort");
    const params = new URLSearchParams(location.search);
    let category = facets.some(
      (b) => b.dataset.category === params.get("category"),
    )
      ? params.get("category")
      : "";
    let onlySaved = params.get("view") === "saved";
    search.value = params.get("q") || "";
    if (Array.from(sort.options).some((o) => o.value === params.get("sort")))
      sort.value = params.get("sort");
    const normalize = (value) =>
      value.toLocaleLowerCase().normalize("NFKD").trim();
    refreshList = () => {
      const words = normalize(search.value).split(/\s+/).filter(Boolean);
      let count = 0;
      for (const row of rows) {
        row.hidden =
          (category && row.dataset.category !== category) ||
          (onlySaved && !saved.has(row.dataset.slug)) ||
          !words.every((word) => normalize(row.dataset.search).includes(word));
        if (!row.hidden) count++;
      }
      const ordered = rows.slice();
      if (sort.value === "az")
        ordered.sort((a, b) =>
          a
            .querySelector("h3")
            .textContent.localeCompare(b.querySelector("h3").textContent),
        );
      if (sort.value === "newest")
        ordered.sort((a, b) => b.dataset.date.localeCompare(a.dataset.date));
      ordered.forEach((row) => list.append(row));
      for (const facet of facets)
        facet.setAttribute(
          "aria-pressed",
          String(!onlySaved && facet.dataset.category === category),
        );
      savedFilter.setAttribute("aria-pressed", String(onlySaved));
      collection.value = onlySaved ? "__saved" : category;
      document.querySelector("#list-title").textContent = onlySaved
        ? "Saved protocols"
        : category || "All protocols";
      document.querySelector("#count").textContent =
        count + (count === 1 ? " protocol" : " protocols");
      const empty = document.querySelector("#empty");
      empty.hidden = count !== 0;
      empty.querySelector("h3").textContent =
        onlySaved && !saved.size
          ? "No saved protocols yet"
          : "No matching protocols";
      empty.querySelector("p").textContent =
        onlySaved && !saved.size
          ? "Use the bookmark beside a protocol to keep it on this device."
          : "Try another search or reset your filters.";
      const url = new URL(location.href);
      for (const [key, value] of Object.entries({
        q: search.value.trim(),
        category,
        view: onlySaved ? "saved" : "",
        sort: sort.value === "featured" ? "" : sort.value,
      })) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      if (url.href !== location.href) history.replaceState(null, "", url);
    };
    facets.forEach((button) =>
      button.addEventListener("click", () => {
        category = button.dataset.category;
        onlySaved = false;
        refreshList();
      }),
    );
    savedFilter.addEventListener("click", () => {
      onlySaved = !onlySaved;
      category = "";
      refreshList();
    });
    collection.addEventListener("change", () => {
      onlySaved = collection.value === "__saved";
      category = onlySaved ? "" : collection.value;
      refreshList();
    });
    search.addEventListener("input", refreshList);
    sort.addEventListener("change", refreshList);
    document.querySelector("#reset").addEventListener("click", () => {
      search.value = "";
      category = "";
      onlySaved = false;
      sort.value = "featured";
      refreshList();
    });
    document.addEventListener("keydown", (event) => {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          document.activeElement.tagName,
        )
      ) {
        event.preventDefault();
        search.focus();
      }
    });
    refreshList();
  }
  const detail = document.querySelector("[data-protocol]");
  if (!detail) return;
  const share = document.querySelector("#share");
  share.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      share.textContent = "Link copied";
    } catch {
      window.prompt("Copy the protocol link", location.href);
    }
  });
  const key =
    "ursa.protocols.stages." +
    detail.dataset.protocol +
    "." +
    detail.dataset.revision;
  const boxes = [...document.querySelectorAll("[data-stage]")];
  const checked = new Set(store.read(key, []));
  const reset = document.querySelector("#clear-progress");
  function progress() {
    const completed = boxes
      .filter((box) => box.checked)
      .map((box) => box.dataset.stage);
    document.querySelector("#stage-progress").textContent =
      completed.length + " of " + boxes.length + " stages checked";
    reset.hidden = !completed.length;
    store.write(key, completed);
  }
  for (const box of boxes) {
    box.checked = checked.has(box.dataset.stage);
    box.addEventListener("change", progress);
  }
  reset.addEventListener("click", () => {
    boxes.forEach((box) => (box.checked = false));
    progress();
  });
  progress();
})();
