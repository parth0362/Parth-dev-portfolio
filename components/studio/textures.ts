import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export function randomSequence(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function texture(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
  color = true,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const result = new CanvasTexture(canvas);
  if (color) result.colorSpace = SRGBColorSpace;
  return result;
}

export function surface(kind: "stone" | "wood" | "fabric" | "mesh") {
  return texture(384, 256, (ctx) => {
    const rand = randomSequence({ stone: 28, wood: 41, fabric: 8, mesh: 128 }[kind]);
    const pixels = ctx.createImageData(384, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 384; x++) {
        const i = (y * 384 + x) * 4;
        const noise = rand();
        const clouds =
          Math.sin(x * 0.048 + Math.sin(y * 0.04) * 1.8) * 6 + Math.sin(y * 0.08 + x * 0.027) * 5;
        let value = 151 + noise * 36 + clouds;
        if (kind === "wood") {
          const drift = Math.sin(x / 34) * 3.5 + Math.sin(x / 79 + y / 40) * 5;
          value =
            160 +
            noise * 10 +
            Math.sin(y * 0.18 + drift) * 12 +
            Math.sin(y * 0.65 + drift * 1.4) * 9 +
            Math.sin(y * 1.4 + drift) * 5;
        }
        if (kind === "fabric")
          value = 105 + noise * 53 + (x % 3 === 0 ? 21 : 0) + (y % 3 === 0 ? 15 : 0);
        if (kind === "mesh") value = (x % 5 < 2 && y % 5 < 2 ? 40 : 178) + noise * 31;
        pixels.data[i] = value;
        pixels.data[i + 1] = value;
        pixels.data[i + 2] = value;
        pixels.data[i + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
}

export function lightTexture(tint = "232,172,102", shadow = false) {
  return texture(128, 128, (ctx) => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, `rgba(${tint}, ${shadow ? 0.9 : 0.77})`);
    glow.addColorStop(0.26, `rgba(${tint}, ${shadow ? 0.64 : 0.48})`);
    glow.addColorStop(0.59, `rgba(${tint}, ${shadow ? 0.25 : 0.16})`);
    glow.addColorStop(1, `rgba(${tint}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
  });
}

export const monogramPath =
  "M9 14H39C62 14 57 45 36 45H13L7 71M61 14H76C99 14 94 45 73 45H56L50 71";

export function monogramTexture() {
  return texture(384, 320, (ctx) => {
    ctx.translate(49, 38);
    ctx.scale(3.05, 3.05);
    const path = new Path2D(monogramPath);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 7.6;
    ctx.strokeStyle = "#c48e55";
    ctx.shadowColor = "#ac773f";
    ctx.shadowBlur = 35;
    ctx.stroke(path);
    ctx.shadowBlur = 15;
    ctx.stroke(path);
    ctx.lineWidth = 4.2;
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f5d4a1";
    ctx.stroke(path);
  });
}

export function landscape() {
  return texture(320, 450, (ctx) => {
    const rand = randomSequence(58);
    const sky = ctx.createLinearGradient(0, 0, 0, 450);
    sky.addColorStop(0, "#24333b");
    sky.addColorStop(0.46, "#5d7779");
    sky.addColorStop(0.75, "#d4a477");
    sky.addColorStop(1, "#2d3937");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 320, 450);
    const glow = ctx.createRadialGradient(225, 135, 1, 225, 135, 88);
    glow.addColorStop(0, "#fedbad7a");
    glow.addColorStop(1, "#d4a47700");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 320, 270);
    ctx.beginPath();
    ctx.arc(225, 135, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#f1c59290";
    ctx.fill();
    for (let ridge = 0; ridge < 6; ridge++) {
      ctx.beginPath();
      ctx.moveTo(0, 450);
      const base = 224 + ridge * 36;
      for (let x = 0; x <= 328; x += 5) {
        const y =
          base -
          Math.sin((x + ridge * 36) / (53 - ridge * 3)) * (26 + ridge * 3) -
          Math.sin((x + ridge * 13) / 19) * 8 -
          rand() * (6 + ridge * 2);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(320, 450);
      ctx.closePath();
      ctx.fillStyle = ["#9c8671", "#776d60", "#566263", "#3f5053", "#283b3e", "#1b2a2d"][ridge];
      ctx.fill();
    }
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = i % 2 ? "#ffffff10" : "#0c131516";
      ctx.fillRect(rand() * 320, rand() * 450, 1, 1);
    }
  });
}

export type MonitorView = "work" | "stack" | "about";

const monitorPalettes = {
  dark: {
    start: "#151b1e",
    end: "#22292d",
    chrome: "#303738",
    title: "#c7cfcc",
    sidebar: "#202727",
    sidebarText: "#acb9b3",
    faint: "#788783",
    heading: "#e2d9c7",
    graph: "#293331",
    rule: "#42504b",
    line: "#ebb980",
    area: "#d39d63",
    card: "#333a36",
    caption: "#cfc2a9",
    meter: "#7a846c",
    syntax: ["#eab98e", "#7ac8be", "#edc497", "#9bbacb", "#c7d1cb"],
    number: "#798680",
    highlight: "#af8d5c4f",
    caret: "#f6d1a1",
    status: "#65503b",
    statusText: "#fff0d9",
  },
  light: {
    start: "#fcfaf5",
    end: "#ede7dc",
    chrome: "#ded7ca",
    title: "#4a4235",
    sidebar: "#eee9dd",
    sidebarText: "#544f41",
    faint: "#6e6657",
    heading: "#4d4133",
    graph: "#faf7ee",
    rule: "#d7cbb9",
    line: "#865723",
    area: "#b58956",
    card: "#e8dfce",
    caption: "#594b35",
    meter: "#a48d67",
    syntax: ["#80501f", "#1d6659", "#844522", "#355c77", "#453e33"],
    number: "#6f695a",
    highlight: "#a58d5e29",
    caret: "#694a2a",
    status: "#6f5638",
    statusText: "#fffafc",
  },
};

export function createMonitorTexture() {
  return texture(768, 470, () => {});
}

export function paintMonitor(
  screen: CanvasTexture,
  view: MonitorView,
  typing: boolean,
  theme: keyof typeof monitorPalettes,
  scrollOffset = 0,
) {
  const ctx: CanvasRenderingContext2D | null = screen.image.getContext("2d");
  if (!ctx) return;
  const palette = monitorPalettes[theme];
  const random = randomSequence(13 + (view === "stack" ? 92 : 6));
  const editor = ctx.createLinearGradient(0, 0, 768, 470);
  editor.addColorStop(0, palette.start);
  editor.addColorStop(1, palette.end);
  ctx.fillStyle = editor;
  ctx.fillRect(0, 0, 768, 470);
  ctx.fillStyle = palette.chrome;
  ctx.fillRect(0, 0, 768, 34);
  ["#e79da6", "#e5bf91", "#91cdb9"].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(15 + i * 13, 16, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.font = "13px monospace";
  ctx.fillStyle = palette.title;
  ctx.fillText(
    view === "about"
      ? "studio / overview"
      : view === "work"
        ? "workspace / projects.tsx"
        : "workspace / stack.ts",
    71,
    21,
  );
  ctx.fillStyle = palette.sidebar;
  ctx.fillRect(0, 34, 107, 419);
  ctx.font = "11px monospace";
  for (let i = 0; i < 21; i++) {
    ctx.fillStyle = i % 4 === 0 ? palette.sidebarText : palette.faint;
    ctx.fillText(
      [
        "⌄  src",
        "   components",
        "   app",
        "   index.ts",
        "   styles",
        "   layout.tsx",
        "   api",
        "   workspace",
      ][i % 8],
      7 + (i % 2) * 5,
      57 + i * 16,
    );
  }

  if (view === "about") {
    ctx.fillStyle = palette.heading;
    ctx.font = "bold 17px sans-serif";
    ctx.fillText("Studio overview", 133, 65);
    ctx.fillStyle = palette.graph;
    ctx.fillRect(134, 82, 605, 250);
    ctx.strokeStyle = palette.rule;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(148, 106 + i * 33);
      ctx.lineTo(727, 106 + i * 33);
      ctx.stroke();
    }
    const basePoints = [274, 251, 263, 218, 188, 237, 210, 158, 199, 133, 157];
    const points = basePoints.map(
      (pt, i) => pt + Math.sin(scrollOffset * 0.65 + i * 0.8) * 6,
    );
    const line = new Path2D();
    line.moveTo(148, points[0]);
    for (let i = 1; i < points.length; i++)
      line.quadraticCurveTo(148 + (i - 0.45) * 57, points[i - 1], 148 + i * 57, points[i]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.line;
    ctx.shadowColor = palette.line;
    ctx.shadowBlur = 10;
    ctx.stroke(line);
    ctx.shadowBlur = 0;
    line.lineTo(718, 315);
    line.lineTo(148, 315);
    line.closePath();
    const fill = ctx.createLinearGradient(0, 120, 0, 320);
    fill.addColorStop(0, palette.area + "8a");
    fill.addColorStop(1, palette.area + "05");
    ctx.fillStyle = fill;
    ctx.fill(line);
    // Live pulse indicator on latest point
    const pulseX = 148 + (points.length - 1) * 57;
    const pulseY = points[points.length - 1];
    ctx.fillStyle = palette.line + "55";
    ctx.beginPath();
    ctx.arc(pulseX, pulseY, 10 + Math.sin(scrollOffset * 3) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.caret;
    ctx.beginPath();
    ctx.arc(pulseX, pulseY, 4, 0, Math.PI * 2);
    ctx.fill();

    ["FULL-STACK", "PRODUCT", "AHMEDABAD"].forEach((label, i) => {
      ctx.fillStyle = palette.card;
      ctx.fillRect(133 + i * 202, 350, 185, 85);
      ctx.fillStyle = palette.caption;
      ctx.font = "13px monospace";
      ctx.fillText(label, 149 + i * 202, 380);
      ctx.fillStyle = palette.meter;
      ctx.fillRect(149 + i * 202, 397, 119, 4);
      const fillW = 36 + ((scrollOffset * 18 + i * 35) % 83);
      ctx.fillStyle = palette.line;
      ctx.fillRect(149 + i * 202, 397, fillW, 4);
    });
  } else {
    const snippets = [
      ["import ", "{ createWorkspace } ", "from ", '"./studio"'],
      ["import ", "{ MotionRig } ", "from ", '"./camera"'],
      ["export ", "const ", "workspace ", "= { "],
      ["  name: ", '"Beyond the Code",'],
      ["  owner: ", '"Parth Panchal",'],
      ["  location: ", '"Ahmedabad, India",'],
      ["  async ", "initialize", "(context) {"],
      ["    const ", "shaders ", "= await ", "compilePipeline();"],
      ["    return ", "await ", "context", ".connect(shaders);"],
      ["  },", " ", " ", " "],
      ["  render", "({ scene, camera, delta }) {"],
      ["    const ", "environment ", "= ", "scene.setup();"],
      ["    environment", ".configure", "({", " quality: 'high' });"],
      ["    camera", ".followPointer", "(delta);", " "],
      ["    return ", "camera", ".focus", "(environment);"],
      ["  }", " ", " ", " "],
      ["};", " ", " ", " "],
      ["// live stream ", "· ", "60fps ", "nominal"],
    ];
    const colors = palette.syntax;
    const lineHeight = 16;
    const totalHeight = snippets.length * lineHeight;
    const shift = ((scrollOffset * (view === "stack" ? 26 : 18)) % totalHeight + totalHeight) % totalHeight;
    const startIndex = Math.floor(shift / lineHeight);
    const fineY = shift % lineHeight;
    const visibleLines = 27;

    ctx.save();
    ctx.beginPath();
    ctx.rect(108, 34, 660, 418);
    ctx.clip();
    ctx.font = "12px monospace";
    for (let i = -1; i < visibleLines; i++) {
      const y = 55 + i * lineHeight - fineY;
      const lineIdx = ((i + startIndex) % snippets.length + snippets.length) % snippets.length;
      const displayLine = ((i + startIndex) % 99 + 99) % 99 + 1;
      ctx.fillStyle = palette.number;
      ctx.fillText(String(displayLine).padStart(2, " "), 118, y);
      const isHighlight = (typing && i === 12) || (!typing && i === 9);
      if (isHighlight) {
        ctx.fillStyle = palette.highlight;
        ctx.fillRect(143, y - 12, 520, 16);
      }
      const parts = snippets[(lineIdx + (view === "stack" ? 6 : 0)) % snippets.length];
      let x = 149 + (lineIdx % 6 === 0 ? 2 : 0);
      parts.forEach((part, index) => {
        ctx.fillStyle = colors[(index + Math.floor(random() * 2) + lineIdx) % colors.length];
        ctx.fillText(part, x, y);
        x += ctx.measureText(part).width;
      });
      if (isHighlight && Math.floor(scrollOffset * 2.4) % 2 === 0) {
        ctx.fillStyle = palette.caret;
        ctx.fillRect(x + 2, y - 10, 2.5, 13);
      }
    }
    ctx.restore();

    // Soft top & bottom fade inside editor viewport
    const topFade = ctx.createLinearGradient(0, 34, 0, 56);
    topFade.addColorStop(0, palette.start);
    topFade.addColorStop(1, palette.start + "00");
    ctx.fillStyle = topFade;
    ctx.fillRect(108, 34, 560, 22);

    const bottomFade = ctx.createLinearGradient(0, 424, 0, 452);
    bottomFade.addColorStop(0, palette.end + "00");
    bottomFade.addColorStop(1, palette.end);
    ctx.fillStyle = bottomFade;
    ctx.fillRect(108, 424, 560, 28);

    // Subtle minimap scrolling
    for (let i = 0; i < 62; i++) {
      const mLine = (i + startIndex) % 62;
      ctx.fillStyle = colors[mLine % colors.length] + "66";
      ctx.fillRect(674 + (mLine % 3) * 4, 49 + i * 2.1, ((mLine * 17) % 38) + 8, 1.3);
    }
  }

  // Subtle screen glow vignette
  const sheen = ctx.createRadialGradient(384, 210, 60, 384, 210, 460);
  sheen.addColorStop(0, theme === "dark" ? "rgba(235, 185, 128, 0.06)" : "rgba(255,255,255,0.08)");
  sheen.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 34, 768, 418);

  ctx.fillStyle = palette.status;
  ctx.fillRect(0, 452, 768, 18);
  ctx.fillStyle = palette.statusText;
  ctx.font = "10px monospace";
  ctx.fillText(
    view === "work"
      ? "main  ·  compiling preview  ·  online"
      : view === "stack"
        ? "main  ·  typescript 5.9  ·  no errors"
        : "main  ·  workspace online",
    12,
    465,
  );
  screen.needsUpdate = true;
}

export function tileTexture() {
  const map = surface("stone");
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.repeat.set(3, 2);
  return map;
}
