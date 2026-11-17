/* Illustrated hub: geometry and interactive actors share world coordinates.
   Static painted scenery + a small number of animated actors, no GPU filters. */
(function () {
  "use strict";
  const R = Rework,
    U = R.UI,
    H = HubScene.prototype;
  const tile = (x, y) => ({
    ix: ((x - 640) / 32 - (y - 360) / 16) / 2,
    iy: (-(x - 640) / 32 - (y - 360) / 16) / 2,
  });
  R.hubTile = tile;
  function station(s, x, y, key, title, action, extra = {}) {
    const t = tile(x, y),
      depth = 100 + y / 10;
    const ring = s.add
      .ellipse(x, y + 4, 64, 22, 0x81d5cc, 0.05)
      .setStrokeStyle(1, 0x81d5cc, 0.4)
      .setDepth(depth - 1);
    const img = s.add
      .image(x, y + 6, key)
      .setOrigin(0.5, 0.9)
      .setDepth(depth)
      .setScale(extra.scale || 0.85);
    const lvlT = s.add
      .text(x, y - img.displayHeight * 0.85 - 12, title, {
        fontFamily: "Georgia,serif",
        fontSize: 13,
        color: "#ead7a8",
        stroke: "#091317",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(depth + 1);
    const o = {
      ...t,
      img,
      ring,
      lvlT,
      title,
      action,
      kind: "station",
      radius: extra.radius ?? 0.65,
      ...extra,
    };
    s.objects.push(o);
    s.layerGroup.addMultiple([ring, img, lvlT]);
    return o;
  }
  H.create = function () {
    this._fading = false;
    this.busy = null;
    this.pausePanel = null;
    this.nearObj = null;
    this.currentLayer = this.startLayer || "domain";
    this.layerGroup = this.add.group();
    this.godPos = {};
    this._hubSave = 0;
    this._worldTime = 0;
    Presentation.syncUnlocks();
    this.setupInput();
    this.buildLayer(this.currentLayer);
    U.hud(this, "hub");
    this.events.once("shutdown", () => {
      saveMeta();
    });
    if (!META.journal.length) {
      R.log("Пять огней зажглись у Реки. Дом ждёт своего божества");
      U.subtitle(
        "Добро пожаловать домой. E — поговорить. Военный совет и культ доступны внизу.",
      );
    } else if (META.lastRun && META.seenHomeRun !== META.runsCount) {
      META.seenHomeRun = META.runsCount;
      saveMeta();
      R.Sound.say(
        META.lastRun.won
          ? "В Доме стало больше огней. Спасённые ждут у очага."
          : META.enemyThrone >= 3
            ? "Почему небо красное? Мама не выпускает меня гулять."
            : "Река вернула героя. Мы снова разожжём огонь.",
      );
    }
  };
  H.setupInput = function () {
    this.keys = this.input.keyboard.addKeys("W,A,S,D,E,Q,Z,ESC");
    this.input.mouse.disableContextMenu();
    this.input.keyboard.on("keydown-E", (e) => {
      if (!e.repeat) this.tryInteract();
    });
    this.input.keyboard.on("keydown-Q", () => this.tryLadder("up"));
    this.input.keyboard.on("keydown-Z", () => this.tryLadder("down"));
    this.input.keyboard.on("keydown-ESC", () => {
      if (!U.modalState) this.togglePause();
    });
  };
  H.buildLayer = function (name) {
    if (this.god)
      this.godPos[this.currentLayer] = { ix: this.god.ix, iy: this.god.iy };
    this.currentLayer = name;
    this.cameras.main.stopFollow();
    this.cameras.main.setScroll(0, 0).setZoom(1).setBackgroundColor("#091216");
    this.layerGroup.clear(true, true);
    this.objects = [];
    this.heroNpcs = [];
    this.npcs = [];
    this.ladders = [];
    this.spies = [];
    this._cultActors = [];
    this._spyCountdown = 12;
    this.nearObj = null;
    this.layerGroup.add(
      this.add
        .image(640, 360, "hub_" + name)
        .setDisplaySize(1280, 720)
        .setDepth(-1000),
    );
    const route = (key) => () => U[key](this);
    const upgrade =
      (key, group = "buildings") =>
      () =>
        this.openUpgradePanel({
          metaKey: key,
          kind: group === "camps" ? "camp" : "building",
        });
    if (name === "domain") {
      // The foreground is our half of the battlefield; the red kingdom stays across the river.
      station(
        this,
        640,
        505,
        "bld_portal",
        "ПОРТАЛ ПОХОДА",
        () => fadeTo(this, "select", { mode: "run", layer: name }),
        { radius: 0.55, scale: 1.05 },
      );
      station(this, 395, 530, "bld_forge", "Кузня", upgrade("forge"));
      station(this, 855, 535, "bld_shrine", "Святилище", upgrade("shrine"));
      station(
        this,
        235,
        505,
        "camp_hunters",
        "Охотники",
        upgrade("hunters", "camps"),
        { scale: 0.7 },
      );
      station(
        this,
        1035,
        495,
        "camp_alchemists",
        "Алхимики",
        upgrade("alchemists", "camps"),
        { scale: 0.7 },
      );
      station(
        this,
        500,
        590,
        "bld_ossuary",
        "Обитель героев",
        upgrade("ossuary"),
        { scale: 0.8 },
      );
      station(this, 790, 590, "bld_fountain", "Фонтан", upgrade("fountain"), {
        scale: 0.75,
      });
      station(this, 307, 605, "bld_shop", "Община", route("cult"), {
        scale: 0.7,
      });
      station(
        this,
        980,
        600,
        "camp_priests",
        "Жрецы",
        upgrade("priests", "camps"),
        { scale: 0.7 },
      );
      station(this, 640, 615, "bld_throne", "Военный совет", route("council"), {
        scale: 0.7,
        radius: 0.5,
      });
      this.addLadder(165, 575, "up", "hall", "Чертог · Q");
      this.addLadder(1115, 575, "down", "caves", "Пещеры · Z");
      for (const f of META.cult.followers.slice(0, 12)) {
        const home = {
          food: [280, 590],
          wood: [355, 477],
          stone: [950, 480],
          devotion: [940, 580],
        }[f.job];
        const x = home[0] + ((f.id % 3) - 1) * 24,
          y = home[1] + (f.id % 2) * 22,
          t = tile(x, y);
        const img = this.add
          .image(
            x,
            y,
            "npc_" +
              (f.id % 3 === 0
                ? "guard"
                : f.id % 3 === 1
                  ? "merchant"
                  : "child"),
          )
          .setOrigin(0.5, 0.82)
          .setScale(0.48)
          .setDepth(100 + y / 10);
        this.layerGroup.add(img);
        this._cultActors.push({
          ...t,
          img,
          homeX: x,
          homeY: y,
          f,
          phase: f.id * 1.9,
          title: f.name,
        });
      }
    } else if (name === "hall") {
      station(this, 440, 382, "bld_throne", "Военный совет", route("council"), {
        scale: 1.2,
      });
      station(this, 885, 392, "bld_ossuary", "Хроника дома", route("journal"), {
        scale: 1.05,
      });
      station(
        this,
        950,
        525,
        "bld_forge",
        "Арсенал и облики",
        route("arsenal"),
        { scale: 1.05 },
      );
      station(this, 395, 535, "bld_shrine", "Обряды общины", route("cult"), {
        scale: 1,
      });
      station(
        this,
        650,
        410,
        "bld_altar",
        "Алтарь испытаний",
        route("trials"),
        { scale: 0.85 },
      );
      this.addLadder(660, 610, "down", "domain", "Домен · Z");
    } else {
      const gods = [
        ["perun", 385, 320],
        ["veles", 510, 265],
        ["morana", 950, 330],
        ["stribog", 800, 275],
        ["lada", 1040, 425],
      ];
      for (const [g, x, y] of gods) {
        const o = station(
          this,
          x,
          y,
          "spirit_" + g,
          R.godName[g],
          () => {
            R.Sound.say(
              {
                perun: "Гром — это приговор.",
                veles: "Каждый зверь помнит моё имя.",
                morana: "Кровь — тоже молитва.",
                stribog: "Ветер помнит все твои падения.",
                lada: "Щит — это тоже любовь.",
              }[g],
            );
            U.gods(this, g);
          },
          { scale: 1.05, radius: 0.5 },
        );
        o.god = g;
      }
      station(
        this,
        470,
        470,
        "bld_training",
        "Тренировочная арена",
        () => fadeTo(this, "select", { mode: "training", layer: "caves" }),
        { scale: 0.9 },
      );
      station(this, 850, 485, "bld_altar", "Испытания", route("trials"), {
        scale: 0.8,
      });
      this.addLadder(650, 555, "up", "domain", "Домен · Q");
    }
    this.syncCultWorld();
    const pos =
      this.godPos[name] ||
      tile(640, name === "domain" ? 560 : name === "caves" ? 435 : 495);
    this.god = { ...pos };
    const p = iso(pos.ix, pos.iy);
    this.god.o = this.add
      .image(p.x, p.y, "god")
      .setOrigin(0.5, 0.78)
      .setScale(0.9)
      .setDepth(100 + p.y / 10);
    this.layerGroup.add(this.god.o);
    AudioBus.playTrack(
      name === "hall" ? "ritual" : name === "caves" ? "caves" : "hub",
    );
    U.update(this);
  };
  H.syncCultWorld = function () {
    if (this.currentLayer !== "domain") return;
    const specs = [
      ["farm", 320, 455, "camp_hunters", "Хозяйство"],
      ["dorm", 905, 455, "bld_ossuary", "Общая обитель"],
      ["chapel", 880, 585, "bld_shrine", "Часовня"],
      ["kitchen", 395, 615, "bld_shop", "Трапезная"],
    ];
    for (const [key, x, y, asset, name] of specs) {
      const level = META.cult.structures[key];
      if (!level) continue;
      let o = this.objects.find((o) => o.cultKey === key);
      if (!o)
        o = station(this, x, y, asset, name, () => U.cult(this), {
          scale: 0.6,
          radius: 0.45,
          cultKey: key,
        });
      const title = name + " · " + level;
      if (o.title !== title) {
        o.title = title;
        o.lvlT.setText(title);
        o.img.setTint(level === 3 ? 0xe1cf9b : 0xffffff);
      }
    }
  };
  H.addLadder = function (x, y, kind, target, title) {
    const o = station(
      this,
      x,
      y,
      kind === "up" ? "ladder" : "ladder_down",
      title,
      () => this.goLayer(target),
      { radius: 0, scale: 0.75 },
    );
    o.ladderKind = kind;
    o.targetLayer = target;
    this.ladders.push(o);
  };
  H.goLayer = function (target) {
    if (this.busy || this._fading) return;
    this.godPos[this.currentLayer] = { ix: this.god.ix, iy: this.god.iy };
    this.buildLayer(target);
    AudioBus.play("portal");
  };
  H.tryLadder = function (kind) {
    if (this.busy) return;
    const l = this.ladders.find(
      (l) =>
        l.ladderKind === kind &&
        Math.hypot(l.ix - this.god.ix, l.iy - this.god.iy) < 2.2,
    );
    if (l) this.goLayer(l.targetLayer);
    else U.toast("Подойдите к лестнице · E также работает");
  };
  H.tryInteract = function () {
    if (this.busy || !this.nearObj) return;
    const o = this.nearObj.target;
    if (o.f) U.cult(this);
    else o.action?.();
  };
  H.togglePause = function () {
    U.pause(this);
  };
  H.toast = function (msg) {
    U.toast(msg);
  };
  H.showProphecy = function () {
    U.subtitle(L(PROPHECIES[((META.runsCount / 3) | 0) % PROPHECIES.length]));
  };
  H.openHeroesPanel = function () {
    U.arsenal(this);
  };
  H.openSpiritDialog = function (sp) {
    U.gods(this, sp.id);
  };
  H.openBookcase = function () {
    U.journal(this);
  };
  H.openUpgradePanel = function (o) {
    const camp = o.kind === "camp",
      key = o.metaKey,
      store = camp ? META.camps : META.buildings,
      level = store[key],
      max = camp ? 5 : 3,
      cost = (camp ? 35 : 40) + (camp ? 20 : 25) * level;
    const names = {
      forge: "Кузня",
      shrine: "Святилище",
      ossuary: "Обитель героев",
      fountain: "Фонтан",
      hunters: "Охотники",
      alchemists: "Алхимики",
      priests: "Жрецы",
    };
    const desc = {
      forge: [
        "Критический шанс завершения комбо +15% и слот предмета",
        "Криты наносят двойной урон и ещё слот",
        "Криты поджигают и ещё слот",
      ],
      shrine: [
        "Одна вторая жизнь за поход",
        "После возрождения дольше неуязвимость",
        "Две вторые жизни за поход",
      ],
      ossuary: [
        "Четыре варианта даров; героические дары доступны между боссами",
        "Ещё один переброс даров за поход",
        "Ещё один переброс даров за поход",
      ],
      fountain: [
        "Начальное золото +10",
        "За каждую комнату +5 осколков",
        "Дополнительный слот предмета",
      ],
      hunters: [
        "Атака +5%",
        "Навыки +10%",
        "Шанс крита +3%",
        "Атака ещё +5%",
        "Шанс крита ещё +10%",
      ],
      alchemists: [
        "Максимум HP +10",
        "Лечение +15%",
        "Убийство лечит на 2",
        "Максимум HP ещё +20",
        "Убийство запускает регенерацию",
      ],
      priests: [
        "Осколки +10%",
        "После комнаты дополнительная энергия",
        "Случайный стартовый дар",
        "Осколки ещё +10%",
        "Дополнительный дар после первой комнаты",
      ],
    };
    U.on("upgrade", () => {
      if (level >= max || META.shards < cost) return;
      META.shards -= cost;
      store[key]++;
      saveMeta();
      AudioBus.play("buy");
      this.openUpgradePanel(o);
    });
    U.open(
      this,
      names[key] + " · " + level + "/" + max,
      `Осколки: ${META.shards}. Улучшения действуют в следующем походе.`,
      `<div class="card"><h3>${level >= max ? "Здание полностью развито" : "Следующее улучшение"}</h3><p>${level >= max ? "Ваш Домен стал сильнее." : desc[key][level]}</p>${U.button("upgrade", level >= max ? "Максимум" : "Улучшить · " + cost + " осколков", level >= max || META.shards < cost)}</div>`,
    );
  };
  H.update = function (time, dtMs) {
    const dt = Math.min(0.05, dtMs / 1000);
    this._worldTime += dt;
    if (!this.busy) {
      let x = (this.keys.D.isDown ? 1 : 0) - (this.keys.A.isDown ? 1 : 0),
        y = (this.keys.S.isDown ? 1 : 0) - (this.keys.W.isDown ? 1 : 0),
        l = Math.hypot(x, y) || 1;
      const pos = iso(this.god.ix, this.god.iy),
        nx = pos.x + (x / l) * 190 * dt,
        ny = pos.y + (y / l) * 130 * dt;
      const area =
        this.currentLayer === "domain"
          ? [125, 1160, 437, 645]
          : this.currentLayer === "hall"
            ? [270, 1060, 330, 615]
            : [290, 1090, 265, 555];
      let allowed =
        nx > area[0] && nx < area[1] && ny > area[2] && ny < area[3];
      const t = tile(nx, ny);
      if (
        this.objects.some(
          (o) =>
            o.radius > 0 && Math.hypot(t.ix - o.ix, t.iy - o.iy) < o.radius,
        )
      )
        allowed = false;
      if (
        this.currentLayer === "caves" &&
        (nx - 690) ** 2 / 410 ** 2 + (ny - 407) ** 2 / 172 ** 2 > 1
      )
        allowed = false;
      if (allowed) {
        this.god.ix = t.ix;
        this.god.iy = t.iy;
      }
      const p = iso(this.god.ix, this.god.iy);
      this.god.o
        .setPosition(p.x, p.y + Math.sin(time * 0.002) * 2)
        .setDepth(100 + p.y / 10);
      if (x) this.god.o.setFlipX(x < 0);
      this.nearObj = null;
      let best = 2.1;
      for (const o of [...this.objects, ...this._cultActors]) {
        const d = Math.hypot(o.ix - this.god.ix, o.iy - this.god.iy);
        if (d < best) {
          best = d;
          this.nearObj = { kind: o.f ? "follower" : "obj", target: o, d };
        }
      }
      this.objects.forEach((o) =>
        o.ring.setStrokeStyle(
          this.nearObj?.target === o ? 2 : 1,
          0xcab277,
          this.nearObj?.target === o ? 0.95 : 0.25,
        ),
      );
      if (this.currentLayer === "domain") {
        this._spyCountdown -= dt;
        if (this._spyCountdown <= 0) {
          this._spyCountdown = 14 + Math.random() * 8;
          this.spawnSpy();
        }
        this.updateSpies(dt);
      }
    }
    if (this.currentLayer === "domain") {
      this.syncCultWorld();
      if (!this.busy || U.modalState?.kind === "cult") R.Cult.tick(dt);
    }
    for (const a of this._cultActors) {
      const home = {
          food: [280, 590],
          wood: [355, 477],
          stone: [950, 480],
          devotion: [940, 580],
        }[a.f.job],
        tx = home[0] + ((a.f.id % 3) - 1) * 24,
        ty = home[1] + (a.f.id % 2) * 22;
      a.homeX += (tx - a.homeX) * Math.min(1, dt * 1.5);
      a.homeY += (ty - a.homeY) * Math.min(1, dt * 1.5);
      const x = a.homeX + Math.sin(this._worldTime * 0.4 + a.phase) * 15,
        y = a.homeY + Math.sin(this._worldTime * 0.55 + a.phase) * 7;
      Object.assign(a, tile(x, y));
      a.img
        .setPosition(x, y + Math.sin(time * 0.005 + a.phase))
        .setDepth(100 + y / 10);
    }
    for (const o of this.objects)
      if (o.god && !SETTINGS.lowPower)
        o.img.y = iso(o.ix, o.iy).y + 6 + Math.sin(time * 0.0018 + o.ix) * 5;
    this._hubSave += dt;
    if (this._hubSave > 5) {
      this._hubSave = 0;
      saveMeta();
    }
    U.update(this);
  };
  H.spawnSpy = function () {
    if (this.currentLayer !== "domain" || this.spies.length >= 2) return;
    const x = Math.random() < 0.5 ? 160 : 1100,
      y = 460,
      t = tile(x, y),
      img = this.add
        .image(x, y, "spy_shadow")
        .setScale(0.65)
        .setAlpha(0.8)
        .setOrigin(0.5, 0.8)
        .setDepth(150);
    this.layerGroup.add(img);
    this.spies.push({ ...t, img, life: 25, state: "observe" });
    U.toast("Разведчик Тёмного Трона проник в Домен");
  };
  H.updateSpies = function (dt) {
    for (const sp of this.spies.slice()) {
      sp.life -= dt;
      const d = Math.hypot(sp.ix - this.god.ix, sp.iy - this.god.iy),
        v =
          d < 4
            ? { ix: sp.ix - this.god.ix, iy: sp.iy - this.god.iy }
            : { ix: -7 - sp.ix, iy: -3 - sp.iy },
        n = Math.hypot(v.ix, v.iy) || 1;
      sp.ix += (v.ix / n) * dt * (d < 4 ? 2.2 : 0.7);
      sp.iy += (v.iy / n) * dt * (d < 4 ? 2.2 : 0.7);
      const p = iso(sp.ix, sp.iy);
      sp.img.setPosition(p.x, p.y).setDepth(100 + p.y / 10);
      if (
        d < 0.9 ||
        sp.life <= 0 ||
        p.x < 115 ||
        p.x > 1170 ||
        p.y < 430 ||
        p.y > 650
      ) {
        if (d < 0.9) {
          META.war.caught++;
          META.cult.devotion += 2;
          U.toast("Разведчик пойман · +2 преданности");
          saveMeta();
        }
        sp.img.destroy();
        this.spies.splice(this.spies.indexOf(sp), 1);
      }
    }
  };
})();
