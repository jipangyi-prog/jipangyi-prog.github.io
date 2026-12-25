/* QR code (byte mode, error level L, mask 0, versions 1-40), written from the ISO/IEC 18004 tables. */
(function () {
  "use strict";
  var ECC = [7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  var NB = [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25];
  function rawModules(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function mul(x, y) { var z = 0, i; for (i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function divisor(deg) {
    var r = [], i, j, root = 1;
    for (i = 0; i < deg - 1; i++) r.push(0);
    r.push(1);
    for (i = 0; i < deg; i++) {
      for (j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = mul(root, 2);
    }
    return r;
  }
  function remainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); });
    return r;
  }
  function make(text) {
    var bytes = Array.from(new TextEncoder().encode(text)), v, cap;
    for (v = 1; v <= 40; v++) {
      cap = Math.floor(rawModules(v) / 8) - ECC[v - 1] * NB[v - 1];
      if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break;
    }
    if (v > 40) throw new Error("too long");
    var bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8);
    var pad = 0xec; while (bits.length < cap * 8) { put(pad, 8); pad ^= 0xec ^ 0x11; }
    var data = [], i, j;
    for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    var nb = NB[v - 1], el = ECC[v - 1], total = Math.floor(rawModules(v) / 8), shortN = nb - total % nb, shortLen = Math.floor(total / nb);
    var blocks = [], k = 0, div = divisor(el);
    for (i = 0; i < nb; i++) {
      var d = data.slice(k, k + shortLen - el + (i < shortN ? 0 : 1)); k += d.length;
      var ecc = remainder(d, div); if (i < shortN) d.push(null); blocks.push(d.concat(ecc));
    }
    var all = [];
    for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (b) { if (b[i] !== null) all.push(b[i]); });
    var size = v * 4 + 17, M = [], R = [];
    for (i = 0; i < size; i++) { M.push(new Array(size).fill(0)); R.push(new Array(size).fill(false)); }
    function set(x, y, on) { M[y][x] = on ? 1 : 0; R[y][x] = true; }
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, dist !== 2 && dist !== 4);
      }
    });
    var pos = [];
    if (v > 1) {
      var na = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2;
      pos = [6]; for (var p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    }
    pos.forEach(function (ay, iy) {
      pos.forEach(function (ax, ix) {
        var n = pos.length;
        if ((ix === 0 && iy === 0) || (ix === 0 && iy === n - 1) || (ix === n - 1 && iy === 0)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
    var fd = (1 << 3) | 0, rem = fd;
    for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var fb = ((fd << 10) | rem) ^ 0x5412;
    function fbit(n) { return (fb >>> n) & 1; }
    for (i = 0; i <= 5; i++) set(8, i, fbit(i));
    set(8, 7, fbit(6)); set(8, 8, fbit(7)); set(7, 8, fbit(8));
    for (i = 9; i < 15; i++) set(14 - i, 8, fbit(i));
    for (i = 0; i < 8; i++) set(size - 1 - i, 8, fbit(i));
    for (i = 8; i < 15; i++) set(8, size - 15 + i, fbit(i));
    set(8, size - 8, 1);
    if (v >= 7) {
      var vr = v; for (i = 0; i < 12; i++) vr = (vr << 1) ^ ((vr >>> 11) * 0x1f25);
      var vb = (v << 12) | vr;
      for (i = 0; i < 18; i++) { var on = (vb >>> i) & 1, a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, on); set(b, a, on); }
    }
    var bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (!R[y][x] && bi < all.length * 8) { M[y][x] = (all[bi >>> 3] >>> (7 - (bi & 7))) & 1; bi++; }
        }
      }
    }
    for (i = 0; i < size; i++) for (j = 0; j < size; j++) if (!R[i][j] && (i + j) % 2 === 0) M[i][j] ^= 1;
    M.version = v;
    return M;
  }
  make.canvas = function (M, px) {
    var n = M.length + 8, c = document.createElement("canvas");
    c.width = c.height = n * px; c.setAttribute("role", "img"); c.setAttribute("aria-label", "문자 작성 QR 코드");
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000";
    M.forEach(function (row, y) { row.forEach(function (v, x) { if (v) g.fillRect((x + 4) * px, (y + 4) * px, px, px); }); });
    return c;
  };
  window.BDT_QR = make;
})();
