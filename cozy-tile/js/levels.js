/* COZY TILE: CAFE MATCH — stage definitions and board generation */
(function (global) {
  'use strict';

  /* Every layer is drawn on the same unit grid; each higher layer is one cell
     smaller and offset by half a tile, so it stacks over the corners below.
     `target` trims the position list down to a tile count divisible by three. */
  var STAGES = [
    { dims: [[4, 5], [3, 4]],                                        target: 30, types: 5,  boosters: { undo: 2, remove3: 2, shuffle: 2 } },
    { dims: [[5, 5], [4, 4], [3, 3]],                                target: 48, types: 7,  boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[5, 6], [4, 5], [3, 4]],                                target: 60, types: 7,  boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4]],                                target: 72, types: 7,  boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3]],                        target: 78, types: 8,  boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3]],                        target: 81, types: 9,  boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3]],                        target: 84, types: 10, boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3], [2, 2]],                target: 87, types: 11, boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3], [2, 2]],                target: 90, types: 12, boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3], [2, 2], [1, 1]],        target: 90, types: 12, boosters: { undo: 2, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3], [2, 2], [1, 1]],        target: 90, types: 12, boosters: { undo: 1, remove3: 1, shuffle: 1 } },
    { dims: [[6, 6], [5, 5], [4, 4], [3, 3], [2, 2], [1, 1]],        target: 90, types: 12, boosters: { undo: 1, remove3: 1, shuffle: 1 } }
  ];

  var ENDLESS_DIMS = [[6, 6], [5, 5], [4, 4], [3, 3], [2, 2], [1, 1]];

  function shuffleArray(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  /* Build the raw position list for a stage shape. */
  function buildPositions(dims, target) {
    var layers = dims.map(function (d, L) {
      var cols = d[0], rows = d[1];
      var ox = L * 0.5, oy = L * 0.5;
      var out = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          out.push({ layer: L, x: ox + c, y: oy + r });
        }
      }
      return out;
    });

    var all = [];
    layers.forEach(function (l) { all = all.concat(l); });
    var count = all.length;
    if (count <= target) { return all; }

    var cx = 0, cy = 0;
    all.forEach(function (p) { cx += p.x + 0.5; cy += p.y + 0.5; });
    cx /= count; cy /= count;

    function dist(p) {
      var dx = p.x + 0.5 - cx, dy = p.y + 0.5 - cy;
      return dx * dx + dy * dy;
    }

    /* a tiny overhang is taken off the base rim, so the pyramid keeps its peak */
    var excess = count - target;
    if (excess <= 2 && layers[0].length > excess) {
      layers[0].sort(function (a, b) { return dist(b) - dist(a); });
      while (count > target && layers[0].length) { layers[0].pop(); count--; }
    }

    /* strip the outer tiles of the highest layer first, so the shape keeps a
       dense middle and a tidy outline */
    for (var L = layers.length - 1; L >= 0 && count > target; L--) {
      var layer = layers[L];
      layer.sort(function (a, b) { return dist(b) - dist(a); });
      while (layer.length && count > target) { layer.pop(); count--; }
    }
    /* if the stack was still too tall, trim the base layer's rim too */
    for (var M = 0; M < layers.length && count > target; M++) {
      var lay = layers[M];
      lay.sort(function (a, b) { return dist(b) - dist(a); });
      while (lay.length && count > target) { lay.pop(); count--; }
    }

    var kept = [];
    layers.forEach(function (l) { kept = kept.concat(l); });
    return kept;
  }

  /* Split `count` tiles across `typeCount` icons so every icon count is a
     multiple of three — that is what keeps every stage clearable. */
  function assignTypes(count, typeCount) {
    var triples = Math.floor(count / 3);
    var types = Math.min(typeCount, triples);
    var perType = new Array(types);
    var base = Math.floor(triples / types);
    var extra = triples % types;
    for (var i = 0; i < types; i++) {
      perType[i] = (base + (i < extra ? 1 : 0)) * 3;
    }
    var list = [];
    for (var t = 0; t < types; t++) {
      for (var n = 0; n < perType[t]; n++) { list.push(t); }
    }
    return shuffleArray(list);
  }

  /* Public: full level data for a stage number (1-based). Stage 13+ is endless. */
  function levelFor(stage) {
    var def;
    if (stage <= STAGES.length) {
      def = STAGES[stage - 1];
    } else {
      var bump = Math.min(2, Math.floor((stage - STAGES.length - 1) / 3));
      def = {
        dims: ENDLESS_DIMS,
        target: 90,
        types: 12,
        boosters: { undo: 1 + (bump > 0 ? 1 : 0), remove3: 1, shuffle: 1 }
      };
    }

    var positions = buildPositions(def.dims, def.target);
    /* keep the total a multiple of three even after trimming */
    var total = positions.length - (positions.length % 3);
    if (positions.length !== total) { positions = positions.slice(0, total); }

    var types = assignTypes(total, def.types);
    /* give each position its icon */
    var tiles = positions.map(function (p, i) {
      return { layer: p.layer, x: p.x, y: p.y, type: types[i] };
    });

    var maxX = 0, maxY = 0, minX = Infinity, minY = Infinity;
    tiles.forEach(function (t) {
      if (t.x < minX) { minX = t.x; }
      if (t.y < minY) { minY = t.y; }
      if (t.x + 1 > maxX) { maxX = t.x + 1; }
      if (t.y + 1 > maxY) { maxY = t.y + 1; }
    });
    tiles.forEach(function (t) { t.x -= minX; t.y -= minY; });

    var layers = 0;
    tiles.forEach(function (t) { layers = Math.max(layers, t.layer + 1); });

    return {
      stage: stage,
      tiles: tiles,
      extent: { x: maxX - minX, y: maxY - minY },
      layers: layers,
      typeCount: def.types,
      boosters: def.boosters,
      total: tiles.length
    };
  }

  global.CTLevels = { levelFor: levelFor, STAGES: STAGES, ENDLESS_DIMS: ENDLESS_DIMS, assignTypes: assignTypes, buildPositions: buildPositions, shuffleArray: shuffleArray };
})(window);
