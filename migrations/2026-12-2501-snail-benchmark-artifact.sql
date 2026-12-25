-- Publish the first website artifact with the address intended for the email.
DO $$
DECLARE
    artifact_id constant uuid := 'f9bc16dc-d069-4738-8dce-dfa54cef8d95';
    artifact_title constant text := 'Snail Benchmark – amonit';
    artifact_html constant text := $amonit_html$<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>Shell Growth Model</title>
  <style>
    :root {
      color: #e7e2e0;
      background: #000;
      font-family: system-ui, sans-serif;
    }
    * { box-sizing: border-box; }
    body { margin: 0; }
    main {
      width: min(100% - 2rem, 940px);
      margin: 0 auto;
      padding: clamp(1.25rem, 4vw, 2.75rem) 0 2rem;
    }
    h2 {
      margin: 0 0 0.8rem;
      color: #ff414b;
      font: bold clamp(1.25rem, 4.5vw, 2.1rem)/1.15 "Courier New", monospace;
    }
    .stage {
      position: relative;
      overflow: hidden;
      aspect-ratio: 420 / 260;
      border: 1px solid #2e2929;
      background-color: #000;
      --grid-x: calc(100% / 420);
      --grid-y: calc(100% / 260);
      background-image:
        linear-gradient(to right, #252323 1px, transparent 1px),
        linear-gradient(to bottom, #252323 1px, transparent 1px),
        linear-gradient(to right, #151414 0.5px, transparent 0.5px),
        linear-gradient(to bottom, #151414 0.5px, transparent 0.5px);
      background-size:
        calc(10 * var(--grid-x)) 100%, 100% calc(10 * var(--grid-y)),
        var(--grid-x) 100%, 100% var(--grid-y);
    }
    canvas { display: block; width: 100%; height: 100%; }
    .controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.65rem;
      padding: 0.8rem 0 0.9rem;
      border-bottom: 1px solid #2e2929;
    }
    button {
      background: #141212;
      color: inherit;
      border: 1px solid #403a3a;
      border-radius: 0.3rem;
      padding: 0.45rem 0.65rem;
      font: inherit;
      font-size: 0.85rem;
      cursor: pointer;
    }
    #toggle { min-width: 4.5rem; }
    button:hover { border-color: #ee5156; }
    :focus-visible { outline: 2px solid #ffa29f; outline-offset: 3px; }
    input[type="range"] {
      flex: 1 1 6rem;
      min-width: 0;
      margin: 0;
      accent-color: #ff414b;
      cursor: pointer;
    }
    output {
      min-width: 13ch;
      color: #c9c0bf;
      white-space: nowrap;
      font: 0.8rem/1.35 "Courier New", monospace;
      text-align: right;
    }
    h3 { margin: 1.15rem 0 0.4rem; font-size: 0.95rem; }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem 1.2rem;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 0.85rem;
    }
    a { color: #ff9091; text-underline-offset: 0.2em; }
    a:hover { color: #ffd1ce; }
    @media (max-width: 540px) {
      input[type="range"] { flex-basis: calc(100% - 8rem); order: 1; }
      output { margin-left: auto; }
    }
  </style>
</head>
<body>
  <main>
    <h2>Shell Growth Model</h2>
    <div class="stage">
      <canvas id="shell" role="img" aria-label="Red ammonite shell grows from a point on a millimetre grid.">
        An initially tiny coil grows into a ribbed ammonite shell.
      </canvas>
      <noscript>
        <p style="position:absolute;inset:1rem;margin:0">Enable JavaScript to play the shell animation.</p>
      </noscript>
    </div>
    <div class="controls" aria-label="Playback controls">
      <button id="toggle" type="button">Pause</button>
      <button id="restart" type="button">Restart</button>
      <input id="seek" type="range" min="0" max="185" step="0.1" value="0" aria-label="Animation time">
      <output id="time" for="seek" aria-live="off">0:00 / 3:05</output>
    </div>
    <h3>More:</h3>
    <ul>
      <li><a target="_blank" rel="noopener noreferrer" href="https://demonstrations.wolfram.com/ModelOfShellGrowth/">Wolfram: Model of Shell Growth</a></li>
      <li><a target="_blank" rel="noopener noreferrer" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6452709/">Research article (PubMed Central)</a></li>
    </ul>
  </main>

  <script>
    "use strict";

    const growthSeconds = 180;
    const holdSeconds = 5;
    const cycleSeconds = growthSeconds + holdSeconds;
    const width = 420;
    const height = 260;
    const turns = 3;
    const endAngle = turns * 2 * Math.PI;
    const sweepSteps = 380;
    const startRadius = 3.8;
    const pitch = 0.187;
    const orientation = 0.38;
    const innerEdge = 0;
    const outerEdge = 1;

    const canvas = document.querySelector("#shell");
    const ctx = canvas.getContext("2d");
    const toggle = document.querySelector("#toggle");
    const restart = document.querySelector("#restart");
    const seek = document.querySelector("#seek");
    const timeLabel = document.querySelector("#time");
    const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

    function shellPoint(angle, across) {
      // The whorl widens as its aperture progresses along a logarithmic spiral.
      const taper = Math.min(angle / 0.52, 1);
      const shellRadius = startRadius * Math.exp(pitch * angle) * taper;
      const radius = shellRadius * (0.418 + across * 0.964);
      const bend = 0.14 * Math.sin(across * Math.PI) - 0.17 * across;
      const azimuth = angle + orientation + bend;
      return [radius * Math.cos(azimuth), radius * Math.sin(azimuth)];
    }

    const stationAngles = Array.from({ length: sweepSteps + 1 }, (_, step) => step * endAngle / sweepSteps);
    const tones = [
      { across: 0.00, color: "#380006" },
      { across: 0.04, color: "#58000a" },
      { across: 0.13, color: "#85030e" },
      { across: 0.27, color: "#b51017" },
      { across: 0.40, color: "#df1d24" },
      { across: 0.54, color: "#f52a31" },
      { across: 0.66, color: "#ff3b3e" },
      { across: 0.78, color: "#e52128" },
      { across: 0.90, color: "#b9121a" },
      { across: 0.97, color: "#d21a23" },
      { across: 1.00, color: "#f44747" },
    ];
    const tracks = tones.map(({ across }) => stationAngles.map(angle => shellPoint(angle, across)));
    const fullPoints = tracks.flat();
    const xCoords = fullPoints.map(([x]) => x);
    const yCoords = fullPoints.map(([, y]) => y);
    const originX = (width - Math.max(...xCoords) - Math.min(...xCoords)) / 2;
    const originY = (height - Math.max(...yCoords) - Math.min(...yCoords)) / 2;

    function traceTrack(path, track, step, backwards) {
      for (let index = backwards ? step : 0; index >= 0 && index <= step; index += backwards ? -1 : 1) {
        path.lineTo(...tracks[track][index]);
      }
    }

    function drawWhorl(angle) {
      const completedStep = Math.min(sweepSteps, Math.floor(angle / endAngle * sweepSteps));
      // Paint out from the oldest edge. The forward whorl overlaps the previous turn.
      for (let band = 0; band < tones.length - 1; band++) {
        const path = new Path2D();
        path.moveTo(0, 0);
        traceTrack(path, band, completedStep, false);
        path.lineTo(...shellPoint(angle, tones[band].across));
        path.lineTo(...shellPoint(angle, tones[band + 1].across));
        traceTrack(path, band + 1, completedStep, true);
        path.closePath();
        ctx.fillStyle = tones[band].color;
        ctx.strokeStyle = tones[band].color;
        ctx.lineWidth = 0.34;
        ctx.stroke(path);
        ctx.fill(path);
      }

      ctx.beginPath();
      ctx.moveTo(0, 0);
      traceTrack(ctx, tones.length - 1, completedStep, false);
      ctx.lineTo(...shellPoint(angle, outerEdge));
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = "#ff6767";
      ctx.stroke();

      for (let rib = 0, ribAngle = 0.22; ribAngle < angle - 0.065; rib++) {
        const size = startRadius * Math.exp(pitch * ribAngle);
        const strength = Math.min(1, size / 25);
        const gradient = ctx.createLinearGradient(
          ...shellPoint(ribAngle, innerEdge), ...shellPoint(ribAngle, outerEdge)
        );
        gradient.addColorStop(0, "#430004");
        gradient.addColorStop(0.31, "#e92a2c");
        gradient.addColorStop(0.60, "#ff8277");
        gradient.addColorStop(0.86, "#ff423d");
        gradient.addColorStop(1, "#952126");
        ctx.beginPath();
        ctx.moveTo(...shellPoint(ribAngle + 0.021, 0.03));
        ctx.quadraticCurveTo(...shellPoint(ribAngle + 0.17, 0.53), ...shellPoint(ribAngle - 0.025, 0.987));
        ctx.lineWidth = Math.max(0.3, size * 0.013);
        ctx.strokeStyle = gradient;
        ctx.globalAlpha = 0.75 * strength;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(...shellPoint(ribAngle + 0.037, 0.04));
        ctx.quadraticCurveTo(...shellPoint(ribAngle + 0.19, 0.55), ...shellPoint(ribAngle - 0.009, 0.98));
        ctx.lineWidth = Math.max(0.23, size * 0.006);
        ctx.strokeStyle = "#550207";
        ctx.globalAlpha = 0.53 * strength;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ribAngle += 0.158 + 0.022 * Math.sin(rib * 2.42);
      }

      // The rounded, lit lip marks the current opening.
      const lip = ctx.createLinearGradient(...shellPoint(angle, innerEdge), ...shellPoint(angle, outerEdge));
      lip.addColorStop(0, "#7b050b");
      lip.addColorStop(0.58, "#ff6d66");
      lip.addColorStop(1, "#ff4f50");
      ctx.beginPath();
      for (let step = 0; step <= 20; step++) {
        const point = shellPoint(angle, step / 20);
        if (step === 0) ctx.moveTo(...point);
        else ctx.lineTo(...point);
      }
      ctx.strokeStyle = lip;
      ctx.lineWidth = Math.max(0.55, startRadius * Math.exp(pitch * angle) * 0.017);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.lineCap = "butt";
    }

    let elapsed = prefersReducedMotion.matches ? growthSeconds : 0;
    let playing = !prefersReducedMotion.matches;
    let frameId = 0;
    let previousFrame = performance.now();
    let lastAngle = -1;

    function draw() {
      const growth = Math.min(elapsed / growthSeconds, 1);
      const angle = endAngle * Math.pow(growth, 0.58);
      if (angle === lastAngle) return;
      lastAngle = angle;

      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(originX, originY);
      if (angle < 0.055) {
        ctx.fillStyle = "#ff3b3e";
        ctx.beginPath();
        ctx.arc(0, 0, 0.95, 0, 2 * Math.PI);
        ctx.fill();
        return;
      }
      drawWhorl(angle);
    }

    function clock(seconds) {
      const whole = Math.floor(seconds);
      return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
    }

    function render() {
      draw();
      seek.value = elapsed;
      const label = clock(elapsed) + " / " + clock(cycleSeconds);
      if (timeLabel.value !== label) {
        timeLabel.value = label;
        seek.setAttribute("aria-valuetext", label);
      }
    }

    function tick(now) {
      elapsed = (elapsed + Math.max(0, now - previousFrame) / 1000) % cycleSeconds;
      previousFrame = now;
      render();
      frameId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      toggle.textContent = playing ? "Pause" : "Play";
      cancelAnimationFrame(frameId);
      if (playing) {
        previousFrame = performance.now();
        frameId = requestAnimationFrame(tick);
      }
    }

    function resize() {
      const pixelRatio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
      lastAngle = -1;
      render();
    }

    toggle.addEventListener("click", () => setPlaying(!playing));
    restart.addEventListener("click", () => {
      elapsed = 0;
      previousFrame = performance.now();
      render();
    });
    seek.addEventListener("input", () => {
      elapsed = seek.valueAsNumber;
      previousFrame = performance.now();
      render();
    });
    prefersReducedMotion.addEventListener("change", event => {
      if (event.matches) setPlaying(false);
    });

    new ResizeObserver(resize).observe(canvas);
    resize();
    setPlaying(playing);
  </script>
</body>
</html>
$amonit_html$;
BEGIN
    BEGIN
        PERFORM public.create_website_artifact(artifact_id, artifact_title, artifact_html, 'amonit');
    EXCEPTION WHEN unique_violation THEN
        -- Preserve any existing short link using the same name.
        PERFORM public.create_website_artifact(artifact_id, artifact_title, artifact_html, 'amonit-jxd26');
    END;
END $$;
