(() => {
  const inputs = [...document.querySelectorAll("#digits input")];
  const form = document.getElementById("code-form");
  const submit = document.getElementById("submit");
  const status = document.getElementById("status");
  const lock = document.getElementById("lock");
  const reveal = document.getElementById("reveal");

  // --- Digit inputs: auto-advance, backspace, paste ---------------------------
  inputs.forEach((input, i) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(-1);
      if (input.value && i < inputs.length - 1) inputs[i + 1].focus();
      if (inputs.every((el) => el.value)) form.requestSubmit();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && i > 0) inputs[i - 1].focus();
    });
    input.addEventListener("paste", (e) => {
      const digits = (e.clipboardData.getData("text").match(/\d/g) || []).slice(0, 3);
      if (!digits.length) return;
      e.preventDefault();
      digits.forEach((d, j) => { if (inputs[j]) inputs[j].value = d; });
      (inputs[digits.length] || inputs[inputs.length - 1]).focus();
      if (inputs.every((el) => el.value)) form.requestSubmit();
    });
  });
  inputs[0].focus();

  // --- Decryption --------------------------------------------------------------
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function decrypt(code) {
    const p = window.PAYLOAD;
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: fromB64(p.salt), iterations: p.iterations, hash: "SHA-256" },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"],
    );
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(p.iv) }, key, fromB64(p.data));
    return new TextDecoder().decode(plain);
  }

  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const code = inputs.map((el) => el.value).join("");
    if (!/^\d{3}$/.test(code)) return;

    busy = true;
    submit.disabled = true;
    status.className = "status";
    status.textContent = "Checking…";

    try {
      const html = await decrypt(code);
      document.getElementById("message").innerHTML = html;
      lock.hidden = true;
      reveal.hidden = false;
      celebrate();
    } catch {
      status.className = "status error";
      status.textContent = "Not quite — check the crossword and try again.";
      lock.classList.remove("shake");
      void lock.offsetWidth; // restart animation
      lock.classList.add("shake");
      inputs.forEach((el) => (el.value = ""));
      inputs[0].focus();
    } finally {
      busy = false;
      submit.disabled = false;
    }
  });

  // --- Confetti ----------------------------------------------------------------
  function celebrate() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("confetti");
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener("resize", resize);

    const colors = ["#e2457a", "#f7a541", "#4fc3f7", "#81c784", "#ba68c8", "#ffd54f"];
    const pieces = Array.from({ length: 180 }, () => ({
      x: Math.random() * innerWidth,
      y: -20 - Math.random() * innerHeight,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vy: 2 + Math.random() * 3,
      vx: -1 + Math.random() * 2,
      rot: Math.random() * Math.PI,
      vr: -0.1 + Math.random() * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const start = performance.now();
    (function frame(now) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        if (p.y < innerHeight + 20) alive = true;
        else if (now - start < 4000) { p.y = -20; p.x = Math.random() * innerWidth; alive = true; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(start);
  }
})();
