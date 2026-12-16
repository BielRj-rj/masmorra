(() => {
  "use strict";

  const data = window.GUIDE_3D;
  const STORAGE_KEY = "masmorra.guide3d.v1";
  const SYNC_TOLERANCE_SECONDS = 0.06;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const styleById = Object.fromEntries(data.styles.map((style) => [style.id, style]));
  const worldById = Object.fromEntries(data.worlds.map((world) => [world.id, world]));

  const mediaPath = (styleId, worldId, extension) => `media/${styleId}/${worldId}.${extension}`;
  const $ = (selector, root = document) => root.querySelector(selector);
  const element = (tag, attributes = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) {
      if (key === "text") node.textContent = value;
      else if (key.startsWith("data-") || key.startsWith("aria-") || key === "role") node.setAttribute(key, value);
      else node[key] = value;
    }
    node.append(...children);
    return node;
  };

  // ---- Saved choices ---------------------------------------------------------------------------------------

  const saved = (() => {
    try {
      return { styles: [], worlds: [], notes: "", ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
    } catch {
      return { styles: [], worlds: [], notes: "" };
    }
  })();
  const persist = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* private mode: choices live only in this tab */ }
  };

  // ---- Shared pieces ---------------------------------------------------------------------------------------

  /** A radio-like row of buttons; returns a setter that updates the checked button without firing onChange. */
  function buildPicker(container, items, initial, onChange) {
    const buttons = items.map((item) => {
      const button = element("button", { type: "button", role: "radio", text: item.label, "aria-checked": String(item.id === initial) });
      button.dataset.id = item.id;
      button.addEventListener("click", () => {
        select(item.id);
        onChange(item.id);
      });
      return button;
    });
    container.replaceChildren(...buttons);
    const select = (id) => buttons.forEach((button) => button.setAttribute("aria-checked", String(button.dataset.id === id)));
    container.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      event.stopPropagation();
      const current = buttons.findIndex((button) => button.getAttribute("aria-checked") === "true");
      const next = buttons[(current + step + buttons.length) % buttons.length];
      next.focus();
      next.click();
    });
    return select;
  }

  const styleItems = data.styles.map((style) => ({ id: style.id, label: style.name }));
  const worldItems = data.worlds.map((world) => ({ id: world.id, label: world.name }));

  /** Swaps a video's clip and resumes from the same moment, so the comparison feels instant. */
  function swapClip(video, styleId, worldId, keepTime = true) {
    const resumeAt = keepTime ? video.currentTime : 0;
    const wasPlaying = !video.paused || video.dataset.wantsPlay === "true";
    video.poster = mediaPath(styleId, worldId, "webp");
    video.src = mediaPath(styleId, worldId, "mp4");
    video.addEventListener("loadedmetadata", () => {
      video.currentTime = video.duration ? resumeAt % video.duration : 0;
      if (wasPlaying) video.play().catch(() => {});
    }, { once: true });
  }

  /** Plays videos only while they are on screen (and never on their own when the user prefers less motion). */
  const visibility = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const video = entry.target;
      if (entry.isIntersecting && !reducedMotion && video.dataset.autoplay === "true") {
        if (!video.src && video.dataset.src) video.src = video.dataset.src;
        video.play().then(() => video.closest(".card__screen, .world__screen")?.classList.add("is-playing")).catch(() => {});
      } else if (!entry.isIntersecting) {
        video.pause();
      }
    }
  }, { threshold: 0.55 });

  function lazyClip(styleId, worldId, label) {
    const screen = element("div", { className: "card__screen world__screen" });
    const poster = element("img", { src: mediaPath(styleId, worldId, "webp"), alt: label, loading: "lazy", width: 960, height: 540 });
    const video = element("video", { muted: true, loop: true, playsInline: true, preload: "none" });
    video.setAttribute("aria-label", label);
    video.dataset.autoplay = "true";
    video.dataset.src = mediaPath(styleId, worldId, "mp4");
    screen.append(video, poster);
    screen.addEventListener("click", () => {
      if (!video.src) video.src = video.dataset.src;
      if (video.paused) {
        video.play().then(() => screen.classList.add("is-playing")).catch(() => {});
      } else {
        video.pause();
      }
    });
    visibility.observe(video);
    const retarget = (newStyle, newWorld, newLabel) => {
      poster.src = mediaPath(newStyle, newWorld, "webp");
      poster.alt = newLabel;
      video.setAttribute("aria-label", newLabel);
      video.dataset.src = mediaPath(newStyle, newWorld, "mp4");
      if (video.src) swapClip(video, newStyle, newWorld, false);
    };
    return { screen, retarget };
  }

  function starButton(kind, id) {
    const list = saved[kind];
    const button = element("button", { type: "button", className: "star", "aria-pressed": String(list.includes(id)) });
    const paint = () => {
      const on = list.includes(id);
      button.setAttribute("aria-pressed", String(on));
      button.textContent = on ? "★ Escolhido" : "☆ Gostei";
    };
    button.addEventListener("click", () => {
      const index = list.indexOf(id);
      if (index >= 0) list.splice(index, 1); else list.push(id);
      persist();
      paint();
      renderPicks();
    });
    paint();
    starButtons.push(paint);
    return button;
  }
  const starButtons = [];

  // ---- 01 Monitor ------------------------------------------------------------------------------------------

  const monitor = { style: "cel", world: "city_day" };
  const monitorVideo = $("[data-monitor-video]");
  const monitorToggle = $("[data-monitor-toggle]");
  const paintSlate = () => {
    $("[data-monitor-style]").textContent = styleById[monitor.style].name;
    $("[data-monitor-world]").textContent = worldById[monitor.world].name;
  };
  const showMonitor = () => {
    swapClip(monitorVideo, monitor.style, monitor.world);
    paintSlate();
  };
  const selectMonitorStyle = buildPicker($("[data-style-picker]"), styleItems, monitor.style, (id) => { monitor.style = id; showMonitor(); });
  const selectMonitorWorld = buildPicker($("[data-world-picker]"), worldItems, monitor.world, (id) => { monitor.world = id; showMonitor(); });
  monitorVideo.dataset.wantsPlay = String(!reducedMotion);
  showMonitor();

  const paintToggle = () => {
    const playing = !monitorVideo.paused;
    monitorToggle.textContent = playing ? "❚❚" : "▶";
    monitorToggle.setAttribute("aria-label", playing ? "Pausar" : "Tocar");
  };
  const toggleMonitor = () => {
    if (monitorVideo.paused) monitorVideo.play().catch(() => {}); else monitorVideo.pause();
    monitorVideo.dataset.wantsPlay = String(monitorVideo.paused);
  };
  monitorToggle.addEventListener("click", toggleMonitor);
  monitorVideo.addEventListener("click", toggleMonitor);
  monitorVideo.addEventListener("play", paintToggle);
  monitorVideo.addEventListener("pause", paintToggle);
  paintToggle();

  let monitorInView = false;
  new IntersectionObserver(([entry]) => { monitorInView = entry.isIntersecting; }, { threshold: 0.4 }).observe(monitorVideo);

  document.addEventListener("keydown", (event) => {
    if (!monitorInView || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest("input, textarea, select, [role=radiogroup]")) return;
    const cycle = (items, current, step) => items[(items.findIndex((item) => item.id === current) + step + items.length) % items.length].id;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      monitor.style = cycle(styleItems, monitor.style, event.key === "ArrowRight" ? 1 : -1);
      selectMonitorStyle(monitor.style);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      monitor.world = cycle(worldItems, monitor.world, event.key === "ArrowDown" ? 1 : -1);
      selectMonitorWorld(monitor.world);
    } else if (event.key === " ") {
      toggleMonitor();
      event.preventDefault();
      return;
    } else {
      return;
    }
    event.preventDefault();
    showMonitor();
  });

  // ---- 02 Side by side -------------------------------------------------------------------------------------

  const compare = { styles: ["realistic", "cel"], world: "village" };
  const compareVideos = [0, 1].map((side) => $(`[data-compare-video="${side}"]`));
  const loadCompare = () => {
    compareVideos.forEach((video, side) => {
      video.poster = mediaPath(compare.styles[side], compare.world, "webp");
      video.src = mediaPath(compare.styles[side], compare.world, "mp4");
      video.setAttribute("aria-label", `${styleById[compare.styles[side]].name} em ${worldById[compare.world].name}`);
    });
    Promise.all(compareVideos.map((video) => new Promise((resolve) => video.addEventListener("loadeddata", resolve, { once: true })))).then(() => {
      if (reducedMotion) return;
      compareVideos.forEach((video) => { video.currentTime = 0; video.play().catch(() => {}); });
    });
  };
  compareVideos.forEach((video, side) => {
    const select = $(`[data-compare-select="${side}"]`);
    select.append(...styleItems.map((item) => element("option", { value: item.id, text: item.label, selected: item.id === compare.styles[side] })));
    select.addEventListener("change", () => { compare.styles[side] = select.value; loadCompare(); });
    video.addEventListener("click", () => compareVideos.forEach((each) => (video.paused ? each.play().catch(() => {}) : each.pause())));
  });
  buildPicker($("[data-compare-world]"), worldItems, compare.world, (id) => { compare.world = id; loadCompare(); });
  // The left clip leads; the right one is nudged back whenever it drifts.
  const keepInSync = () => {
    const [leader, follower] = compareVideos;
    if (!leader.paused && !follower.seeking && Math.abs(leader.currentTime - follower.currentTime) > SYNC_TOLERANCE_SECONDS) {
      follower.currentTime = leader.currentTime;
    }
    requestAnimationFrame(keepInSync);
  };
  requestAnimationFrame(keepInSync);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !compareVideos[0].src) loadCompare();
    if (!entry.isIntersecting) compareVideos.forEach((video) => video.pause());
    else if (compareVideos[0].src && !reducedMotion) compareVideos.forEach((video) => video.play().catch(() => {}));
  }, { threshold: 0.3 }).observe($(".compare"));

  // ---- 03 Style cards --------------------------------------------------------------------------------------

  let cardWorld = "city_day";
  const cards = data.styles.map((style) => {
    const clip = lazyClip(style.id, cardWorld, `${style.name} em ${worldById[cardWorld].name}`);
    const scores = element("div", { className: "scores" }, Object.entries(data.scoreLabels).map(([key, label]) =>
      element("div", { className: "score" }, [
        element("span", { text: label }),
        element("span", { className: "score__bar", role: "img", "aria-label": `${style.scores[key]} de 5` },
          [1, 2, 3, 4, 5].map((step) => element("i", { className: step <= style.scores[key] ? "on" : "" }))),
      ])));
    const card = element("article", { className: "card" }, [
      clip.screen,
      element("div", { className: "card__title" }, [element("h3", { text: style.name }), starButton("styles", style.id)]),
      element("p", { className: "card__tagline", text: style.tagline }),
      element("p", { className: "card__lineage", text: style.lineage }),
      element("div", { className: "card__lists" }, [
        element("ul", { className: "card__pros" }, style.pros.map((text) => element("li", { text }))),
        element("ul", { className: "card__cons" }, style.cons.map((text) => element("li", { text }))),
      ]),
      scores,
    ]);
    return { style, card, clip };
  });
  $("[data-style-grid]").replaceChildren(...cards.map((entry) => entry.card));
  buildPicker($("[data-card-world]"), worldItems, cardWorld, (id) => {
    cardWorld = id;
    cards.forEach(({ style, clip }) => clip.retarget(style.id, id, `${style.name} em ${worldById[id].name}`));
  });

  // ---- 04 Worlds -------------------------------------------------------------------------------------------

  $("[data-world-grid]").replaceChildren(...data.worlds.map((world) => {
    const clip = lazyClip("realistic", world.id, `${world.name}, estilo realista`);
    return element("article", { className: "world" }, [
      clip.screen,
      element("p", { className: "world__kind", text: world.kind }),
      element("div", { className: "card__title" }, [element("h3", { text: world.name }), starButton("worlds", world.id)]),
      element("p", { text: world.text }),
    ]);
  }));
  $("[data-ideas]").replaceChildren(...data.ideas.map((idea) => element("div", {}, [element("h3", { text: idea.title }), element("p", { text: idea.text })])));

  // ---- 05 Cast ---------------------------------------------------------------------------------------------

  $("[data-lineup-note]").textContent = data.lineupNote;
  const castImage = $("[data-cast-image]");
  buildPicker($("[data-cast-picker]"), styleItems, "cel", (id) => {
    castImage.src = `media/${id}/lineup.webp`;
    castImage.alt = `Elenco no estilo ${styleById[id].name}`;
  });

  // ---- 06 Decision -----------------------------------------------------------------------------------------

  const picksBox = $("[data-picks]");
  const status = $("[data-status]");
  function renderPicks() {
    const chips = [
      ...saved.styles.filter((id) => styleById[id]).map((id) => element("span", { className: "chip", text: styleById[id].name })),
      ...saved.worlds.filter((id) => worldById[id]).map((id) => element("span", { className: "chip chip--world", text: worldById[id].name })),
    ];
    picksBox.replaceChildren(...(chips.length ? chips : [element("span", { className: "empty", text: "Nada marcado ainda." })]));
    $("[data-pick-count]").textContent = String(chips.length);
  }
  const notes = $("[data-notes]");
  notes.value = saved.notes;
  notes.addEventListener("input", () => { saved.notes = notes.value; persist(); });

  $("[data-copy]").addEventListener("click", async () => {
    const names = (ids, table) => ids.filter((id) => table[id]).map((id) => table[id].name).join(", ") || "nenhum";
    const summary = [
      "Masmorra · decisão de estilo 3D",
      `Estilos: ${names(saved.styles, styleById)}`,
      `Mundos: ${names(saved.worlds, worldById)}`,
      saved.notes.trim() ? `Notas: ${saved.notes.trim()}` : "",
    ].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      status.textContent = "Resumo copiado.";
    } catch {
      notes.focus();
      status.textContent = "Não consegui copiar; o navegador bloqueou a área de transferência.";
    }
  });
  $("[data-clear]").addEventListener("click", () => {
    saved.styles.length = 0;
    saved.worlds.length = 0;
    persist();
    starButtons.forEach((paint) => paint());
    renderPicks();
    status.textContent = "Escolhas limpas.";
  });
  renderPicks();
})();
