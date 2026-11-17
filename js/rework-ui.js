(function () {
  "use strict";
  const R = Rework;
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const img = (key, cls = "face") =>
    `<img class="${cls}" src="assets/sprites/${esc(key)}.png" alt="">`;
  const button = (id, label, disabled = false, cls = "") =>
    `<button data-act="${id}" ${disabled ? "disabled" : ""} class="${cls}">${label}</button>`;
  const U = (R.UI = {
    actions: new Map(),
    root: null,
    scene: null,
    modalState: null,
    subUntil: 0,
    init() {
      if (this.root) return;
      this.root = document.createElement("div");
      this.root.id = "rebirth-ui";
      document.body.appendChild(this.root);
      this.root.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        AudioBus.init();
      });
      this.root.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-act]");
        if (!b || b.disabled) return;
        e.stopPropagation();
        R.Sound.file("ui", "click_001", 0.35);
        this.actions.get(b.dataset.act)?.();
      });
      document.addEventListener(
        "keydown",
        (e) => {
          if (e.code === "Escape" && this.modalState) {
            e.preventDefault();
            e.stopPropagation();
            if (this.modalState.allowClose) this.close();
          }
          if (e.code === "Tab" && this.modalState?.kind === "build") {
            e.preventDefault();
            e.stopPropagation();
            this.close();
          }
        },
        true,
      );
      const refit = () => requestAnimationFrame(() => this.fit());
      window.addEventListener("resize", refit);
      GAME.scale.on(Phaser.Scale.Events.RESIZE, refit);
    },
    fit() {
      const c = GAME.canvas.getBoundingClientRect();
      this.root.style.left = c.left + "px";
      this.root.style.top = c.top + "px";
      this.root.style.transform = `scale(${c.width / 1280})`;
    },
    on(id, fn) {
      this.actions.set(id, fn);
      return id;
    },
    mount(scene, mode) {
      this.init();
      if (this.modalState) this.close();
      this.scene = scene;
      this.mode = mode;
      this._nextUI = 0;
      this.actions.clear();
      this.root.innerHTML =
        '<div class="main"></div><div class="overlay"></div><div class="subtitle" hidden></div><div class="toast" hidden></div>';
      this.fit();
      scene.events.once("shutdown", () => {
        if (this.scene === scene) {
          if (this.modalState) this.close();
          this.root.innerHTML = "";
        }
      });
    },
    open(
      scene,
      title,
      desc,
      body,
      { allowClose = true, kind = "panel", footer = "" } = {},
    ) {
      if (this.scene !== scene) this.mount(scene, scene.scene.key);
      if (!this.modalState)
        this.modalState = {
          scene,
          busy: scene.busy,
          modal: scene._modalOpen,
          pause: scene.pausePanel,
          build: scene.buildPanel,
          allowClose,
          kind,
        };
      this.modalState.allowClose = allowClose;
      this.modalState.kind = kind;
      if (scene.scene.key === "hub") scene.busy = "rework";
      else scene._modalOpen = true;
      this.subUntil = 0;
      this.root.querySelector(".subtitle").hidden = true;
      this.on("close", () => this.close());
      this.root.querySelector(".overlay").innerHTML =
        `<div class="modal-shade"><section class="modal"><header class="modal-head"><div><h2>${title}</h2><p>${desc}</p></div>${allowClose ? button("close", "✕", "", "close") : ""}</header>${body}${footer ? '<footer class="footer">' + footer + "</footer>" : ""}</section></div>`;
    },
    close() {
      const m = this.modalState;
      if (!m) return;
      const s = m.scene;
      s.busy = m.busy;
      s._modalOpen = m.modal;
      s.pausePanel = m.pause;
      s.buildPanel = m.build;
      if (s.time) s.time.paused = false;
      this.modalState = null;
      this.root.querySelector(".overlay")?.replaceChildren();
      if (s.scene?.key === "select") s._refresh?.();
    },
    toast(message) {
      const el = this.root?.querySelector(".toast");
      if (!el) return;
      el.textContent = message;
      el.style.top = this.scene?.boss?.active ? "140px" : "91px";
      el.hidden = false;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => (el.hidden = true), 2400);
    },
    subtitle(message) {
      const el = this.root?.querySelector(".subtitle");
      if (!el) return;
      el.textContent = message;
      el.hidden = false;
      this.subUntil = performance.now() + 4200;
    },
    field(id, value) {
      const e = this.root.querySelector("#" + id);
      if (e && e.textContent !== String(value)) e.textContent = value;
    },
    hud(scene, mode) {
      this.mount(scene, mode);
      const hub = mode === "hub";
      const h = HEROES[scene.heroId || "warrior"];
      this.root.querySelector(".main").innerHTML =
        `<div class="rail"><div><span class="brand" id="zone">ТРИГЛАВ</span> <span class="small muted" id="chapter"></span></div><div class="resources">${hub ? '<span>Вера <b id="faith"></b></span><span>Пища <b id="food"></b></span><span>Древо <b id="wood"></b></span><span>Камень <b id="stone"></b></span><span>Преданность <b id="devotion"></b></span>' : '<span>Золото <b id="gold"></b></span>'}<span>Осколки <b id="shards"></b></span></div></div><div class="objective" id="objective"></div><div class="prompt" id="prompt" hidden></div><div class="dock">${
          hub
            ? '<div class="plate"><span class="gold">БОЖЕСТВО ДОМА</span><p class="small muted">WASD · E взаимодействие · Q/Z у лестниц</p><div class="nav">' +
              button("cult", "Культ") +
              button("council", "Военный совет") +
              button("arsenal", "Облики") +
              button("gods", "Покровители") +
              "</div></div>"
            : `<div class="plate hero-panel">${img("hero_" + scene.heroId + (META.equippedSkins[scene.heroId] ? "_alt" : ""), "portrait")}<div class="bars"><div>${esc(L(h.name))} <span id="hp" class="small"></span></div><div class="bar"><i id="hp-fill"></i></div><div class="bar energy"><i id="energy-fill"></i></div><span id="energy" class="small muted"></span></div></div><div class="plate"><div class="skills">${[
                ["ПКМ", "skill", "⚔"],
                ["Q", "q", "◈"],
                ["R", "r", "✦"],
                ["Space", "dash", "➤"],
              ]
                .map(
                  ([key, id, g]) =>
                    `<div class="skill" title="${id === "dash" ? "Рывок" : esc(L(h.abilities[id].name)) + " · " + { skill: 25, q: 35, r: 60 }[id] + " энергии"}"><em>${g}</em><small>${key}${id === "dash" ? "" : " · " + { skill: 25, q: 35, r: 60 }[id] + "⚡"}</small><div class="cd" id="cd-${id}"></div></div>`,
                )
                .join("")}</div></div>`
        }<div class="plate nav">${button("build", hub ? "События" : "Tab · Билд")}${button("pause", "Esc · Пауза")}</div></div><div class="boss" hidden><span id="boss-name"></span><div class="bar"><i id="boss-fill"></i></div></div>`;
      this.on("cult", () => this.cult(scene));
      this.on("council", () => this.council(scene));
      this.on("arsenal", () => this.arsenal(scene));
      this.on("gods", () => this.gods(scene));
      this.on("build", () => (hub ? this.journal(scene) : this.build(scene)));
      this.on("pause", () => this.pause(scene));
      this.update(scene);
    },
    update(s) {
      const now = performance.now();
      if (now < (this._nextUI || 0)) return;
      this._nextUI = now + (SETTINGS.lowPower ? 80 : 32);
      if (this.scene !== s || !this.root.querySelector("#zone")) return;
      if (performance.now() > this.subUntil)
        this.root.querySelector(".subtitle").hidden = true;
      const hub = s.scene.key === "hub";
      if (hub) {
        const c = META.cult;
        for (const k of ["food", "wood", "stone", "faith", "devotion"])
          this.field(k, Math.floor(c[k]));
        this.field(
          "zone",
          { domain: "ДОМЕН", hall: "ЧЕРТОГ", caves: "ПЕЩЕРЫ" }[s.currentLayer],
        );
        this.field(
          "chapter",
          c.followers.length +
            " последователей · " +
            Object.values(META.unlocked).filter(Boolean).length +
            "/5 героев",
        );
        this.field("shards", META.shards);
        this.field(
          "objective",
          s.currentLayer === "caves"
            ? "Подношения открывают памятные знаки. Каждый класс можно опробовать на арене."
            : s.currentLayer === "hall"
              ? "Хроника хранит память. Арсенал — облики. Совет — цель следующего похода."
              : "Тёмный Трон · " +
                (META.enemyThrone || 0) +
                "/6. Главная линия: " +
                { top: "Топ", mid: "Мид", bot: "Бот" }[META.war.focus] +
                ". Развивайте общину и готовьте героя.",
        );
        const n = s.nearObj;
        const prompt = this.root.querySelector("#prompt");
        prompt.hidden = !n;
        prompt.textContent = n
          ? "E — " +
            (n.target.title ||
              n.target.name ||
              n.target.label ||
              (n.kind === "ladder" ? "Пройти по лестнице" : "Поговорить"))
          : "";
      } else {
        const p = s.p;
        if (!p) return;
        this.field("zone", L(REGIONS[s.region]?.name) || "Арена");
        this.field(
          "chapter",
          s.mode === "training"
            ? "Тренировка"
            : "Комната " +
                (RUN.roomIndex + 1) +
                "/5 · Биом " +
                (RUN.regionIndex + 1) +
                "/4",
        );
        this.field("gold", RUN.gold);
        this.field("shards", RUN.shardsEarned);
        this.field(
          "hp",
          Math.ceil(p.hp) +
            " / " +
            Math.ceil(p.maxHp) +
            (p.shield > 0 ? " · Щит " + Math.ceil(p.shield) : ""),
        );
        this.field(
          "energy",
          Math.floor(p.energy) +
            " энергии · " +
            RUN.blessings.length +
            " даров · Комбо " +
            p.combo +
            "/" +
            p.comboLen,
        );
        this.root.querySelector("#hp-fill").style.width =
          clamp((p.hp / p.maxHp) * 100, 0, 100) + "%";
        this.root.querySelector("#energy-fill").style.width = p.energy + "%";
        for (const [id, key] of [
          ["skill", "skillT"],
          ["q", "qT"],
          ["r", "ultT"],
          ["dash", "dashT"],
        ]) {
          const el = this.root.querySelector("#cd-" + id),
            cd = p[key] || 0;
          el.style.display = cd > 0 ? "block" : "none";
          el.textContent = cd.toFixed(1);
        }
        const boss = this.root.querySelector(".boss");
        boss.hidden = !s.boss?.active;
        if (s.boss?.active) {
          this.field("boss-name", L(ENEMIES[s.boss.type].name));
          this.root.querySelector("#boss-fill").style.width =
            (100 * s.boss.hpVal) / s.boss.maxHp + "%";
        }
        let objective = s.roomCleared
          ? "Комната пройдена · Найдите открытую дверь"
          : s.nodeType === "lane"
            ? s.siege?.hp > 0
              ? "Протолкните линию. Союзники прикрывают от башни."
              : "Зачистите линию"
            : s.nodeType === "boss"
              ? "Победите хранителя региона"
              : s.roomKind === "rest"
                ? "Подойдите к духу у костра"
                : s.roomKind === "event"
                  ? "Подойдите к купцу"
                  : "Зачистите лагерь и заберите дары";
        this.field("objective", objective);
        const prompt = this.root.querySelector("#prompt");
        prompt.hidden =
          !s.roomCleared &&
          !["rest", "event"].includes(s.roomKind) &&
          !p.hidden;
        prompt.textContent = p.hidden
          ? "СКРЫТ В КУСТАХ"
          : s.roomCleared
            ? (s.roomOptions || [])
                .map((o) => "E · " + o.label)
                .join("    /    ")
            : "E — взаимодействовать";
      }
    },
    reward(s, opts = {}) {
      if (opts.heal)
        s.p.hp = Math.min(
          s.p.maxHp,
          s.p.hp + (s.p.maxHp - s.p.hp) * Math.min(1, s.p.healMult || 1),
        );
      const offers = R.Boons.offers(!!opts.heroic),
        body = `<div class="grid ${offers.length === 4 ? "four" : ""}">${offers
          .map((o, i) => {
            const b = R.Boons.entry(o.id),
              rare = R.Boons.rarities.find((r) => r.id === o.rarity),
              rank = RUN.boonRanks?.[b.id]?.rank || 0,
              replace =
                b.slot &&
                RUN.blessings.find(
                  (id) => R.Boons.entry(id)?.slot === b.slot && id !== b.id,
                );
            this.on("boon" + i, () => {
              if (!R.Boons.take(s, o)) return;
              this.close();
              AudioBus.play("levelUp");
              opts.done?.();
            });
            return `<article class="card" style="border-top:3px solid ${rare.color}">${img("spirit_" + b.god)}<span class="tag" style="color:${rare.color}">${rare.name} · ${b.duo ? "СВЯЗКА" : R.godName[b.god]}</span><h3>${esc(L(b.name))}</h3><p>${esc(R.Boons.describe(b.id, { rank: rank + 1, rarity: o.rarity }))}</p><span class="small gold">${b.hero ? "Меняет механику навыка" : b.slot ? "Основная атака" : rank ? "Усиление · " + (rank + 1) + "/3" : "Пассивный дар"}${replace ? "<br>Заменит: " + esc(L(R.Boons.entry(replace).name)) : ""}</span>${button("boon" + i, rank ? "Усилить" : "Принять дар")}</article>`;
          })
          .join("")}</div>`;
      this.on("reroll", () => {
        if (RUN.rerolls <= 0) return;
        RUN.rerolls--;
        this.reward(s, opts);
      });
      this.open(
        s,
        opts.heroic ? "КУЗНЯ СУДЬБЫ" : "ДАРЫ ПОКРОВИТЕЛЕЙ",
        opts.heal
          ? "Здоровье восстановлено. Выберите направление билда."
          : "Дары складываются в связки. Повторный выбор усиливает дар до третьего уровня.",
        body,
        {
          allowClose: false,
          kind: "reward",
          footer: button(
            "reroll",
            "Перебросить · " + RUN.rerolls,
            RUN.rerolls <= 0,
          ),
        },
      );
    },
    build(s) {
      const slots = RUN.blessings
        .map((id) => {
          const b = R.Boons.entry(id),
            rank = RUN.boonRanks?.[id];
          return b
            ? `<div class="row">${img("spirit_" + b.god)}<div><b>${esc(L(b.name))}</b><div class="small muted">${esc(R.Boons.describe(b.id))} · Ур. ${rank?.rank || 1} · ${R.Boons.rarities.find((r) => r.id === rank?.rarity)?.name || "Обычное"}</div></div></div>`
            : "";
        })
        .join("");
      const items = RUN.items
        .map((id) => {
          const it = SHOP.find((it) => it.id === id);
          return `<div class="row"><div><b>${esc(L(it.name))}</b><p class="small muted">${esc(L(it.desc))}</p></div></div>`;
        })
        .join("");
      this.open(
        s,
        "БИЛД ГЕРОЯ",
        `Урон ${Math.round(s.p.damage)} · HP ${Math.round(s.p.maxHp)} · Скорость атаки ${(1 / s.p.atkCd).toFixed(1)}/с · Защита ${Math.round(s.p.armor * 100)}%`,
        `<div class="split"><section><h3>Дары и связки</h3><div class="scroll">${slots || '<p class="muted">Первый дар ждёт после зачистки комнаты.</p>'}</div></section><section><h3>Снаряжение</h3>${items || '<p class="muted">Предметы продаёт купец.</p>'}<div class="notice small">Совет: выберите основной урон, затем поддержку его статуса. Яд усиливает Грозовую заразу; щиты поддерживают кровавый бой.</div></section></div>`,
        { kind: "build" },
      );
    },
    pause(s) {
      if (this.modalState) {
        if (this.modalState.allowClose) this.close();
        return;
      }
      this.on("resume", () => this.close());
      this.on("leave", () => {
        this.close();
        if (s.scene.key === "hub") fadeTo(s, "title");
        else if (s.mode === "training") fadeTo(s, "hub", { layer: "caves" });
        else s.lose();
      });
      this.on("settings", () => this.settings(s));
      this.open(
        s,
        "ПАУЗА",
        "Мир ждёт вашего решения.",
        `<div class="grid">${button("resume", "Продолжить")}${button("settings", "Настройки")}${button("leave", s.scene.key === "hub" ? "Главное меню" : s.mode === "training" ? "В Пещеры" : "Завершить поход", false, "danger")}</div>`,
      );
    },
    settings(s) {
      this.on("quality", () => {
        SETTINGS.lowPower = !SETTINGS.lowPower;
        SETTINGS.particles = SETTINGS.lowPower ? 0.5 : 1;
        persistSettings();
        this.settings(s);
      });
      this.on("voice", () => {
        SETTINGS.voice = SETTINGS.voice === false;
        persistSettings();
        this.settings(s);
      });
      this.open(
        s,
        "НАСТРОЙКИ",
        "Сохраняются в этом браузере.",
        `<div class="grid two"><div class="card"><h3>Звук</h3>${["volM", "volMu", "volS"].map((key, i) => `<label>${["Общая громкость", "Музыка", "Эффекты"][i]} <input type="range" data-volume="${key}" min="0" max="1" step=".05" value="${SETTINGS[key]}"></label>`).join("")}${button("voice", "Русские реплики: " + (SETTINGS.voice === false ? "выкл." : "вкл."))}<p>Русская речь использует установленный голос устройства. Короткие английские реплики диктора Kenney встроены в игру.</p></div><div class="card"><h3>Производительность</h3>${button("quality", "Режим слабого ноутбука: " + (SETTINGS.lowPower ? "вкл." : "выкл."))}<p>Уменьшает фоновые эффекты. Поля мира статические, без тяжёлого постпроцессинга.</p></div></div>`,
      );
      this.root.querySelectorAll("[data-volume]").forEach(
        (el) =>
          (el.oninput = () => {
            SETTINGS[el.dataset.volume] = Number(el.value);
            AudioBus.setVols();
            persistSettings();
          }),
      );
    },
    cult(s) {
      const c = META.cult;
      const followers = c.followers
        .map(
          (f) =>
            `<div class="row">${img("npc_" + (f.id % 3 === 0 ? "guard" : f.id % 3 === 1 ? "merchant" : "child"))}<div class="grow"><b>${esc(f.name)}</b><div class="small muted">${esc(f.trait)} · ${R.jobs[f.job]}</div></div>${Object.entries(
              R.jobs,
            )
              .map(([job, label]) => {
                this.on("job" + f.id + job, () => {
                  R.Cult.assign(f.id, job);
                  this.cult(s);
                });
                return button(
                  "job" + f.id + job,
                  label,
                  false,
                  f.job === job ? "active" : "small",
                );
              })
              .join("")}</div>`,
        )
        .join("");
      const buildings = Object.entries(c.structures)
        .map(([key, level]) => {
          this.on("build" + key, () => {
            if (!R.Cult.build(key)) this.toast("Не хватает дерева или камня");
            this.cult(s);
          });
          return `<div class="row"><div class="grow"><b>${{ farm: "Хозяйство", dorm: "Обитель", chapel: "Часовня", kitchen: "Трапезная" }[key]} · ${level}/3</b><div class="small muted">${{ farm: "Ресурсы собираются быстрее", dorm: "Больше места для последователей", chapel: "Дополнительный переброс даров и защита", kitchen: "Герой начинает с большим максимумом HP" }[key]}</div></div>${button("build" + key, level >= 3 ? "Максимум" : 12 + level * 10 + " дерева · " + (8 + level * 8) + " камня", level >= 3)}</div>`;
        })
        .join("");
      for (const type of ["feast", "sermon", "vigil"])
        this.on(type, () => {
          if (!R.Cult.ritual(type))
            this.toast("Нужны ресурсы; один обряд между походами");
          this.cult(s);
        });
      this.open(
        s,
        "ЖИВОЙ КУЛЬТ",
        `${c.followers.length} последователей · Вера ${Math.floor(c.faith)}% · Развивается во время походов и пребывания в Домене`,
        `<div class="split"><section><h3>Община и работа</h3><div class="scroll">${followers}</div></section><section><h3>Развитие поселения</h3>${buildings}<h3 style="margin-top:20px">Обряды</h3><div class="tabs">${button("feast", "Пир · 12 пищи")}${button("sermon", "Проповедь · 5 преданности")}${button("vigil", "Дозор · 8 преданности")}</div><p class="small muted">Пир укрепляет веру, проповедь приносит славу, дозор укрепляет все три линии.</p></section></div>`,
        { kind: "cult" },
      );
    },
    council(s) {
      const w = META.war;
      const body = ["top", "mid", "bot"]
        .map((lane, i) => {
          this.on("lane" + lane, () => {
            w.focus = lane;
            saveMeta();
            this.council(s);
          });
          return `<div class="card"><span class="tag">ЛИНИЯ ${i + 1}</span><h3>${["Топ · Воинство", "Мид · Сердце", "Бот · Ветер"][i]}</h3><div class="meter"><i style="width:${w.lanes[i]}%"></i></div><p>Влияние Домена ${w.lanes[i]}%<br>${["+8% урона героя", "+15 начальной энергии", "Рывок перезаряжается быстрее"][i]}</p>${button("lane" + lane, w.focus === lane ? "Главное направление" : "Направить поход", false, w.focus === lane ? "active" : "")}</div>`;
        })
        .join("");
      this.open(
        s,
        "ВОЕННЫЙ СОВЕТ",
        "Линии меняются после побед и поражений. Союзные волны помогают в осадных комнатах.",
        `<div class="grid">${body}</div><div class="notice small" style="margin-top:18px">Башня сначала атакует союзных бойцов. Протолкните линию, уничтожьте башню, затем выбирайте награду и следующую дверь. Лесные комнаты дают больше риска и добычи.</div>`,
      );
    },
    gods(s, god = null) {
      const ids = god ? [god] : Object.keys(R.godName);
      const cards = ids
        .map((g) => {
          this.on("gift" + g, () => {
            if (!R.Cult.gift(g))
              this.toast("Нужно 10 преданности; предел близости — 3");
            this.gods(s, g);
          });
          this.on("equip" + g, () => {
            META.keepsake = g;
            saveMeta();
            this.gods(s, g);
          });
          return `<div class="card">${img("spirit_" + g)}<h3>${R.godName[g]}</h3><p class="gold">«${R.godQuote[g]}»</p><p>Близость ${META.favor[g]}/3. Памятный знак повышает шанс встретить дары этого покровителя. Каждый уровень близости усиливает памятный знак. Родной класс усиливает числовые эффекты в 1.3 раза.</p>${button("gift" + g, "Подношение · 10 преданности", META.favor[g] >= 3)}${button("equip" + g, META.keepsake === g ? "Памятный знак выбран" : "Выбрать памятный знак", META.favor[g] < 1, META.keepsake === g ? "active" : "")}</div>`;
        })
        .join("");
      this.open(
        s,
        "ПЯТЬ ПОКРОВИТЕЛЕЙ",
        "У каждого дара есть применение, а у каждой пары богов — своя связка.",
        `<div class="grid ${god ? "two" : ""}">${cards}</div>`,
      );
    },
    arsenal(s, hero = RUN.heroId || "warrior") {
      const unlocked = META.skins[hero],
        active = META.equippedSkins[hero];
      this.on("skin-base", () => {
        META.equippedSkins[hero] = false;
        saveMeta();
        this.arsenal(s, hero);
      });
      this.on("skin-alt", () => {
        if (!unlocked) {
          if (META.renown < 3) {
            this.toast(
              "Нужно 3 славы; побеждайте боссов или проводите проповедь",
            );
            return;
          }
          META.renown -= 3;
          META.skins[hero] = true;
        }
        META.equippedSkins[hero] = true;
        saveMeta();
        this.arsenal(s, hero);
      });
      const tabs = Object.keys(HEROES)
        .map((id) => {
          this.on("wardrobe" + id, () => this.arsenal(s, id));
          return button(
            "wardrobe" + id,
            esc(L(HEROES[id].name)),
            false,
            id === hero ? "active" : "",
          );
        })
        .join("");
      this.open(
        s,
        "АРСЕНАЛ И ОБЛИКИ",
        `Слава: ${META.renown}. Облики меняют наряд и цвет боевых эффектов, сохраняя правила класса.`,
        `<div class="tabs">${tabs}</div><div class="grid two"><div class="card">${img("portrait_" + hero)}<h3>Наследие</h3>${button("skin-base", !active ? "Выбран" : "Выбрать")}</div><div class="card">${img("portrait_" + hero + "_alt")}<h3>${R.skinNames[hero]}</h3><p>Отдельные кадры движения и атак. Уникальная палитра эффектов.</p>${button("skin-alt", active ? "Выбран" : unlocked ? "Выбрать" : "Открыть · 3 славы")}</div></div>`,
      );
    },
    trials(s) {
      const cards = R.trials
        .map((t) => {
          this.on("trial" + t.id, () => {
            if (META.bossesTotal < 1) return;
            META.trials = META.trials.includes(t.id)
              ? META.trials.filter((id) => id !== t.id)
              : [...META.trials, t.id];
            saveMeta();
            this.trials(s);
          });
          return `<div class="card"><h3>${t.name}</h3><p>${t.desc}</p>${button("trial" + t.id, (META.trials.includes(t.id) ? "✓ " : "") + "Жар +" + t.heat, META.bossesTotal < 1, META.trials.includes(t.id) ? "active" : "")}</div>`;
        })
        .join("");
      this.open(
        s,
        "АЛТАРЬ ИСПЫТАНИЙ",
        META.bossesTotal < 1
          ? "Первый босс откроет договоры."
          : `Жар ${R.heat()} · +${R.heat() * 10}% осколков за боевые комнаты`,
        `<div class="grid">${cards}</div>`,
      );
    },
    journal(s) {
      const known = Object.keys(META.codex);
      this.open(
        s,
        "ХРОНИКА ДОМА",
        `Открыто даров: ${known.length}/${BLESSINGS.length} · Боссов побеждено: ${META.bossesTotal || 0}`,
        `<div class="split"><section><h3>Последние события</h3><div class="scroll">${META.journal.map((e) => `<div class="row small"><span class="muted">#${e.run}</span>${esc(e.message)}</div>`).join("") || "<p>История начинается с вашего первого похода.</p>"}</div></section><section><h3>Покровители и судьба</h3><p class="lore">Река не разделяет — она помнит. Всякий вернувшийся герой приносит Дому имя, шрам или надежду.</p><p class="small muted">Сначала покорите четыре региона. Затем усиливайте договоры, открывайте новые связки и укрепляйте общину.</p></section></div>`,
      );
    },
    shop(s) {
      const capacity =
        3 + META.buildings.forge + (META.buildings.fountain >= 3 ? 1 : 0);
      s._shopOffers =
        s._shopOffers || Phaser.Utils.Array.Shuffle(SHOP.slice()).slice(0, 6);
      const body = s._shopOffers
        .map((it, i) => {
          const owned = RUN.items.includes(it.id),
            full = RUN.items.length >= capacity;
          this.on("buy" + i, () => {
            if (owned || full || RUN.gold < it.cost) return;
            RUN.gold -= it.cost;
            RUN.items.push(it.id);
            R.Boons.rebuild(s, true);
            AudioBus.play("buy");
            this.shop(s);
          });
          return `<div class="card"><span class="tag">СНАРЯЖЕНИЕ</span><h3>${esc(L(it.name))}</h3><p>${esc(L(it.desc))}</p>${button("buy" + i, owned ? "Куплено" : it.cost + " золота", owned || full || RUN.gold < it.cost)}</div>`;
        })
        .join("");
      this.on("shop-done", () => {
        this.close();
        s.completeNode();
      });
      this.open(
        s,
        "КУПЕЦ У РЕКИ",
        `${RUN.gold} золота · Предметы ${RUN.items.length}/${capacity}`,
        `<div class="grid">${body}</div>`,
        { allowClose: false, footer: button("shop-done", "Продолжить путь") },
      );
    },
  });
  R.UI.esc = esc;
  R.UI.img = img;
  R.UI.button = button;
})();
