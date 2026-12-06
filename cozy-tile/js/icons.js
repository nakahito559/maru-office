/* COZY TILE: CAFE MATCH — inline vector icon set (no external images) */
(function (global) {
  'use strict';

  var TYPES = [
    { key: 'croissant', name: 'Croissant' },
    { key: 'americano', name: 'Americano' },
    { key: 'matcha',    name: 'Matcha Latte' },
    { key: 'cake',      name: 'Strawberry Cake' },
    { key: 'macaron',     name: 'Macaron' },
    { key: 'teapot',    name: 'Teapot' },
    { key: 'donut',     name: 'Donut' },
    { key: 'waffle',    name: 'Waffle' },
    { key: 'pancake',   name: 'Pancake' },
    { key: 'honey',     name: 'Honey Jar' },
    { key: 'pudding',   name: 'Pudding' },
    { key: 'pie',       name: 'Cherry Pie' }
  ];

  var BODY = {
    croissant:
      '<g stroke="#8a5730" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M13 42c-3-6-2-14 4-19 6-6 24-6 30 0 6 5 7 13 4 19-2 4-6.5 5-8.5 1-2-4-6-7-10.5-7s-8.5 3-10.5 7c-2 4-6.5 3-8.5-1z" fill="#e8a854"/>' +
      '<path d="M22 22c-2 6-2 12 1 17" fill="none"/>' +
      '<path d="M32 17v21" fill="none"/>' +
      '<path d="M42 22c2 6 2 12-1 17" fill="none"/>' +
      '</g>',

    americano:
      '<g stroke="#7b5334" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<ellipse cx="32" cy="53" rx="21" ry="4.5" fill="#f0ddc9"/>' +
      '<path d="M17 26h29v13a11.5 11.5 0 0 1-11.5 11.5h-6A11.5 11.5 0 0 1 17 39z" fill="#fffaf2"/>' +
      '<path d="M46.5 30h3a5.5 5.5 0 0 1 0 11h-3" fill="none"/>' +
      '<ellipse cx="31.5" cy="26" rx="14.5" ry="4.8" fill="#6b422a"/>' +
      '<ellipse cx="31.5" cy="25" rx="9" ry="2.6" fill="#8b5a38" stroke="none"/>' +
      '</g>',

    matcha:
      '<g stroke="#5f7d4f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M22 13h20l-2.6 34a7.5 7.5 0 0 1-7.4 6.8 7.5 7.5 0 0 1-7.4-6.8z" fill="#f8fbf4"/>' +
      '<path d="M23.5 33h17l-1.5 14a7.5 7.5 0 0 1-7 6.2 7.5 7.5 0 0 1-7-6.2z" fill="#8fc06b" stroke="none"/>' +
      '<ellipse cx="32" cy="33" rx="8.5" ry="2.8" fill="#fdfef8"/>' +
      '<path d="M39 10l-6 22" stroke="#e08a6a" stroke-width="3.6"/>' +
      '</g>',

    cake:
      '<g stroke="#a8665a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M32 20 48 50H16z" fill="#ffeacb"/>' +
      '<path d="M22.5 38h19l3.4 7H19.1z" fill="#ffc3d2" stroke="none"/>' +
      '<path d="M26.5 30h11l2.2 5.5H24.3z" fill="#ffe2ea" stroke="none"/>' +
      '<circle cx="32" cy="14.5" r="5" fill="#e2576c"/>' +
      '<path d="M32 9.5V7" fill="none"/>' +
      '</g>',

    macaron:
      '<g stroke="#c8828f" stroke-width="2.2" stroke-linejoin="round">' +
      '<path d="M10 27c0-9 9.9-15 22-15s22 6 22 15z" fill="#f8b6c3"/>' +
      '<rect x="9.5" y="25.5" width="45" height="12" rx="5" fill="#fff2dc"/>' +
      '<path d="M10 38c0 9 9.9 15 22 15s22-6 22-15z" fill="#f8b6c3"/>' +
      '<path d="M16 27.5c3 3 8 4.5 16 4.5s13-1.5 16-4.5" fill="none" stroke="#e5a3b0" stroke-width="1.6"/>' +
      '</g>',

    teapot:
      '<g stroke="#6d8b78" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M47 32c8 1 9 12 0 15" fill="none"/>' +
      '<path d="M17 30c-8 1-9 11-3 14" fill="none"/>' +
      '<ellipse cx="32" cy="37" rx="16" ry="14" fill="#cbe3d4"/>' +
      '<path d="M23 22h18a3.2 3.2 0 0 1 0 6.4H23a3.2 3.2 0 0 1 0-6.4z" fill="#abcbba"/>' +
      '<circle cx="32" cy="18.5" r="2.8" fill="#abcbba"/>' +
      '<ellipse cx="32" cy="50" rx="9" ry="2.2" fill="#abcbba" stroke="none"/>' +
      '</g>',

    donut:
      '<g stroke="#a9743a" stroke-width="2.2" stroke-linejoin="round">' +
      '<circle cx="32" cy="32" r="21" fill="#e8b072"/>' +
      '<circle cx="32" cy="32" r="18.5" fill="#f9aebd" stroke="none"/>' +
      '<circle cx="32" cy="32" r="7" fill="#fff8ef"/>' +
      '<g stroke-width="3" stroke-linecap="round">' +
      '<path d="M21.5 21l2.5 2.5" stroke="#7fc47a"/>' +
      '<path d="M41 20l-2.5 2.5" stroke="#f0d060"/>' +
      '<path d="M18.5 37l3 .8" stroke="#8ab6e8"/>' +
      '<path d="M44 36l-3 1" stroke="#e07a5f"/>' +
      '<path d="M30 16.5l1 2.6" stroke="#b98ce0"/>' +
      '<path d="M33 47l-1-2.6" stroke="#7fc47a"/>' +
      '</g></g>',

    waffle:
      '<g stroke="#a9743c" stroke-width="2.2" stroke-linejoin="round">' +
      '<rect x="11" y="11" width="42" height="42" rx="9" fill="#e9be7a"/>' +
      '<g stroke="#c79a54" stroke-width="2">' +
      '<path d="M22.5 14v36M32 14v36M41.5 14v36M14 22.5h36M14 32h36M14 41.5h36"/>' +
      '</g>' +
      '<path d="M26 18c5-2 9 2 13 0v9c-4 3-9 0-13 3z" fill="#b8742a" stroke="none" opacity=".85"/>' +
      '</g>',

    pancake:
      '<g stroke="#a87a3f" stroke-width="2.2" stroke-linejoin="round">' +
      '<ellipse cx="32" cy="47" rx="21" ry="7" fill="#dba55f"/>' +
      '<ellipse cx="32" cy="41" rx="20" ry="6.5" fill="#e8b877"/>' +
      '<ellipse cx="32" cy="34.5" rx="20" ry="6.5" fill="#efc68d"/>' +
      '<ellipse cx="32" cy="28" rx="19" ry="6" fill="#f4d3a2"/>' +
      '<rect x="24.5" y="17.5" width="15" height="7.5" rx="2.5" fill="#fff3b8" stroke="#c9a03f"/>' +
      '<path d="M30 24.5c0 2.5 4 2.5 4 0" fill="#fff3b8" stroke="#c9a03f" stroke-width="1.6"/>' +
      '<path d="M21 27c4 5 8-2 11 0 3 2 8 4 12 0" fill="none" stroke="#b06f1e" stroke-width="3.2"/>' +
      '</g>',

    honey:
      '<g stroke="#b07a22" stroke-width="2.2" stroke-linejoin="round">' +
      '<rect x="18" y="25" width="27" height="27" rx="9" fill="#f7bd45"/>' +
      '<rect x="20" y="17" width="23" height="8" rx="4" fill="#dba94e"/>' +
      '<rect x="22" y="35" width="19" height="11" rx="2.5" fill="#fff7e6" stroke="#cfa269"/>' +
      '<path d="M36 46l3.5 6" stroke="#c9953a" stroke-width="3"/>' +
      '<circle cx="40" cy="54" r="2.6" fill="#c9953a"/>' +
      '</g>',

    pudding:
      '<g stroke="#b08157" stroke-width="2.2" stroke-linejoin="round">' +
      '<ellipse cx="32" cy="52" rx="21" ry="5" fill="#efe1cf"/>' +
      '<path d="M22 27h20l4.5 20a6 6 0 0 1-5.9 7h-17a6 6 0 0 1-5.9-7z" fill="#f8dc8f"/>' +
      '<path d="M22 27h20l1.2 5.2c-4 3.4-8.2-2-11.4 0s-7 2.2-10.2-1z" fill="#b06a1c" stroke="none"/>' +
      '<path d="M27 18.5c1.5-3 3-3 3.4 0" fill="none" stroke="#e8b877"/>' +
      '</g>',

    pie:
      '<g stroke="#a8712f" stroke-width="2.2" stroke-linejoin="round">' +
      '<path d="M32 14 50 44Q32 53 14 44z" fill="#e8bd76"/>' +
      '<path d="M32 22l12 20q-12 6-24 0z" fill="#cf5266" stroke="none"/>' +
      '<g stroke="#f6e2b8" stroke-width="2.4">' +
      '<path d="M32 22v21M24 32l16 9M40 32l-16 9"/>' +
      '</g>' +
      '<circle cx="32" cy="22" r="4.5" fill="#d63a52" stroke="#a02b3d"/>' +
      '</g>'
  };

  function svg(typeIndex, extraClass) {
    var t = TYPES[typeIndex % TYPES.length];
    return '<svg viewBox="0 0 64 64" class="ico ' + (extraClass || '') +
      '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      BODY[t.key] + '</svg>';
  }

  global.CTIcons = { TYPES: TYPES, svg: svg, count: TYPES.length };
})(window);
