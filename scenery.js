/* =========================================================
   SCENERY: draws the sky, places, ocean waves, weather and
   particles on two canvases. No picture files are needed.
   ========================================================= */
const Scenery = (() => {
  // sky: top, middle, bottom.  sea: far to near.  land: silhouette color.
  const PLACES_ART = {
    town:       { sky: ["#101c46", "#3b3f7d", "#e7936f"], sea: ["#315d8c", "#214a75", "#12325a"], land: "#171936", draw: "town",   horizon: .60 },
    docks:      { sky: ["#0c1b3a", "#25486f", "#8fa7b3"], sea: ["#3b6f86", "#245068", "#12334c"], land: "#101d2e", draw: "docks",  horizon: .56 },
    lighthouse: { sky: ["#070b22", "#1d2456", "#58548c"], sea: ["#2b3f74", "#1b2c58", "#0d1a3a"], land: "#0a0d1f", draw: "light",  horizon: .64 },
    deep:       { sky: ["#020817", "#062a45", "#0b5561"], sea: ["#0c4a57", "#083341", "#041b27"], land: "#03111c", draw: "deep",   horizon: .76 },
    wreck:      { sky: ["#141b29", "#334457", "#71828a"], sea: ["#3d5b66", "#28424e", "#142a36"], land: "#121820", draw: "wreck",  horizon: .58 },
    anchor:     { sky: ["#08071a", "#2a1d47", "#6b4668"], sea: ["#40395f", "#272646", "#12142b"], land: "#0b0916", draw: "anchor", horizon: .58 },
    flood:      { sky: ["#050912", "#172334", "#3c5061"], sea: ["#27465d", "#173145", "#091a29"], land: "#060b12", draw: "flood",  horizon: .48 },
    ocean:      { sky: ["#050d2b", "#143263", "#4f78a8"], sea: ["#245a88", "#14416b", "#08294a"], land: "#09152b", draw: "ocean",  horizon: .55 },
    dawn:       { sky: ["#5b4b9a", "#e98c8c", "#ffd98a"], sea: ["#d9816f", "#7d5681", "#33426f"], land: "#3a2850", draw: "dawn",   horizon: .58 },
    awake:      { sky: ["#2f8fd8", "#8fd8ef", "#ffe9a8"], sea: ["#38b6c8", "#1d84b5", "#0b4f6c"], land: "#274c52", draw: "awake",  horizon: .60 }
  };
  // How many particles each kind of weather uses
  const WEATHER = { fog: 14, fireflies: 40, bubbles: 34, rain: 110, storm: 150, embers: 55, petals: 38, stars: 70 };

  let back, front, b, f, still, s;
  let width = 0, height = 0, ratio = 1;
  let place = "town", weather = "fog";
  let particles = [], bursts = [];
  let flashTime = 0, nextBolt = 7, last = 0, time = 0, frame = null;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // A repeatable "random" so scenery doesn't change when the screen resizes
  function seeded(seed) {
    return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }
  const rand = (low, high) => low + Math.random() * (high - low);

  function poly(c, points) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x * width, y * height) : c.moveTo(x * width, y * height)));
    c.closePath();
    c.fill();
  }
  function glow(c, x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function disc(c, x, y, r, color) {
    c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function lantern(c, x, y, size) {
    glow(c, x, y, size * 6, "rgba(255,190,90,.35)");
    c.fillStyle = "#ffd27a";
    c.beginPath(); c.ellipse(x, y, size * .8, size, 0, 0, 7); c.fill();
  }
  function houses(c, base, color, seed, from, to, tall) {
    const r = seeded(seed);
    const unit = Math.min(width, height);
    let x = from * width;
    while (x < to * width) {
      const w = unit * (.07 + r() * .07), h = unit * (.05 + r() * tall);
      const y = base * height;
      c.fillStyle = color;
      c.fillRect(x, y - h, w, h + 4);
      c.beginPath(); c.moveTo(x - 6, y - h); c.lineTo(x + w / 2, y - h - w * .55); c.lineTo(x + w + 6, y - h); c.fill();
      c.fillStyle = "#ffcf7a";
      for (let i = 0; i < 3; i++) if (r() > .4) c.fillRect(x + w * (.15 + i * .27), y - h * (.3 + r() * .45), w * .13, w * .18);
      if (r() > .55) lantern(c, x + w + 3, y - h * .55, unit * .008);
      x += w + unit * .012;
    }
  }
  function chain(c, x1, y1, x2, y2, size, color) {
    const length = Math.hypot(x2 - x1, y2 - y1), count = Math.ceil(length / (size * 1.45));
    c.save(); c.strokeStyle = color; c.lineWidth = size * .38;
    for (let i = 0; i <= count; i++) {
      c.save();
      c.translate(x1 + (x2 - x1) * i / count, y1 + (y2 - y1) * i / count);
      c.rotate(Math.atan2(y2 - y1, x2 - x1));
      c.beginPath(); c.ellipse(0, 0, size, i % 2 ? size * .2 : size * .6, 0, 0, 7); c.stroke();
      c.restore();
    }
    c.restore();
  }

  // The still parts of each place, painted once onto a hidden canvas
  const PAINT = {
    town(c, a) {
      const y = a.horizon + .02;
      disc(c, width * .8, height * .16, height * .045, "#fff0c9");
      houses(c, y - .03, "#2a2c57", 11, -.02, 1.02, .16);
      houses(c, y + .015, a.land, 29, -.05, 1.05, .1);
    },
    docks(c, a) {
      const y = a.horizon;
      houses(c, y + .01, "#1d3048", 5, -.02, .45, .1);
      c.fillStyle = a.land;
      // a ship with furled sails
      poly(c, [[.58, y - .01], [.95, y - .01], [.9, y + .05], [.63, y + .05]]);
      [.67, .78, .87].forEach((x, i) => {
        c.fillRect(width * x, height * (y - .3 + i * .03), 4, height * (.3 - i * .03));
        c.fillRect(width * (x - .05), height * (y - .24 + i * .03), width * .1, 5);
      });
      lantern(c, width * .93, height * (y - .05), 5);
    },
    light(c, a) {
      const y = a.horizon;
      c.fillStyle = a.land;
      poly(c, [[0, 1], [0, y - .08], [.12, y - .12], [.27, y - .02], [.38, y + .12], [.4, 1]]);
      poly(c, [[.075, y - .11], [.1, y - .43], [.17, y - .43], [.195, y - .1]]);
      c.fillStyle = "#d8d1bc"; poly(c, [[.092, y - .33], [.178, y - .33], [.174, y - .37], [.097, y - .37]]);
      c.fillStyle = a.land;
      c.fillRect(width * .095, height * (y - .49), width * .08, height * .06);
      poly(c, [[.085, y - .49], [.135, y - .54], [.185, y - .49]]);
      disc(c, width * .84, height * .13, height * .03, "#e9ecff");
    },
    deep(c, a) {
      const r = seeded(77);
      // rings in the rock, like the inside of a shell
      c.strokeStyle = "rgba(120,220,220,.10)"; c.lineWidth = 3;
      for (let i = 1; i < 12; i++) {
        c.beginPath(); c.ellipse(width * .5, height * 1.02, width * i * .075, height * i * .088, 0, Math.PI, Math.PI * 2); c.stroke();
      }
      c.fillStyle = a.land;
      let points = [[0, 0]];
      for (let i = 0; i <= 14; i++) points.push([i / 14, i % 2 ? .07 + r() * .2 : .02 + r() * .04]);
      poly(c, points.concat([[1, 0]]));
      // crystals
      for (let i = 0; i < 14; i++) {
        const x = (i < 7 ? r() * .22 : .78 + r() * .22), y = .45 + r() * .35, h = .04 + r() * .09;
        glow(c, x * width, (y - h / 2) * height, h * height, "rgba(90,235,255,.28)");
        c.fillStyle = "#6fe7f2"; poly(c, [[x - .012, y], [x, y - h], [x + .012, y]]);
      }
      chain(c, -20, height * .52, width + 20, height * .72, Math.max(14, height * .028), "#27333f");
    },
    wreck(c, a) {
      const y = a.horizon;
      c.fillStyle = a.land;
      poly(c, [[.5, y + .09], [.54, y - .14], [.93, y - .22], [.99, y + .09]]);
      poly(c, [[.52, y - .13], [.7, y - .31], [.96, y - .22]]);
      c.fillRect(width * .73, height * (y - .46), 5, height * .2);
      c.fillStyle = "#c9bfa5"; poly(c, [[.74, y - .45], [.85, y - .39], [.78, y - .37], [.82, y - .33], [.74, y - .34]]);
      c.fillStyle = "#e9b866";
      [.62, .74, .86].forEach((x) => c.fillRect(width * x, height * (y - .07), width * .035, height * .04));
      c.fillStyle = a.land;
      poly(c, [[0, y + .1], [.07, y - .06], [.12, y + .03], [.17, y - .02], [.25, y + .1]]);
    },
    anchor(c) {
      const unit = Math.min(width, height), x = width * .5, y = height * .24, size = unit * .17;
      houses(c, .59, "#17122b", 41, -.02, 1.02, .07);
      c.strokeStyle = "#171224"; c.lineWidth = size * .2; c.lineCap = "round";
      c.beginPath(); c.arc(x, y - size * .82, size * .22, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(x, y - size * .6); c.lineTo(x, y + size * 1.25);
      c.moveTo(x - size * .55, y - size * .28); c.lineTo(x + size * .55, y - size * .28); c.stroke();
      c.beginPath(); c.arc(x, y + size * .32, size * .96, Math.PI * .12, Math.PI * .88); c.stroke();
      chain(c, x, y - size, -30, height * .02, unit * .022, "#2b2438");
      chain(c, x, y - size, width + 30, height * .06, unit * .022, "#2b2438");
    },
    flood(c, a) {
      houses(c, a.horizon + .07, a.land, 63, .04, .96, .08);
    },
    ocean(c) {
      disc(c, width * .72, height * .18, height * .055, "#f3f6ff");
      c.fillStyle = "#0b1730";
      poly(c, [[.05, .55], [.1, .5], [.16, .52], [.2, .55]]);
    },
    dawn(c, a) {
      const y = a.horizon;
      glow(c, width * .5, height * y, height * .35, "rgba(255,240,180,.9)");
      disc(c, width * .5, height * y, height * .085, "#fff1b8");
      c.fillStyle = a.land;
      poly(c, [[.66, y + .02], [.73, y - .06], [.8, y - .09], [.9, y - .05], [.96, y + .02]]);
    },
    awake(c, a) {
      const y = a.horizon;
      glow(c, width * .2, height * .15, height * .3, "rgba(255,250,200,.9)");
      disc(c, width * .2, height * .15, height * .05, "#fffbe0");
      // the great turtle, carrying the town
      c.fillStyle = a.land;
      c.beginPath(); c.ellipse(width * .52, height * (y + .02), width * .37, height * .15, 0, Math.PI, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(width * .93, height * (y - .05), width * .075, height * .055, -.25, 0, 7); c.fill();
      c.fillRect(width * .82, height * (y - .06), width * .1, height * .08);
      houses(c, y - .115, "#3d5560", 13, .31, .7, .06);
      disc(c, width * .95, height * (y - .065), Math.max(3, height * .008), "#ffe08a");
    }
  };

  // Paints the sky and landmarks onto the hidden canvas
  function paintStill() {
    const a = PLACES_ART[place];
    const g = s.createLinearGradient(0, 0, 0, height * a.horizon);
    g.addColorStop(0, a.sky[0]); g.addColorStop(.55, a.sky[1]); g.addColorStop(1, a.sky[2]);
    s.fillStyle = g;
    s.fillRect(0, 0, width, height);
    if (!["deep", "flood", "wreck", "dawn", "awake"].includes(a.draw)) {
      const r = seeded(3);
      for (let i = 0; i < 90; i++) disc(s, r() * width, r() * height * .38, r() * 1.4 + .3, "rgba(255,255,255,.65)");
    }
    PAINT[a.draw](s, a);
  }

  function drawSea(a) {
    const rough = weather === "storm" ? 2.6 : place === "deep" ? .4 : 1;
    const top = height * a.horizon;
    a.sea.forEach((color, layer) => {
      const base = top + layer * (height - top) * .24 + 10;
      const swell = (5 + layer * 4) * rough;
      b.fillStyle = color;
      b.beginPath();
      b.moveTo(0, height);
      const points = [];
      for (let x = 0; x <= width + 12; x += 12) {
        const y = base + Math.sin(x * (.018 - layer * .004) + time * (1 + layer * .45)) * swell
                       + Math.sin(x * .007 - time * (.7 + layer * .2)) * swell * .7;
        points.push([x, y]);
        b.lineTo(x, y);
      }
      b.lineTo(width, height);
      b.fill();
      b.strokeStyle = "rgba(235,250,255," + (.22 + layer * .08) + ")";
      b.lineWidth = 1.5 + layer * .6;
      b.beginPath();
      points.forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y)));
      b.stroke();
      // sparkling reflections
      b.fillStyle = "rgba(255,245,210,.35)";
      for (let i = 0; i < 9; i++) {
        const x = ((i * 137 + layer * 71 + time * (9 + layer * 6)) % (width + 40)) - 20;
        if (Math.sin(time * 2 + i * 1.7) > .2) b.fillRect(x, base + 16 + (i % 3) * 8, 14 + layer * 5, 1.5);
      }
    });
  }

  // Parts of a place that move: lighthouse beam, giant eye, and so on
  function drawLiving() {
    if (place === "lighthouse") {
      const x = width * .135, y = height * .18, angle = Math.sin(time * .35) * .35;
      const g = b.createLinearGradient(x, y, width, y);
      g.addColorStop(0, "rgba(255,244,190,.32)"); g.addColorStop(1, "rgba(255,244,190,0)");
      b.fillStyle = g;
      b.beginPath(); b.moveTo(x, y);
      b.lineTo(x + width * 1.2, y + Math.tan(angle - .09) * width);
      b.lineTo(x + width * 1.2, y + Math.tan(angle + .09) * width);
      b.fill();
    }
    if (place === "deep") {
      // the sleeping eyelid, breathing slowly
      const x = width * .5, y = height * .37, w = Math.min(width * .38, 260);
      const open = Math.max(0, Math.sin(time * .8)) * w * .08 + 3;
      glow(b, x, y, w * 1.3, "rgba(80,255,220," + (.12 + .07 * Math.sin(time * 1.6)) + ")");
      b.fillStyle = "#ffd36b";
      b.beginPath(); b.moveTo(x - w * .8, y);
      b.quadraticCurveTo(x, y - open, x + w * .8, y);
      b.quadraticCurveTo(x, y + open, x - w * .8, y); b.fill();
      b.strokeStyle = "#041b27"; b.lineWidth = 9;
      [-1, 1].forEach((side) => {
        b.beginPath(); b.moveTo(x - w, y); b.quadraticCurveTo(x, y + side * w * .35, x + w, y); b.stroke();
      });
    }
    if (place === "anchor") {
      const x = width * .5, y = height * .53, open = 6 + Math.sin(time * 1.2) * 3;
      glow(b, x, y, width * .4, "rgba(255,205,100,.28)");
      b.fillStyle = "#ffd36b";
      b.beginPath(); b.ellipse(x, y, Math.min(width * .24, 190), open * 2, 0, 0, 7); b.fill();
      b.fillStyle = "#3a1f26";
      b.beginPath(); b.ellipse(x, y, 5, open * 1.8, 0, 0, 7); b.fill();
    }
    if (place === "town" || place === "docks" || place === "dawn") {
      // floating paper lanterns
      for (let i = 0; i < 9; i++) {
        const x = ((i * .117 + .04) % 1) * width + Math.sin(time * .4 + i) * 14;
        const y = height * (.1 + (i * 37 % 28) / 100) + Math.sin(time * .8 + i * 2) * 8;
        lantern(b, x, y, 3 + (i % 3));
      }
    }
    if (place === "awake" || place === "dawn") {
      b.strokeStyle = "rgba(40,45,80,.7)"; b.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const x = ((time * 22 + i * 90) % (width + 100)) - 50;
        const y = height * (.2 + i * .025) + Math.sin(time + i) * 8, wing = 4 + Math.sin(time * 7 + i) * 3;
        b.beginPath(); b.moveTo(x - 8, y - wing); b.lineTo(x, y); b.lineTo(x + 8, y - wing); b.stroke();
      }
    }
  }

  function newParticle(kind, anywhere) {
    const p = { x: rand(0, width), y: rand(0, height), size: rand(1, 3), speed: rand(.5, 1.5), phase: rand(0, 7) };
    if (kind === "stars") p.y = rand(0, height * .42);
    if (!anywhere) {
      if (kind === "rain" || kind === "storm" || kind === "petals") p.y = -20;
      if (kind === "bubbles" || kind === "embers") p.y = height + 20;
    }
    if (kind === "fog") { p.y = rand(height * .42, height); p.size = rand(60, 150); if (!anywhere) p.x = -p.size; }
    return p;
  }

  function drawWeather(dt) {
    particles.forEach((p, i) => {
      const k = weather;
      if (k === "rain" || k === "storm") {
        p.x -= 150 * p.speed * dt; p.y += 620 * p.speed * dt;
        f.strokeStyle = "rgba(200,225,255,.4)"; f.lineWidth = 1;
        f.beginPath(); f.moveTo(p.x, p.y); f.lineTo(p.x - 4, p.y + 15); f.stroke();
      } else if (k === "fog") {
        p.x += 14 * p.speed * dt;
        glow(f, p.x, p.y + Math.sin(time * .5 + p.phase) * 10, p.size, "rgba(214,226,255,.12)");
      } else if (k === "fireflies") {
        p.x += Math.sin(time * p.speed + p.phase) * 18 * dt; p.y += Math.cos(time * .7 + p.phase) * 14 * dt;
        const alpha = .35 + .65 * Math.abs(Math.sin(time * p.speed + p.phase));
        glow(f, p.x, p.y, 9, "rgba(255,238,130," + alpha * .5 + ")");
        disc(f, p.x, p.y, p.size * .6, "rgba(255,250,190," + alpha + ")");
      } else if (k === "bubbles") {
        p.y -= 38 * p.speed * dt; p.x += Math.sin(time * 2 + p.phase) * 10 * dt;
        f.strokeStyle = "rgba(170,245,255,.55)"; f.lineWidth = 1.2;
        f.beginPath(); f.arc(p.x, p.y, p.size * 2, 0, 7); f.stroke();
      } else if (k === "embers") {
        p.y -= 55 * p.speed * dt; p.x += Math.sin(time * 3 + p.phase) * 25 * dt;
        disc(f, p.x, p.y, p.size * .8, "rgba(255,150,70,.8)");
      } else if (k === "petals") {
        p.y += 34 * p.speed * dt; p.x += (Math.sin(time + p.phase) * 30 + 12) * dt;
        f.fillStyle = i % 3 ? "rgba(255,190,205,.85)" : "rgba(255,226,150,.9)";
        f.beginPath(); f.ellipse(p.x, p.y, p.size * 2.2, p.size, time * p.speed + p.phase, 0, 7); f.fill();
      } else if (k === "stars") {
        disc(f, p.x, p.y, p.size * .5, "rgba(255,255,255," + (.2 + .8 * Math.abs(Math.sin(time * p.speed + p.phase))) + ")");
      }
      if (p.y > height + 40 || p.y < -40 || p.x > width + 160 || p.x < -160) particles[i] = newParticle(k, false);
    });

    if (weather === "stars") {
      const t = (time % 7) / .8;  // a shooting star every 7 seconds
      if (t < 1) {
        f.strokeStyle = "rgba(255,255,255," + (1 - t) + ")"; f.lineWidth = 2;
        const x = width * (.85 - t * .45), y = height * (.05 + t * .2);
        f.beginPath(); f.moveTo(x, y); f.lineTo(x + 55, y - 24); f.stroke();
      }
    }
    if (weather === "storm" && !calm.matches) {
      nextBolt -= dt;
      if (nextBolt <= 0) { flashTime = .5; nextBolt = rand(6, 11); } // gentle and not too often
      if (flashTime > 0) {
        flashTime -= dt;
        b.fillStyle = "rgba(205,215,255," + Math.max(0, flashTime) * .5 + ")";
        b.fillRect(0, 0, width, height * PLACES_ART[place].horizon);
      }
    }
  }

  function drawBursts(dt) {
    bursts = bursts.filter((p) => (p.life -= dt) > 0);
    bursts.forEach((p) => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
      f.globalAlpha = Math.min(1, p.life);
      f.save(); f.translate(p.x, p.y); f.rotate(p.life * p.spin);
      f.fillStyle = p.color; f.fillRect(-p.size / 2, -p.size, p.size, p.size * 2);
      f.restore();
    });
    f.globalAlpha = 1;
  }

  // Sparkles from a point (x and y are fractions of the screen)
  function burst(x, y, count, colors = ["#ffd166", "#fff3b0", "#72efdd", "#ffffff"]) {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, 7), force = rand(50, 260);
      bursts.push({ x: x * width, y: y * height, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 60,
        gravity: 130, life: rand(.8, 2.2), spin: rand(-9, 9), size: rand(2, 6), color: colors[i % colors.length] });
    }
  }

  function render(dt) {
    b.drawImage(still, 0, 0, width, height);
    drawLiving();
    drawSea(PLACES_ART[place]);
    f.clearRect(0, 0, width, height);
    drawWeather(dt);
    drawBursts(dt);
  }

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    time += dt;
    render(dt);
    frame = requestAnimationFrame(loop);
  }

  // Starts the animation, or draws one still picture if motion is turned off
  function run() {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (calm.matches) render(0);
    else frame = requestAnimationFrame(loop);
  }

  function resize() {
    const box = back.parentElement.getBoundingClientRect();
    width = Math.max(1, Math.round(box.width));
    height = Math.max(1, Math.round(box.height));
    ratio = Math.min(window.devicePixelRatio || 1, 1.5); // keeps phones smooth
    [back, front, still].forEach((canvas) => {
      canvas.width = width * ratio; canvas.height = height * ratio;
    });
    [b, f, s].forEach((c) => c.setTransform(ratio, 0, 0, ratio, 0, 0));
    paintStill();
    particles = Array.from({ length: WEATHER[weather] || 0 }, () => newParticle(weather, true));
    run();
  }

  function set(newPlace, newWeather = "fog") {
    if (newPlace === place && newWeather === weather) return;
    place = newPlace; weather = newWeather;
    paintStill();
    particles = Array.from({ length: WEATHER[weather] || 0 }, () => newParticle(weather, true));
    back.dataset.place = place; back.dataset.weather = weather;
    if (calm.matches) render(0);
  }

  function init(backCanvas, frontCanvas) {
    back = backCanvas; front = frontCanvas;
    still = document.createElement("canvas");
    b = back.getContext("2d"); f = front.getContext("2d"); s = still.getContext("2d");
    window.addEventListener("resize", resize);
    calm.addEventListener?.("change", run);
    document.addEventListener("visibilitychange", () => (document.hidden ? cancelAnimationFrame(frame) : run()));
    resize();
  }

  return { init, set, burst, places: Object.keys(PLACES_ART) };
})();
