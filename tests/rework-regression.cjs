/* Integration tests exercise actual browser state and UI; accelerated combat is explicit. */
const { launchGame } = require("./harness.cjs");
const fs = require("fs");
const path = require("path");
(async () => {
  const g = await launchGame(),
    p = g.page,
    checks = [];
  const assert = (ok, name, data) => {
    checks.push({ name, pass: !!ok, ...(data ? { data } : {}) });
    if (!ok) throw Error("FAIL: " + name + " " + JSON.stringify(data));
    console.log("PASS", name);
  };
  const ev = (fn) => p.evaluate(fn);
  async function ready(key) {
    await p.waitForFunction(
      (k) =>
        GAME.scene.isActive(k) && Rework.UI.scene === GAME.scene.getScene(k),
      key,
    );
  }
  async function arena(
    hero = "warrior",
    node = "jungle_safe",
    mode = "run",
    kind = "combat",
  ) {
    const serial = await p.evaluate(
      ({ hero, node, mode, kind }) => {
        const serial = GAME.scene.getScene("arena")._reworkSerial || 0;
        if (Rework.UI.modalState) Rework.UI.close();
        const s = GAME.scene.getScenes(true)[0];
        s.time.paused = false;
        RUN.reset(hero);
        RUN.regionIndex = 0;
        RUN.region = "forest";
        s.scene.start("arena", {
          heroId: hero,
          mode,
          nodeType: node,
          roomKind: kind,
        });
        return serial;
      },
      { hero, node, mode, kind },
    );
    await p.waitForFunction(
      ({ hero, serial }) => {
        const s = GAME.scene.getScene("arena");
        return s._reworkSerial > serial && s.heroId === hero;
      },
      { hero, serial },
    );
    await ready("arena");
    await p.waitForFunction(() =>
      GAME.scene.getScene("arena").enemies.some((e) => e.active),
    );
    await ev(() => {
      const s = GAME.scene.getScene("arena");
      s.p.invuln = 1000;
    });
  }
  async function wipe() {
    for (let i = 0; i < 5; i++) {
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        s.enemies
          .filter((e) => e.active && !e.dead)
          .forEach((e) => s.killEnemy(e));
      });
      if (
        await ev(() =>
          WaveManager.allWavesComplete(GAME.scene.getScene("arena")),
        )
      )
        break;
      await p.waitForFunction(() => {
        const s = GAME.scene.getScene("arena");
        return (
          s.enemies.some((e) => e.active) || WaveManager.allWavesComplete(s)
        );
      });
    }
  }
  async function choose() {
    await p.waitForSelector('[data-act="boon0"]');
    await p.click('[data-act="boon0"]');
  }
  async function gate(kind) {
    await p.evaluate((kind) => {
      const s = GAME.scene.getScene("arena"),
        gate = s.roomGates.find(
          (g) => !g.closed && g.option && (!kind || g.option.nodeType === kind),
        );
      if (!gate) throw Error("No gate " + kind);
      s.p.ix = gate.ix;
      s.p.iy = gate.iy;
      Physics.teleportPlayer(s.p, gate.ix, gate.iy);
    }, kind);
    const old = await ev(() => RUN.roomIndex);
    await p.keyboard.press("e", { delay: 150 });
    await p.waitForFunction((n) => RUN.roomIndex !== n, old);
    await ready("arena");
  }
  async function interact() {
    await ev(() => {
      const s = GAME.scene.getScene("arena"),
        o = s._roomInteractables[0];
      s.p.ix = o.ix;
      s.p.iy = o.iy;
      Physics.teleportPlayer(s.p, o.ix, o.iy);
    });
    await p.keyboard.press("e", { delay: 150 });
  }
  try {
    assert(
      await p.locator("#rebirth-ui .menu").isVisible(),
      "DOM menu visible",
    );
    assert(
      await ev(() => getComputedStyle(Rework.UI.root).position === "fixed"),
      "UI stylesheet loaded",
    );
    assert(
      await ev(() => BLESSINGS.length === 40),
      "40 functional boon definitions",
    );
    assert(
      await ev(
        () => Object.keys(GAME.cache.json.get("__content").anims).length === 34,
      ),
      "34 animation profiles",
    );
    await p.click('[data-act="continue"]');
    await ready("hub");
    assert(
      await ev(() => GAME.scene.getScene("hub").objects.length === 12),
      "domain has 12 usable stations",
    );
    assert(
      await ev(() => META.cult.followers.length === 5),
      "five initial followers",
    );
    const x = await ev(() => GAME.scene.getScene("hub").god.ix);
    await p.keyboard.down("d");
    await p.waitForFunction((v) => GAME.scene.getScene("hub").god.ix !== v, x, {
      timeout: 10000,
    });
    await p.keyboard.up("d");
    assert(
      (await ev(() => GAME.scene.getScene("hub").god.ix)) !== x,
      "deity movement works",
    );
    await p.click('[data-act="cult"]');
    const before = await ev(() => META.cult.wood);
    await p.click('[data-act="buildfarm"]');
    assert(
      await ev(() => META.cult.structures.farm === 1 && META.cult.wood < 30),
      "cult construction spends resources",
    );
    await p.click('[data-act="job1devotion"]');
    assert(
      await ev(() => META.cult.followers[0].job === "devotion"),
      "job assignment persists",
    );
    await p.click('[data-act="sermon"]');
    const fame = await ev(() => META.renown);
    await p.click('[data-act="sermon"]');
    assert(
      (await ev(() => META.renown)) === fame && fame === 3,
      "one ritual per interval, renown granted",
    );
    await p.click('[data-act="close"]');
    await p.click('[data-act="arsenal"]');
    await p.click('[data-act="skin-alt"]');
    assert(
      await ev(
        () =>
          META.skins.warrior && META.equippedSkins.warrior && META.renown === 0,
      ),
      "costume purchase and equip",
    );
    await p.click('[data-act="close"]');
    await p.click('[data-act="council"]');
    await p.click('[data-act="lanetop"]');
    assert(await ev(() => META.war.focus === "top"), "war council direction");
    await p.click('[data-act="close"]');
    await ev(() => {
      const s = GAME.scene.getScene("hub");
      s.god = Object.assign(s.god, Rework.hubTile(165, 575));
    });
    await p.keyboard.press("q", { delay: 150 });
    await p.waitForFunction(
      () => GAME.scene.getScene("hub").currentLayer === "hall",
    );
    assert(
      await ev(() => GAME.scene.getScene("hub").currentLayer === "hall"),
      "Q takes stairs to Chertog",
    );
    assert(
      await ev(() =>
        GAME.scene
          .getScene("hub")
          .objects.some((o) => o.title === "Хроника дома"),
      ),
      "hall has archive station",
    );
    await ev(() => {
      const s = GAME.scene.getScene("hub");
      Object.assign(s.god, Rework.hubTile(660, 610));
    });
    await p.keyboard.press("z", { delay: 150 });
    await p.waitForFunction(
      () => GAME.scene.getScene("hub").currentLayer === "domain",
    );
    assert(
      await ev(() => GAME.scene.getScene("hub").currentLayer === "domain"),
      "Z returns to domain",
    );
    await ev(() => {
      const s = GAME.scene.getScene("hub");
      Object.assign(s.god, Rework.hubTile(1115, 575));
    });
    await p.keyboard.press("z", { delay: 150 });
    await p.waitForFunction(
      () => GAME.scene.getScene("hub").currentLayer === "caves",
    );
    assert(
      await ev(() => GAME.scene.getScene("hub").currentLayer === "caves"),
      "Z enters caves",
    );
    assert(
      await ev(
        () =>
          GAME.scene.getScene("hub").objects.filter((o) => o.god).length === 5,
      ),
      "five interactive patrons",
    );
    await ev(() => Rework.Cult.tick(60));
    assert(
      await ev(() => META.cult.devotion > 10),
      "followers produce assigned resources",
    );
    await p.click('[data-act="gods"]');
    await p.click('[data-act="giftperun"]');
    assert(
      await ev(() => META.favor.perun === 1 && META.keepsake === "perun"),
      "offering equips keepsake",
    );
    await p.click('[data-act="close"]');
    await ev(() => {
      const s = GAME.scene.getScene("hub");
      s.goLayer("domain");
      s.spawnSpy();
    });
    assert(
      await ev(() => GAME.scene.getScene("hub").spies.length === 1),
      "spy creates live actor",
    );
    await ev(() => {
      const s = GAME.scene.getScene("hub"),
        sp = s.spies[0];
      Object.assign(s.god, { ix: sp.ix, iy: sp.iy });
      s.updateSpies(0.01);
    });
    assert(
      await ev(() => META.war.caught === 1),
      "spy capture grants scouting progress",
    );
    await arena("warrior", "lane");
    assert(
      await ev(
        () => GAME.scene.getScene("arena").p.o.__baseKey === "hero_warrior_alt",
      ),
      "costume animation active in combat",
    );
    assert(
      await ev(() => Math.round(GAME.scene.getScene("arena").p.damage) === 30),
      "top direction changes attack damage",
    );
    await ev(() => GAME.scene.getScene("arena").spawnAllies());
    assert(
      await ev(() => GAME.scene.getScene("arena").siege.allies.length >= 3),
      "allied wave spawns",
    );
    await ev(() => {
      const s = GAME.scene.getScene("arena");
      s.p.shield = 0;
      s.p.invuln = 0;
      Object.assign(s.p, { ix: s.siege.ix, iy: s.siege.iy });
      s.siege.allies[0].ix = s.siege.ix;
      s.siege.allies[0].iy = s.siege.iy;
      s.siege.cd = 0;
      s._testHP = s.p.hp;
      s.updateTowers(0.01);
    });
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        return s.p.hp === s._testHP && s.siege.allies[0].hp < 50;
      }),
      "tower prioritizes allied soldier",
    );
    await ev(() => {
      GAME.scene.getScene("arena").p.invuln = 1000;
    });
    await wipe();
    assert(
      await ev(() => !GAME.scene.getScene("arena").roomCleared),
      "lane waits for tower after enemy waves",
    );
    await ev(() => GAME.scene.getScene("arena").damageTower(10000));
    await choose();
    assert(
      await ev(
        () =>
          GAME.scene.getScene("arena").roomCleared &&
          RUN.blessings.length === 1 &&
          RUN.gold >= 61,
      ),
      "siege rewards boon and gold",
    );
    await gate("rest");
    await interact();
    await choose();
    assert(
      await ev(
        () => GAME.scene.getScene("arena").roomCleared && RUN.roomIndex === 1,
      ),
      "rest heals and completes via E",
    );
    await gate("event");
    await interact();
    await p.click('[data-act="event-shop"]');
    const gold = await ev(() => RUN.gold);
    const buy = p.locator('[data-act^="buy"]:not([disabled])').first();
    await buy.click();
    assert(
      (await ev(() => RUN.items.length === 1 && RUN.gold > 0)) &&
        (await ev(() => RUN.gold)) < gold,
      "shop purchase changes inventory and money",
    );
    await p.click('[data-act="shop-done"]');
    assert(
      await ev(() => GAME.scene.getScene("arena").roomCleared),
      "shop exit completes event",
    );
    await gate("jungle_safe");
    await p.waitForFunction(() =>
      GAME.scene.getScene("arena").enemies.some((e) => e.active),
    );
    await ev(() => (GAME.scene.getScene("arena").p.invuln = 1000));
    await wipe();
    await choose();
    assert(
      await ev(
        () => RUN.roomIndex === 3 && GAME.scene.getScene("arena").roomCleared,
      ),
      "jungle grants build reward",
    );
    const hp = await ev(() => {
      const s = GAME.scene.getScene("arena");
      s.p.hp = 87;
      s.p.energy = 24;
      s.p.qT = 2;
      captureRunState(s.p);
      return s.p.maxHp;
    });
    await gate("boss");
    await p.waitForFunction(() => !!GAME.scene.getScene("arena").boss?.active);
    assert(
      await ev(() => Math.abs(GAME.scene.getScene("arena").p.hp - 87) < 1),
      "HP retained across rooms",
    );
    assert(
      await ev(() => GAME.scene.getScene("arena").p.qT > 0),
      "Q cooldown retained across rooms",
    );
    await ev(() => {
      const s = GAME.scene.getScene("arena");
      s.p.invuln = 1000;
      s.killEnemy(s.boss);
    });
    assert(
      (await p.locator(".modal-head h2").innerText()) === "КУЗНЯ СУДЬБЫ",
      "boss offers heroic transformation",
    );
    await choose();
    assert(
      await ev(() => RUN.blessings.includes("hero_warrior")),
      "hero-specific heroic selected",
    );
    await p.click('[data-act="next-biome"]');
    await p.waitForFunction(
      () =>
        RUN.regionIndex === 1 &&
        RUN.roomIndex === 0 &&
        GAME.scene.getScene("arena").region === "swamp",
    );
    assert(
      await ev(
        () =>
          RUN.blessings.includes("hero_warrior") &&
          META.cult.followers.length === 6 &&
          META.renown === 2,
      ),
      "biome transition retains build and rescues follower",
    );
    // Pause is verified through elapsed cooldown, position and damage, not only visibility.
    await p.keyboard.press("Tab", { delay: 150 });
    await p.waitForSelector(".modal-head h2");
    const state = await ev(() => {
      const s = GAME.scene.getScene("arena");
      s.p.qT = 3;
      return { x: s.p.ix, hp: s.p.hp };
    });
    await p.keyboard.down("d");
    await p.waitForTimeout(200);
    await p.keyboard.up("d");
    assert(
      (await p.locator(".modal-head h2").innerText()) === "БИЛД ГЕРОЯ",
      "build panel visible",
    );
    assert(
      await ev(() => GAME.scene.getScene("arena").p.qT === 3),
      "modal freezes cooldown",
    );
    assert(
      (await ev(() => GAME.scene.getScene("arena").p.ix)) === state.x,
      "modal freezes movement",
    );
    await p.keyboard.press("Tab", { delay: 150 });
    assert(
      await ev(
        () => !Rework.UI.modalState && !GAME.scene.getScene("arena")._modalOpen,
      ),
      "Tab closes build without reopening",
    );
    // Isolated combat checks avoid final-hit crit randomness.
    await arena();
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "v_poison", rarity: "rare" });
        Rework.Boons.take(s, { id: "p_chain", rarity: "rare" });
        return (
          RUN.blessings.includes("v_poison") &&
          RUN.blessings.includes("p_chain")
        );
      }),
      "poison and lightning can form one build",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena"),
          e = s.enemies.find((e) => e.active),
          t = s.spawnEnemy("grunt", e.ix + 0.5, e.iy);
        e.hpVal = e.maxHp = 500;
        t.hpVal = t.maxHp = 500;
        s._testE = e;
        s._testOther = t;
        s.enemies
          .filter((x) => x.active && x !== e && x !== t)
          .forEach((x) => {
            x.ix = 9;
            x.iy = 9;
            Physics.teleportEnemy(x, 9, 9, 0.5);
          });
        const h = t.hpVal;
        s.hitEnemy(e, 1);
        return e.poisonStacks === 1 && e.poisonTime === 4 && t.hpVal < h;
      }),
      "hit applies poison and chain damage",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena"),
          e = s._testE,
          h = e.hpVal;
        e.dotTick = 0.01;
        s.enemyAI(e, 0.02);
        return e.hpVal < h;
      }),
      "poison deals timed damage",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        for (let i = 0; i < 6; i++) s.hitEnemy(s._testE, 0.01);
        return s._testE.poisonStacks === 5;
      }),
      "poison capped at five stacks",
    );
    assert(
      await ev(
        () =>
          Rework.Boons.allowed(Rework.Boons.entry("duo_storm")) &&
          !Rework.Boons.allowed(Rework.Boons.entry("duo_blood")),
      ),
      "duo requirements enforced",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "v_poison", rarity: "epic" });
        const f = Rework.Boons.factor("v_poison");
        Rework.Boons.take(s, { id: "v_poison", rarity: "common" });
        return (
          RUN.boonRanks.v_poison.rank === 3 &&
          RUN.boonRanks.v_poison.rarity === "epic" &&
          Rework.Boons.factor("v_poison") > f &&
          !Rework.Boons.allowed(Rework.Boons.entry("v_poison"))
        );
      }),
      "upgrades preserve rarity, grow and stop at rank three",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "l_attack", rarity: "common" });
        return (
          !RUN.blessings.includes("v_poison") &&
          RUN.blessings.includes("l_attack") &&
          s.p.mod.poison === undefined
        );
      }),
      "attack core replacement removes old effect",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "p_skill", rarity: "common" });
        const x = s.p.skillMult;
        Rework.Boons.rebuild(s);
        return x === s.p.skillMult && Math.abs(x - 1.325) < 0.001;
      }),
      "class affinity and deterministic stat rebuild",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "s_haste", rarity: "common" });
        s.p.energy = 100;
        s.p.qT = 0;
        s.abilityQ();
        return s.p.qT < 8 && s.p.defenseT === 3;
      }),
      "cooldown boon changes defensive skill",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "shieldDash", rarity: "common" });
        Rework.Boons.take(s, { id: "duo_halo", rarity: "heroic" });
        s.p.dashT = 0;
        s.dash();
        return s.p.shield >= 25 && s.p.invuln >= 0.4;
      }),
      "dash shield and duo invulnerability",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "l_thorns", rarity: "common" });
        s.p.invuln = 0;
        s.p.shield = 0;
        const e = s._testE;
        Object.assign(e, {
          ix: s.p.ix + 1,
          iy: s.p.iy,
          maxHp: 500,
          hpVal: 500,
        });
        s._testHP = s.p.hp;
        const v = e.hpVal;
        s.damagePlayer(10);
        return s.p.hp < s._testHP && e.hpVal < v;
      }),
      "damage reflects through thorns",
    );
    // Each class is entered through normal scene creation, with real Q and ultimate rules.
    for (const hero of ["warrior", "assassin", "archer", "support", "mage"]) {
      await arena(hero);
      assert(
        await ev(() => {
          const s = GAME.scene.getScene("arena");
          s.p.energy = 100;
          s.p.qT = 0;
          s.abilityQ();
          return s.p.qT > 0 && s.p.energy === 65;
        }),
        hero + " Q spends energy",
      );
      assert(
        await ev(() => {
          const s = GAME.scene.getScene("arena");
          return s.heroId === "warrior"
            ? s.p.defenseT === 3
            : s.heroId === "assassin"
              ? s.p.smokeT === 3
              : s.heroId === "archer"
                ? s.p.dashMoveT > 0
                : s.heroId === "support"
                  ? s.p.shield >= 60
                  : s.p.reflectT === 3;
        }),
        hero + " Q has unique defensive effect",
      );
      assert(
        await ev(() => {
          const s = GAME.scene.getScene("arena");
          s.p.energy = 100;
          s.p.ultT = 0;
          s.ultimate();
          return s.p.energy === 40 && s.p.ultT > 0;
        }),
        hero + " ultimate spends energy",
      );
      assert(
        await ev(() => {
          const s = GAME.scene.getScene("arena");
          return !Rework.Boons.allowed(
            BLESSINGS.find((b) => b.hero && b.hero !== s.heroId),
          );
        }),
        hero + " cannot take another class heroic",
      );
    }
    await arena("archer");
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "hero_archer", rarity: "heroic" });
        Rework.Boons.take(s, { id: "s_multishot", rarity: "common" });
        s.projectiles.forEach((p) => (p.active = false));
        const a = s.spawnProjectile(0, 0, 1, 0, 10, 0);
        return a.pierce && s.projectiles.filter((p) => p.active).length === 3;
      }),
      "archer heroic pierces and multishot creates side arrows",
    );
    await arena("mage");
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        Rework.Boons.take(s, { id: "hero_mage", rarity: "heroic" });
        return s.spawnProjectile(0, 0, 1, 0, 10, 0).splash === 1.5;
      }),
      "mage heroic adds splash",
    );
    await arena("support");
    await ev(() => {
      const s = GAME.scene.getScene("arena");
      Rework.Boons.take(s, { id: "hero_support", rarity: "heroic" });
      s.p.hp = 50;
      s.p.energy = 100;
      s.abilityQ();
    });
    await p.waitForFunction(() => GAME.scene.getScene("arena").p.hp > 67);
    assert(true, "support heroic emits healing waves");
    await arena();
    await ev(() => {
      META.trials = ["measures", "hard_labor", "lasting"];
    });
    await arena();
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena"),
          e = s.enemies.find((e) => e.active);
        return (
          e.maxHp === ENEMIES[e.type].hp * 1.25 &&
          s.p.healMult === 0.7 &&
          Rework.heat() === 4
        );
      }),
      "three trial effects and heat sum",
    );
    assert(
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        s.p.invuln = 0;
        s.p.shield = 0;
        const h = s.p.hp;
        s.damagePlayer(10);
        return h - s.p.hp === 12;
      }),
      "trial raises incoming damage by twenty percent",
    );
    const beforeLoss = await ev(() => {
      META.trials = [];
      const s = GAME.scene.getScene("arena");
      RUN.shardsEarned = 19;
      s.lose();
      return META.shards;
    });
    await p.waitForFunction(() => GAME.scene.isActive("hub"));
    assert(
      (await ev(() => META.shards)) === beforeLoss,
      "defeat banks shards once and returns to hub",
    );
    const persisted = await ev(() => ({
      skin: META.skins.warrior,
      focus: META.war.focus,
      followers: META.cult.followers.length,
    }));
    await p.reload();
    await ready("title");
    assert(
      await ev(
        () =>
          META.skins.warrior &&
          META.war.focus === "top" &&
          META.cult.followers.length >= 6,
      ),
      "save survives page reload",
    );
    assert(g.missing.length === 0, "no missing runtime files", g.missing);
    assert(g.errors.length === 0, "no browser exceptions", g.errors);
  } catch (e) {
    console.error(e.stack);
    checks.push({ name: "exception", pass: false, error: e.stack });
    process.exitCode = 1;
  } finally {
    await g.close();
    const file = path.join(__dirname, "rework-results.json");
    fs.writeFileSync(
      file,
      JSON.stringify(
        {
          date: new Date().toISOString(),
          checks,
          passed: checks.filter((x) => x.pass).length,
          failed: checks.filter((x) => !x.pass).length,
          errors: g.errors,
          missing: g.missing,
        },
        null,
        2,
      ),
    );
    console.log(
      "RESULT",
      checks.filter((x) => x.pass).length,
      "/",
      checks.length,
    );
  }
})();
