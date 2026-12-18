(() => {
  const button = document.querySelector(".email");
  const indicator = document.querySelector(".location > img");
  const style = getComputedStyle(button);
  const color = name => style.getPropertyValue(name).trim();
  const scale = 3; // Supersample subpixel radii even on a 1× display.

  function surface(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    return ctx;
  }

  // Each row gets its own Gaussian kernel. Keep RGB premultiplied until
  // both passes finish so transparent margins don't create dark fringes.
  function blur(ctx, top, height, start, end) {
    const { width: w, height: h } = ctx.canvas;
    const image = ctx.getImageData(0, 0, w, h);
    const pixels = image.data;
    const temp = new Float32Array(pixels.length);
    const kernels = Array.from({ length: h }, (_, y) => {
      const t = Math.max(0, Math.min(1, ((y + .5) / scale - top) / height));
      const sigma = Math.max(.01, (start + (end - start) * t) * scale / 2);
      const radius = Math.ceil(3 * sigma);
      const weights = Array.from({ length: radius * 2 + 1 }, (_, i) =>
        Math.exp(-.5 * ((i - radius) / sigma) ** 2));
      const sum = weights.reduce((a, b) => a + b);
      return weights.map(value => value / sum);
    });

    for (let pass = 0; pass < 2; pass++) {
      const source = pass ? temp : pixels;
      const target = pass ? pixels : temp;
      const stride = pass ? w * 4 : 4;
      for (let y = 0; y < h; y++) {
        const kernel = kernels[y];
        const r = kernel.length >> 1;
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const pos = pass ? y : x;
          const limit = pass ? h : w;
          let red = 0, green = 0, blue = 0, alpha = 0;
          for (let k = Math.max(-r, -pos); k <= Math.min(r, limit - pos - 1); k++) {
            const j = i + stride * k;
            const weight = kernel[k + r];
            const a = source[j + 3] * weight;
            alpha += a;
            const factor = pass ? weight : a;
            red += source[j] * factor;
            green += source[j + 1] * factor;
            blue += source[j + 2] * factor;
          }
          const divisor = pass && alpha ? alpha : 1;
          target[i] = red / divisor;
          target[i + 1] = green / divisor;
          target[i + 2] = blue / divisor;
          target[i + 3] = alpha;
        }
      }
    }
    ctx.putImageData(image, 0, 0);
    return ctx.canvas;
  }

  const dot = surface(26, 26);
  function circle(radius, fill, opacity, start, end) {
    const layer = surface(26, 26);
    layer.fillStyle = color(fill);
    layer.globalAlpha = opacity;
    layer.beginPath();
    layer.arc(13, 13, radius, 0, Math.PI * 2);
    layer.fill();
    dot.drawImage(blur(layer, 13 - radius, radius * 2, start, end), 0, 0, 26, 26);
  }
  circle(8, "--green-600", .4, 1, 2);
  circle(3, "--green-500", .6, .2, 1);
  dot.canvas.style.cssText = "width:26px;height:26px;flex:none";
  indicator.replaceWith(dot.canvas);

  function renderButton() {
    const w = button.offsetWidth, h = button.offsetHeight;
    // Rasterize the label once so every state shares the same baseline and kerning.
    const label = surface(w + 12, h + 12);
    label.fillStyle = style.color;
    label.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    label.letterSpacing = style.letterSpacing;
    label.textAlign = "center";
    label.textBaseline = "middle";
    label.fillText(button.querySelector("span").textContent, 6 + w / 2, 6 + h / 2);

    const layers = ["rest", "hover", "press"].map(state => {
      const ctx = surface(w + 12, h + 12);
      ctx.canvas.className = state + "-blur";
      ctx.fillStyle = color(state === "hover" ? "--red-600" : "--red-500");
      ctx.fillRect(6, 6, w, h);
      ctx.drawImage(label.canvas, 0, 0, w + 12, h + 12);
      if (state === "rest") return ctx.canvas;
      return blur(ctx, 6, h, state === "hover" ? 0 : 1, 3);
    });
    button.querySelectorAll("canvas").forEach(layer => layer.remove());
    button.append(...layers);
  }
  document.fonts.ready.then(() => new ResizeObserver(renderButton).observe(button));
})();
