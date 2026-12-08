(() => {
  const view = document.querySelector(".deck-view");
  if (!view) return;
  const select = view.querySelector("#dv-select");
  const output = view.querySelector(".dv-readout");
  const marker = view.querySelector(".dv-focus");
  const items = [...view.querySelectorAll("[data-dv-item]")];

  function inspect() {
    const { dataset } = select.selectedOptions[0];
    for (const item of items) {
      const active = select.value === "item-" + item.dataset.dvItem;
      item.classList.toggle("selected", active);
      item.setAttribute("aria-pressed", String(active));
    }
    marker.setAttribute("visibility", dataset.cx ? "visible" : "hidden");
    if (dataset.cx) {
      marker.setAttribute("cx", dataset.cx);
      marker.setAttribute("cy", dataset.cy);
      output.textContent = "X " + dataset.x + " mm · Y " + dataset.y + " mm";
    } else {
      output.textContent = dataset.count
        ? dataset.count + (dataset.count === "1" ? " position" : " positions")
        : "";
    }
  }
  select.addEventListener("change", inspect);
  view.querySelector(".dv-marks").addEventListener("click", (event) => {
    const target = event.target.closest("[data-dv-target]");
    if (!target) return;
    select.value = "target-" + target.dataset.dvTarget;
    inspect();
  });
  for (const item of items) {
    const activate = () => {
      select.value = "item-" + item.dataset.dvItem;
      inspect();
    };
    item.addEventListener("click", activate);
    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
  }
  inspect();
})();
