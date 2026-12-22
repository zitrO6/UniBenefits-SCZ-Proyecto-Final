import React, { useEffect, useRef } from "react";

// Ilustración de portada en capas. Coordenadas en la retícula de la fachada.
export function Campus() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 780, 236);
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const ink = "#103e36",
      shade = "#1e594b",
      leaf = "#468773",
      tint = "#8fb7a0",
      paper = "#e0e0b6",
      sun = "#ffd588",
      black = "#092f2a";
    function path(color: string, ...ps: number[]) {
      c.beginPath();
      c.moveTo(ps[0], ps[1]);
      for (let i = 2; i < ps.length; i += 2) c.lineTo(ps[i], ps[i + 1]);
      c.fillStyle = color;
      c.fill();
    }
    function line(color: string, width: number, ...ps: number[]) {
      c.beginPath();
      c.moveTo(ps[0], ps[1]);
      for (let i = 2; i < ps.length; i += 2) c.lineTo(ps[i], ps[i + 1]);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    function rect(col: string, x: number, y: number, w: number, h: number) {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    }
    function oval(col: string, x: number, y: number, w: number, h = w) {
      c.beginPath();
      c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      c.fillStyle = col;
      c.fill();
    }
    function arch(x: number, y: number, w: number, h: number, col: string) {
      oval(col, x, y + w, w);
      rect(col, x - w, y + w, w * 2, h - w);
    }
    oval(sun, 512, 111, 83);
    for (let i = 0; i < 17; i++) {
      let x = 135 + rand() * 660,
        y = 30 + rand() * 108;
      line("#d4dfae55", 0.85, x - 34, y, x + 25, y);
      line("#d4dfae44", 0.65, x - 8, y + 3, x + 50, y + 3);
    }
    for (let [x, y, s] of [
      [263, 71, 8],
      [289, 62, 5],
      [311, 79, 5],
      [671, 38, 9],
      [648, 51, 5],
      [475, 23, 5],
    ])
      line(
        tint,
        1.3,
        x - s,
        y - 2,
        x - 2,
        y,
        x,
        y + 2,
        x + 3,
        y - 1,
        x + s,
        y - 3,
      );
    function bush(x: number, y: number, r: number, col: string) {
      oval(col, x, y, r, r * 0.83);
      for (let i = 0; i < 55; i++) {
        const a = rand() * 6.29,
          d = rand() * r;
        oval(
          col,
          x + Math.cos(a) * d,
          y + Math.sin(a) * d * 0.86,
          r * (0.1 + rand() * 0.21),
        );
      }
    }
    for (let i = 0; i < 35; i++)
      bush(100 + i * 22, 193 - rand() * 46, 22 + rand() * 34, shade);
    function wing(x: number, y: number, w: number) {
      rect(leaf, x, y, w, 236 - y);
      path(shade, x - 5, y, x + w + 7, y, x + w - 12, y - 17, x + 25, y - 17);
      for (let d = 0; d < 4; d++)
        line("#94b59a88", 0.6, x + 17, y - 3 - 3 * d, x + w - 7, y - 3 - 3 * d);
      rect(paper, x - 4, y, w + 9, 4);
      rect(ink, x, y + 4, w, 4);
      rect(tint, x, y + 8, w, 3);
      for (let i = x + 16; i < x + w - 9; i += 26) {
        arch(i, y + 16, 8, 32, ink);
        rect(tint, i - 10, y + 47, 20, 2);
        line(leaf, 1, i, y + 20, i, y + 47);
        line(leaf, 1, i - 8, y + 28, i + 8, y + 28);
        arch(i, y + 60, 10, 46, ink);
        rect(tint, i - 12, y + 65, 2, 38);
      }
      rect(paper, x - 4, y + 52, w + 8, 3);
      rect(shade, x, y + 55, w, 3);
    }
    wing(177, 124, 580);
    // Reloj, campanario y pórtico
    const m = 445;
    rect(tint, m - 31, 57, 62, 72);
    rect(leaf, m + 19, 57, 12, 72);
    for (let x = m - 23; x <= m + 21; x += 15) arch(x, 65, 4.6, 22, ink);
    rect(paper, m - 36, 53, 72, 4);
    rect(shade, m - 33, 57, 66, 5);
    path(leaf, m - 37, 53, m, 15, m + 37, 53);
    path(tint, m - 37, 53, m, 15, m - 15, 53);
    path(ink, m + 16, 53, m, 15, m + 37, 53);
    for (let i = -2; i <= 2; i++) line(paper, 0.65, m, 15, m + i * 13, 53);
    line(paper, 1.5, m, 16, m, 5);
    oval(paper, m, 7, 2.4);
    rect(ink, m - 32, 90, 64, 3);
    const x0 = 339;
    rect(tint, x0, 127, 212, 102);
    rect(ink, x0 + 5, 139, 202, 88);
    for (let j = 0; j < 6; j++) {
      let x = x0 + 14 + j * 37;
      rect(leaf, x + 4, 147, 11, 73);
      rect(paper, x - 5, 146, 10, 73);
      for (let i = 0; i < 4; i++) rect(tint, x - 4 + 2.2 * i, 151, 0.8, 63);
      rect(paper, x - 9, 143, 18, 5);
      rect(tint, x - 8, 148, 16, 3);
      rect(tint, x - 8, 215, 16, 3);
      rect(paper, x - 10, 218, 20, 5);
      if (j < 5) {
        arch(x + 18, 160, 9, 56, shade);
        line(leaf, 0.8, x + 18, 163, x + 18, 215);
      }
    }
    for (let i = 0; i < 4; i++)
      rect(i % 2 ? tint : paper, x0 - 8 - i * 6, 222 + i * 4, 228 + i * 12, 3);
    path(leaf, x0 - 12, 127, m, 78, x0 + 224, 127);
    line(paper, 5, x0 - 16, 128, m, 77, x0 + 228, 128);
    line(ink, 1.3, x0 - 3, 127, m, 83, x0 + 214, 127);
    rect(paper, x0 - 12, 127, 235, 5);
    rect(tint, x0 - 8, 133, 228, 8);
    rect(paper, x0 - 10, 141, 232, 2);
    for (let i = 0; i < 32; i++) rect(ink, x0 - 2 + i * 7, 134, 2.3, 4);
    oval(ink, m, 107, 16);
    oval(paper, m, 107, 13);
    for (let a = 0; a < 6.28; a += Math.PI / 6)
      oval(ink, m + Math.cos(a) * 10.5, 107 + Math.sin(a) * 10.5, 0.9);
    line(ink, 1.6, m - 5, 102, m, 107, m + 7, 103);
    function palm(x: number, y: number, s: number, col: string) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      path(col, 0, 0, 2, 0, 12, 88, 21, 211, 9, 211, 6, 85);
      for (let k = 0; k < 12; k++) {
        c.save();
        c.scale(k % 2 ? 1 : -1, 1);
        c.rotate(-0.9 + Math.floor(k / 2) * 0.34 + rand() * 0.12);
        const L = 45 + rand() * 38;
        for (let j = 0; j < L; j += 1.7) {
          let q = j / L,
            yy = -60 * q * (1 - q) + 10 * q;
          path(
            col,
            j,
            yy - 2,
            j + 3,
            yy - 2,
            j + 9,
            yy + Math.sin(q * 3.14) * (6 + rand() * 10) + 1,
          );
        }
        c.restore();
      }
      c.restore();
    }
    palm(635, 82, 1.13, black);
    palm(700, 122, 0.78, ink);
    palm(248, 111, 0.91, black);
    palm(172, 149, 0.6, ink);
    for (let side of [-1, 1])
      for (let i = 0; i < 15; i++) {
        let x = m + side * (140 + i * 18);
        bush(x, 236 - rand() * 19, 14 + rand() * 22, ink);
        bush(x, 247 - rand() * 18, 15 + rand() * 18, black);
      }
    for (let i = 0; i < 12000; i++) {
      let x = rand() * 780,
        y = rand() * 236;
      rect(rand() > 0.45 ? "#0f2e261e" : "#e4f2b71a", x, y, rand() * 1.7, 0.8);
    }
  }, []);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width="1560"
      height="472"
      className="campus"
    />
  );
}
