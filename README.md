# CUB protocol library

This repository publishes the CUB protocol library at [protocols.ursalabs.ai](https://protocols.ursalabs.ai/). Download the protocol YAML from [files/](files/) or open a protocol on the site to see its setup and deck map.

## Review a contribution

The contribution editor keeps drafts on the contributor's device. The contributor chooses whether to open a public GitHub issue and share their method with maintainers.

For an accepted method, publish the reviewed YAML in its source repository. Copy that exact revision into files/ with its license notice. Add its title, stable slug, category, equipment, materials, method stages, validation notes and pinned source URL to data/catalog.js. Keep offline fixtures explicitly identified. The revision date is the source snapshot date.

For each protocol, record the paired gantry and deck paths in data/setups.json and copy the exact files under files/setup/ with their paths relative to packages/core. Add the initial fluid inventory for examples that require it. Include a short note if the layout uses estimated, simulated or imported coordinates.

The setup view derives labware positions from the pinned CubOS deck loader. To refresh the maps after changing a setup, use an isolated Python environment with the matching public CubOS revision installed. From this repository root, run:

```sh
python3 -m venv /tmp/cub-deck-build
/tmp/cub-deck-build/bin/python -m pip install 'cubos @ git+https://github.com/Ursa-Laboratories/CubOS.git@6e5cffe49e32639c3cb2b8c0499521d9fc3af2b6#subdirectory=packages/core'
PYTHON=/tmp/cub-deck-build/bin/python node build.mjs --refresh-decks
```

Commit data/deck-maps.json with its source files. The ordinary page build checks the fingerprint of the gantry, deck and protocol inputs. To rebuild and preview without reinstalling CubOS:

```sh
node build.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ to review your changes. Include the generated library index, method pages and sitemap in your pull request.

## Publishing

Each push to `main` runs `node build.mjs --publish` and publishes the generated `dist/` directory to GitHub Pages. Pull requests run the same build. The existing Vercel project `ursa-cub-protocols` forwards the public domain to this repository's Pages site. Only changes to [the domain routes](hosting/vercel.json) require a Vercel deployment from `hosting/`.
