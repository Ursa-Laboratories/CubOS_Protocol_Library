"""Resolve static XY previews with the installed CubOS library. No devices are opened."""

import json
import re
import sys
from pathlib import Path

import yaml
from cubos.deck.loader import load_deck_from_yaml

ROOT = Path(__file__).resolve().parent
ITEM_TYPES = {
    "WellPlate": "plate", "WellPlateHolder": "plate", "TipRack": "tips",
    "Vial": "vial", "VialGrid": "vial", "VialHolder": "vial", "TipDisposal": "disposal",
}
WELL = re.compile(r"(?:^|\.)([A-Z]+)([1-9]\d*)$")


def xy(point):
    return (round(point.x, 4), round(point.y, 4))


def map_item(key, labware):
    kind = ITEM_TYPES[type(labware).__name__]
    positions = labware.iter_positions()
    if kind in {"plate", "tips"}:
        locations = {name: p for name, p in positions.items() if WELL.search(name)}
    else:
        # Holders expose an anchor as well as individual vial/slot positions.
        slots = {name: p for name, p in positions.items() if name != "location"}
        locations = slots or positions
    if not locations:
        raise ValueError(f"No displayable positions in {key}")
    label = key.replace("_", " ").capitalize().replace("Ito pama", "ITO-PAMA")
    if getattr(labware, "role", None) in {"stock", "waste", "process"}:
        label = f"{key.upper()} · {labware.role} vial"
    return {"id": key, "label": label, "kind": kind,
            "points": [xy(p) for p in locations.values()], "pointLabels": list(locations)}


def fixed_targets(protocol, deck):
    """Expose explicit XY targets and whole-plate scans in protocol order."""
    named = protocol.get("positions", {})
    targets = []

    def add(reference, action):
        if reference in named:
            x, y = named[reference][:2]
            item = None
        else:
            x, y = xy(deck.resolve_coordinate(reference))
            item = reference.split(".")[0]
        target = {"label": reference, "action": action, "x": x, "y": y}
        if item:
            target["item"] = item
        targets.append(target)

    for step in protocol["protocol"]:
        command, arguments = next(iter(step.items()))
        arguments = arguments or {}
        title = command.replace("_", " ").capitalize()
        if command == "scan":
            plate = arguments["plate"]
            wells = deck.resolve_labware(plate).wells

            def row_major(well):
                row, col = WELL.fullmatch(well).groups()
                return len(row), row, int(col)

            for well in sorted(wells, key=row_major):
                add(f"{plate}.{well}", title)
            continue
        for key in ("position", "well", "source", "destination"):
            if key in arguments:
                action = f"{title} · {key}" if key in {"source", "destination"} else title
                add(arguments[key], action)
        for reference in arguments.get("destinations", []):
            add(reference, "Dispense")
    return targets


def build(entry):
    setup_dir = ROOT / "files/setup"
    gantry = yaml.safe_load((setup_dir / entry["gantry"]).read_text())
    deck = load_deck_from_yaml(
        setup_dir / entry["deck"],
        factory_z_travel_mm=gantry.get("cnc", {}).get("factory_z_travel_mm"),
    )
    protocol = yaml.safe_load((ROOT / entry["protocol"]).read_text())
    limits = gantry["working_volume"]
    return {
        "bounds": [limits[k] for k in ("x_min", "y_min", "x_max", "y_max")],
        "items": [map_item(k, labware) for k, labware in deck.labware.items()],
        "targets": fixed_targets(protocol, deck),
    }


if __name__ == "__main__":
    inputs = json.load(sys.stdin)
    json.dump({entry["slug"]: build(entry) for entry in inputs}, sys.stdout, allow_nan=False)
