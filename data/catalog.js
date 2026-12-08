window.CUB_PROTOCOLS = [
  {
    slug: "panda-imaging-demo",
    title: "PANDA imaging demo",
    summary:
      "Moves a camera to two wells, captures a lit image, and demonstrates the packaged image-well sequence.",
    category: "Imaging",
    equipment: ["CubXL/PANDA gantry", "Camera", "White-light channel"],
    materials: ["Dry well plate or imaging target"],
    steps: [
      { title: "Home", body: "Home the gantry before imaging." },
      {
        title: "Capture A1",
        body: "Move the camera to A1, set white light to brightness 5, and capture an image labeled a1_white5.",
      },
      {
        title: "Capture B1",
        body: "Run image_well at B1 with a 30 mm image height. The command handles lights-off and retract cleanup.",
      },
    ],
    file: "files/imaging_demo.yaml",
    source:
      "https://github.com/Ursa-Laboratories/CubOS/blob/6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6/packages/core/configs/protocol/panda/imaging_demo.yaml",
    revision: "6e5cffe",
    date: "2026-11-22",
    author: "Ursa Labs",
    tags: ["camera", "lights", "dry-run", "PANDA"],
    status:
      "Dry-run ready. Physical camera focus and framing require local verification.",
  },
  {
    slug: "water-well-rinse",
    title: "Water well rinse",
    summary:
      "Rinses one plate well with water, flushes the pipette, and clears residual liquid before tip disposal.",
    category: "Liquid handling",
    equipment: ["CubXL/PANDA gantry", "Pipette", "Tip rack", "Waste position"],
    materials: [
      "Water",
      "ITO-PAMA plate or compatible well plate",
      "Pipette tips",
    ],
    steps: [
      { title: "Pick a tip", body: "Home, then pick a tip from tip_rack.A2." },
      {
        title: "Rinse A1",
        body: "Fill and remove 200 µL from ito_pama_plate.A1 for three cycles using the named water stock.",
      },
      {
        title: "Flush and clear",
        body: "Flush the pipette once with 200 µL water, clear the well, drop the tip, and home.",
      },
    ],
    file: "files/well_rinse_water.yaml",
    source:
      "https://github.com/Ursa-Laboratories/CubOS/blob/6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6/packages/core/configs/protocol/panda/well_rinse_water.yaml",
    revision: "6e5cffe",
    date: "2026-11-22",
    author: "Ursa Labs",
    tags: ["water", "rinse", "pipette", "mock-mode", "PANDA"],
    status:
      "Mock-mode example. It requires a locally calibrated deck and explicit liquid-safety checks before hardware use.",
  },
  {
    slug: "panda-position-tour",
    title: "PANDA position tour",
    summary:
      "A hover-only bring-up tour that visits representative deck targets without aspirating or dispensing.",
    category: "Dry bring-up",
    equipment: ["CubXL/PANDA gantry", "Camera reference mount"],
    materials: ["Configured deck targets"],
    steps: [
      { title: "Home", body: "Home at the start of the tour." },
      {
        title: "Visit targets",
        body: "Hover at plate, tip-rack, stock, waste, electrode, and tip-disposal positions at the configured safe Z.",
      },
      { title: "Return home", body: "Home again after the final target." },
    ],
    file: "files/position_tour.yaml",
    source:
      "https://github.com/Ursa-Laboratories/CubOS/blob/6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6/packages/core/configs/protocol/panda/position_tour.yaml",
    revision: "6e5cffe",
    date: "2026-11-22",
    author: "Ursa Labs",
    tags: ["dry-run", "bring-up", "hover", "PANDA"],
    status:
      "Dry positional tour. Check calibration, clearance, and emergency-stop readiness locally.",
  },
  {
    slug: "panda-safe-move",
    title: "PANDA safe move",
    summary:
      "A minimal signed-frame motion check that homes the gantry, makes a short XY move near home, and returns.",
    category: "Dry bring-up",
    equipment: ["CubXL/PANDA gantry", "Camera reference mount"],
    materials: ["Clear work envelope"],
    steps: [
      {
        title: "Preflight",
        body: "Confirm homing, the preflight checks, a clear work envelope, retracted tooling, and an accessible E-stop.",
      },
      {
        title: "Move",
        body: "Home, move to the configured near-home park position at the safe ceiling, then home again.",
      },
    ],
    file: "files/safe_move.yaml",
    source:
      "https://github.com/Ursa-Laboratories/CubOS/blob/6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6/packages/core/configs/protocol/panda/safe_move.yaml",
    revision: "6e5cffe",
    date: "2026-11-22",
    author: "Ursa Labs",
    tags: ["dry-run", "bring-up", "gantry", "PANDA"],
    status:
      "Bring-up example. Complete site-specific calibration and preflight checks before using hardware.",
  },
  {
    slug: "filmetrics-noncontact-scan",
    title: "Filmetrics non-contact scan",
    summary:
      "Measures each well of a 96-well plate with the Filmetrics instrument 10 mm above the plate surface.",
    category: "Optical measurement",
    equipment: ["Cub gantry", "Filmetrics instrument"],
    materials: ["Plate with a compatible measurement surface"],
    steps: [
      {
        title: "Position",
        body: "Approach plate_1 in the deck-origin frame at the configured non-contact height.",
      },
      {
        title: "Measure",
        body: "Measure A1 through H12 in row-major order. Both the measurement and interwell scan heights are 10 mm.",
      },
    ],
    file: "files/scan.yaml",
    source:
      "https://github.com/Ursa-Laboratories/CubOS/blob/6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6/packages/core/configs/protocol/filmetrics/scan.yaml",
    revision: "6e5cffe",
    date: "2026-11-22",
    author: "Ursa Labs",
    tags: ["filmetrics", "optical", "non-contact", "measurement"],
    status:
      "Example configuration. Check instrument availability, calibration, and plate clearance locally.",
  },
  {
    slug: "offline-pipette-transfer",
    title: "Offline pipette transfer",
    summary:
      "A digital-simulation fixture that picks up a tip, transfers 50 µL between wells, blows out, and drops the tip.",
    category: "Liquid handling",
    equipment: [
      "CubXL simulated gantry",
      "Offline Opentrons P300 pipette",
      "96-well plate",
      "Tip rack",
    ],
    materials: ["Simulated samples"],
    steps: [
      {
        title: "Pick a tip",
        body: "Home and pick up a disposable tip from tip_rack.A1.",
      },
      {
        title: "Transfer",
        body: "Transfer 50 µL from plate.A1 to plate.B1 using the fixture's explicit source and destination heights.",
      },
      {
        title: "Finish",
        body: "Blow out above plate.B1, drop the tip into disposal, and home.",
      },
    ],
    file: "files/pipette-transfer.yaml",
    source:
      "https://github.com/Ursa-Laboratories/CubOS/blob/6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6/packages/core/tests/fixtures/configs/pipette_tip_transfer/protocol.yaml",
    revision: "6e5cffe",
    date: "2026-11-22",
    author: "Ursa Labs",
    tags: ["transfer", "pipette", "offline", "digital-sim"],
    status:
      "Offline-only fixture configured for /dev/null. Use the supplied gantry and deck for simulation.",
  },
  {
    slug: "offline-multi-dispense",
    title: "Offline multi-dispense",
    summary:
      "A digital-simulation example that distributes 100 µL from one source well into three destinations.",
    category: "Liquid handling",
    equipment: [
      "CubXL simulated gantry",
      "Offline pipette",
      "96-well plate",
      "Tip rack",
    ],
    materials: ["Simulated samples"],
    steps: [
      {
        title: "Pick a tip",
        body: "Home and pick up a disposable tip from tip_rack.A1.",
      },
      {
        title: "Dispense",
        body: "Dispense 20 µL to B1, 30 µL to C1, and 50 µL to D1 from plate.A1.",
      },
      { title: "Finish", body: "Drop the tip into disposal and home." },
    ],
    file: "files/multi-dispense.yaml",
    source:
      "https://github.com/Ursa-Laboratories/CubOS/blob/6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6/packages/core/tests/fixtures/configs/pipette_tip_transfer/multi_dispense.yaml",
    revision: "6e5cffe",
    date: "2026-11-22",
    author: "Ursa Labs",
    tags: ["multi-dispense", "pipette", "offline", "digital-sim"],
    status:
      "Offline-only example. Use the adjacent fixture gantry and deck files for digital simulation.",
  },
];
