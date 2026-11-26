# Changelog

What changed in OctoShaper Studio, newest first. The studio shows this page under Help ▸ What's new.

OctoShaper Studio is a new product, so its versions start at 1.0, apart from OctoShaper Classic's. Versions follow [semantic versioning](https://semver.org): within 1.x your `.octo` files keep opening. The early versions ended in `-experimental.N`.

## 1.0.0 (2026-11-18)

OctoShaper Studio 1.0: no longer experimental. The web studio stays free, and OctoShaper Studio Pro adds the desktop app and the Unity, Godot, web games and C API integrations.

- **A tour.** The first visit starts a two-minute tour of the studio on the Hello sample: the 3D view, params, the graph, the code, adding a node and exporting, with one small thing to try at each step. Help ▸ Take the tour shows it again. View ▸ Project panel (Alt+0) shows or hides the project panel, and opens the samples project when no project is open.
- **The samples project.** Seventeen samples in five groups, each about one thing: getting started, shapes and geometry, instancing and growth, images and materials, tools and hand work. File ▸ Open sample ▸ Samples project shows them all in a panel beside your documents, with a line about each. New: Playground (every kind of shape), Lighthouse (textures with no unwrapping, a curve, glass and a glowing lamp), Night market (words as images, a PNG picture, toon and unlit materials, paint by hand), Poster and Rope bridge (every kind of handle in the 3D view). Terrain, Keep and Street were folded into the others.
- **A new welcome page**, with the samples in their groups and the tour.
- **A compact layout.** Much more room for the model, the graph and the code: a thin menu line, panels edge to edge, one thin bar per group with its tabs and its buttons side by side, flat buttons, smaller nodes, and quieter Params cards and stats over the views.
- **Tidier windows.** The 3D view's bar and its params fit narrow windows, the stats line shortens instead of running off the edge, position and bounds fields show their whole numbers, and the graph fits its nodes above the params card when it opens.

## 1.0.0-experimental.1 (2026-11-12)

The first public version of OctoShaper Studio, a rebuild of OctoShaper from scratch that runs in the browser: free, with nothing to install and no account.

- **Three views of one file.** Every document is OctoLang code, shown as a node graph, as text and in 3D. Edit any of them and the others follow.
- **Procedural shapes.** Boxes and other shapes; outlines cut, fused, revolved, swept and lofted into solids; lines, grids, scatter, splits and repeats; bends, chips, wear and smoothing.
- **Textures and materials.** Image nodes that work out every pixel from a formula, filters (blur, warp, edges, shade, tile, palette), painted images and brushstrokes, and preset materials.
- **Growth.** Ivy and moss that grow over other shapes.
- **Building and painting by hand.** Pick a shape in the 3D view to move, turn or scale it; place cells with the stamp; paint straight onto images.
- **Params you can grab.** Numbers, positions, bounds (a box with a handle on each side), point lists, curves and cells, each with its own view in Params and its handles in the 3D view.
- **Reuse.** A file can use other files as nodes.
- **Export.** glTF (`.glb` and `.gltf`), pictures (`.png`) and the code itself. What you export is yours to use for anything, commercially included.
- **Samples.** Fifteen samples under File ▸ Open sample, from a single box to a hand-painted diorama.

Known limits of this version:

- Needs a recent desktop browser with WebGL 2 (Chrome, Edge, Firefox or Safari 16.4 and later). Phones and tablets can open it, but it is made for a mouse and keyboard.
- Saving back to the same file works in Chrome and Edge. Other browsers download a copy instead.
- Files you open stay on your computer. The studio keeps your open documents in the browser between visits, so clearing the site's data closes them: save what you want to keep.
