/* Menus describe actual class rules, unlocks and run choices. */
(function () {
  "use strict";
  const R = Rework,
    U = R.UI,
    b = U.button,
    img = U.img,
    esc = U.esc;
  R.passives = {
    warrior: "Строй: третий удар возвращает 4 дополнительной энергии.",
    assassin:
      "Печать крови: четвёртый удар сильнее на 20% и оставляет кровотечение.",
    archer: "Прицел: стоя на месте, вы наносите стрелами на 15% больше урона.",
    support:
      "Живой оплот: раз в 4 секунды в бою получает 5 щита. Восстанавливает 1 HP/с.",
    mage: "Память костей: раз в 3 секунды поражает ближайшую цель в радиусе 2.",
  };
  R.paths = {
    warrior: [
      "Громовая цепь + яд",
      "Завершения комбо + криты",
      "Каменная кожа + отражение",
    ],
    assassin: [
      "Кровотечение + вампиризм",
      "Скрытность + первый удар",
      "Скорость атак + яд",
    ],
    archer: [
      "Расщепление + пробивание",
      "Прицел + дальность",
      "Рывки + бегущая гроза",
    ],
    support: [
      "Щиты + терновый венец",
      "Лечение + живой бастион",
      "Сильные навыки + крит",
    ],
    mage: [
      "Взрыв костей + расщепление",
      "Лесной спутник + яд",
      "Дальний бой + энергия",
    ],
  };
  TitleScene.prototype.create = function () {
    this._fading = false;
    Presentation.background(this, 0);
    U.mount(this, "title");
    const render = () => {
      U.root.querySelector(".main").innerHTML =
        `<section class="menu"><span class="tag gold">ОСКОЛКИ МИРА · ${R.version}</span><h1>ТРИГЛАВ</h1><p class="lore" style="font-size:18px">За Рекой растёт Тёмный Трон.<br>На этом берегу начинается ваш Дом.</p><div style="margin-top:30px">${b("continue", META.started ? "Продолжить" : "Войти в Домен")}${META.started ? b("new", "Новая история") : ""}${b("settings", "Настройки")}${b("about", "О мире и правилах")}</div><p class="small muted" style="margin-top:23px">WASD · движение<br>ЛКМ · удар, ПКМ · навык, Q · защита<br>Space · рывок, R · мощь, E · взаимодействие</p></section><div class="version">${R.version} · МОBA × ROGUELITE × КУЛЬТ</div>`;
      U.on("continue", () => {
        if (!META.started) {
          META.started = true;
          saveMeta();
        }
        fadeTo(this, "hub");
      });
      U.on("new", () => {
        U.on("reset-confirm", () => {
          U.close();
          resetMeta();
          RUN.active = false;
          META.started = true;
          saveMeta();
          fadeTo(this, "hub");
        });
        U.open(
          this,
          "НАЧАТЬ НОВУЮ ИСТОРИЮ",
          "Текущий Домен, герои и накопленные ресурсы будут сброшены.",
          `<div class="notice">Это действие начнёт новую игру в этом браузере.</div>${b("reset-confirm", "Сбросить прогресс и войти в Домен", false, "danger")}`,
        );
      });
      U.on("settings", () => U.settings(this));
      U.on("about", () =>
        U.open(
          this,
          "ДОМ, ГЕРОЙ, ПОХОД",
          "Три части одного цикла.",
          `<div class="grid"><div class="card"><h3>Домен</h3><p>Назначайте работу последователям, стройте поселение и проводите обряды. Бонусы общины поддержат героя.</p></div><div class="card"><h3>Поход</h3><p>Пять классов, дары пяти богов, изменения навыков и связки. Четыре биома подряд; после смерти добытые осколки остаются.</p></div><div class="card"><h3>Война за Реку</h3><p>Выберите направление в совете. Продвигайтесь под защитой союзных волн, разрушайте башни и ослабляйте Тёмный Трон.</p></div></div><p class="small muted" style="margin-top:20px">Музыка: авторский процедурный саундтрек. Изображения: сгенерированные оригинальные ассеты. Интерфейсные звуки и короткие английские реплики диктора: Kenney, CC0. Русская речь — голос устройства, если доступен. Подробности в SOURCES_AND_REWORK.md.</p>`,
        ),
      );
    };
    render();
    AudioBus.playTrack("title");
    this.input.keyboard.on("keydown-ENTER", () => {
      if (!U.modalState && !this._fading) U.actions.get("continue")();
    });
  };
  SelectScene.prototype.create = function () {
    this._fading = false;
    Presentation.syncUnlocks();
    Presentation.background(this, 0.72);
    U.mount(this, "select");
    if (!HEROES[this.selected])
      this.selected = META.unlocked[RUN.heroId] ? RUN.heroId : "warrior";
    const render = () => {
      const id = this.selected,
        h = HEROES[id],
        unlocked = !!META.unlocked[id],
        canBuy =
          id === "support" &&
          !unlocked &&
          META.bossesTotal >= 5 &&
          META.shards >= 150;
      const alt = META.equippedSkins[id],
        list = Object.keys(HEROES)
          .map((key) => {
            U.on("hero-" + key, () => {
              this.selected = key;
              render();
            });
            return `<button data-act="hero-${key}" class="hero-choice ${key === id ? "active" : ""}">${img("hero_" + key)}<span><b>${esc(L(HEROES[key].name))}</b><small>${META.unlocked[key] ? esc(L(HEROES[key].role)) : "Закрыт"}</small></span><em>${META.unlocked[key] ? "" : "◇"}</em></button>`;
          })
          .join("");
      U.root.querySelector(".main").innerHTML =
        `<section class="selection"><header><div><span class="tag gold">БОЖЕСТВО ВЫБИРАЕТ. СМЕРТНЫЙ ИДЁТ.</span><h2>${this.mode === "training" ? "ТРЕНИРОВОЧНАЯ АРЕНА" : "ГЕРОИ ДОМА"}</h2></div>${b("select-back", "В Домен")}</header><div class="hero-select"><div class="hero-roster">${list}<p class="small muted">Тренировка открыта для всех классов. Поход требует открытия героя.</p></div><div class="selected-hero">${img("portrait_" + id + (alt ? "_alt" : ""), "hero-art")}<span class="tag gold">${esc(L(h.role))} · ${R.godName[R.heroGod[id]]}</span><h2>${esc(L(h.name))}</h2><p class="small muted">${esc(L(h.desc))}</p><div class="notice small">${R.passives[id]}</div>${b("select-skin", "Облики · " + (alt ? R.skinNames[id] : "Наследие"))}</div><div><h3>Сила и защита</h3>${[
          [
            "ЛКМ",
            "Базовая атака",
            h.damage + " урона · " + h.comboLen + " удара в комбо",
          ],
          ["ПКМ", L(h.abilities.skill.name), L(h.abilities.skill.desc)],
          ["Q", L(h.abilities.q.name), L(h.abilities.q.desc)],
          ["R", L(h.abilities.r.name), L(h.abilities.r.desc)],
        ]
          .map(
            ([key, name, desc]) =>
              `<div class="skill-row"><span class="key">${key}</span><div><b>${esc(name)}</b><p>${esc(desc)}</p></div></div>`,
          )
          .join(
            "",
          )}<h3 style="margin-top:20px">Направления билда</h3><p class="small muted">${R.paths[id].map((p) => "◆ " + p).join("<br>")}</p><p class="small gold">${unlocked ? "Герой готов к походу." : Presentation.unlockText(id)}</p></div></div><footer><div><div class="route"><span>ЛЕС</span><i>›</i><span>БОЛОТО</span><i>›</i><span>КАМЕНЬ</span><i>›</i><span>ЛЁД</span></div><p class="small muted">${this.mode === "training" ? "Проверка всех навыков без риска и мета-наград." : `Пять комнат в каждом биоме · Договоры: жар ${R.heat()} · ${META.keepsake ? "Знак: " + R.godName[META.keepsake] : "Выберите покровителя в Пещерах"}`}</p></div>${b("start-run", canBuy ? "Открыть · 150 осколков" : this.mode === "training" ? "Начать тренировку" : unlocked ? "Начать поход" : "Герой закрыт", this.mode !== "training" && !unlocked && !canBuy, "primary")}</footer></section>`;
      U.on("select-back", () => fadeTo(this, "hub", { layer: this.fromLayer }));
      U.on("select-skin", () => U.arsenal(this, id));
      U.on("start-run", () => {
        if (this._fading) return;
        if (canBuy && this.mode !== "training") {
          META.shards -= 150;
          META.unlocked.support = true;
          saveMeta();
          render();
          return;
        }
        if (!unlocked && this.mode !== "training") return;
        if (this.mode === "training") {
          Object.assign(RUN, {
            heroId: id,
            active: false,
            shardsEarned: 0,
            regionIndex: 0,
            roomIndex: 0,
            region: "forest",
            playerState: null,
            blessings: [],
            boonRanks: {},
            items: [],
            hpBonus: 0,
            rerolls: 0,
          });
          fadeTo(this, "arena", {
            heroId: id,
            mode: "training",
            nodeType: "training",
            roomKind: "combat",
          });
        } else {
          RUN.reset(id);
          if (META.buildings.fountain >= 1) RUN.gold += 10;
          RUN.currentRoomKind = "combat";
          RUN.currentRoomNodeType = "lane";
          RUN.entrySide = null;
          fadeTo(this, "arena", {
            heroId: id,
            mode: "run",
            nodeType: "lane",
            roomKind: "combat",
          });
        }
      });
    };
    this._refresh = render;
    render();
    this.input.keyboard.on("keydown-ESC", () => {
      if (!U.modalState) fadeTo(this, "hub", { layer: this.fromLayer });
    });
  };
})();
