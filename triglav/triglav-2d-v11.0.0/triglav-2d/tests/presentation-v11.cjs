const { launchGame } = require("./harness.cjs"),
  fs = require("fs"),
  path = require("path");
(async () => {
  const g = await launchGame(),
    p = g.page,
    checks = [];
  const check = (ok, name, data) => {
    checks.push({ name, pass: !!ok, ...(data ? { data } : {}) });
    if (!ok) throw Error(name + " " + JSON.stringify(data));
    console.log("PASS", name);
  };
  const ev = (f) => p.evaluate(f);
  async function shot(name) {
    if (process.env.QA_SCREENSHOTS) {
      fs.mkdirSync(process.env.QA_SCREENSHOTS, { recursive: true });
      await p.screenshot({
        path: path.join(process.env.QA_SCREENSHOTS, name + ".png"),
      });
    }
  }
  async function bounds() {
    return ev(() => {
      const m = document.querySelector("#rebirth-ui .modal"),
        r = m.getBoundingClientRect(),
        c = GAME.canvas.getBoundingClientRect();
      return (
        r.left >= c.left - 1 &&
        r.right <= c.right + 1 &&
        r.top >= c.top - 1 &&
        r.bottom <= c.bottom + 1
      );
    });
  }
  try {
    await shot("title-final");
    await p.click('[data-act="settings"]');
    check(await bounds(), "settings stays inside canvas");
    await p.evaluate(() => {
      const el = document.querySelector('[data-volume="volM"]');
      el.value = "0";
      el.dispatchEvent(new Event("input"));
    });
    await p.waitForFunction(() => AudioBus.master.gain.value < 0.01);
    check(
      await ev(() => SETTINGS.volM === 0),
      "master mute reaches audio mixer",
    );
    await p.evaluate(() => {
      const el = document.querySelector('[data-volume="volM"]');
      el.value = ".6";
      el.dispatchEvent(new Event("input"));
    });
    await p.click('[data-act="quality"]');
    check(
      await ev(() => SETTINGS.lowPower && SETTINGS.particles === 0.5),
      "low power mode changes saved settings",
    );
    await p.click('[data-act="close"]');
    await p.click('[data-act="continue"]');
    await p.waitForFunction(
      () =>
        GAME.scene.isActive("hub") &&
        Rework.UI.scene === GAME.scene.getScene("hub"),
    );
    await ev(() => {
      const s = GAME.scene.getScene("hub");
      META.shards = 1000;
      META.cult.wood = 1000;
      META.cult.stone = 1000;
      META.cult.devotion = 100;
      META.renown = 30;
      META.bossesTotal = 6;
    });
    await shot("domain-final");
    await p.click('[data-act="cult"]');
    for (const key of ["farm", "dorm", "chapel", "kitchen"])
      await p.click('[data-act="build' + key + '"]');
    await p.waitForFunction(
      () =>
        GAME.scene.getScene("hub").objects.filter((o) => o.cultKey).length ===
        4,
    );
    check(true, "four cult buildings appear in world");
    check(await bounds(), "cult panel stays inside canvas");
    const economy = await ev(() => META.cult.food);
    await p.waitForFunction((v) => META.cult.food > v, economy);
    check(true, "production continues in cult management");
    await shot("cult-final");
    await p.click('[data-act="close"]');
    await ev(() => GAME.scene.getScene("hub").goLayer("hall"));
    await shot("hall-final");
    await ev(() =>
      GAME.scene
        .getScene("hub")
        .openUpgradePanel({ metaKey: "ossuary", kind: "building" }),
    );
    for (let i = 0; i < 3; i++) await p.click('[data-act="upgrade"]');
    check(
      await ev(() => META.buildings.ossuary === 3),
      "all lodge upgrades can be bought",
    );
    await p.click('[data-act="close"]');
    await ev(() => GAME.scene.getScene("hub").goLayer("caves"));
    await shot("caves-final");
    await p.click('[data-act="gods"]');
    check(await bounds(), "five-god panel scrolls within canvas");
    await p.click('[data-act="close"]');
    await p.click('[data-act="arsenal"]');
    for (const id of ["warrior", "assassin", "archer", "support", "mage"]) {
      await p.click('[data-act="wardrobe' + id + '"]');
      await p.click('[data-act="skin-alt"]');
    }
    check(
      await ev(
        () =>
          Object.keys(META.skins).length === 5 &&
          Object.values(META.equippedSkins).every(Boolean),
      ),
      "five costumes can be unlocked and equipped",
    );
    check(await bounds(), "costume panel stays inside canvas");
    await shot("skins-final");
    await p.click('[data-act="close"]');
    await ev(() => {
      const s = GAME.scene.getScene("hub");
      s.scene.start("select", { mode: "training", layer: "caves" });
    });
    await p.waitForFunction(() => GAME.scene.isActive("select"));
    await p.click('[data-act="hero-mage"]');
    check(
      await p.locator('[data-act="start-run"]').isEnabled(),
      "locked mage can enter training",
    );
    await shot("select-final");
    await p.click('[data-act="start-run"]');
    await p.waitForFunction(
      () =>
        GAME.scene.isActive("arena") &&
        GAME.scene.getScene("arena").heroId === "mage" &&
        Rework.UI.scene === GAME.scene.getScene("arena"),
    );
    check(
      await ev(
        () => GAME.scene.getScene("arena").p.o.__baseKey === "hero_mage_alt",
      ),
      "training loads equipped mage frames",
    );
    await ev(() => {
      const s = GAME.scene.getScene("arena");
      s.p.invuln = 1000;
      Rework.UI.reward(s, { heroic: true });
    });
    check(await bounds(), "four boon cards stay inside canvas");
    await shot("rewards-final");
    await p.click('[data-act="boon0"]');
    await ev(() => {
      const s = GAME.scene.getScene("arena");
      Rework.Sound.say("Дом помнит каждого героя.", "mage");
    });
    check(
      (await p.locator(".subtitle").innerText()).includes("Дом помнит"),
      "Russian subtitle fallback works",
    );
    const voiceCount = await ev(
      () =>
        window.speechSynthesis
          ?.getVoices()
          .filter((v) => v.lang.startsWith("ru")).length || 0,
    );
    console.log("Russian device voices available:", voiceCount);
    check(
      await ev(async () => {
        await Rework.Sound.file("ui", "click_001", 0.1);
        await Rework.Sound.file("fighter", "begin", 0.1);
        return (
          Rework.Sound.cache.get("ui/click_001")?.duration > 0 &&
          Rework.Sound.cache.get("fighter/begin")?.duration > 0
        );
      }),
      "bundled interface and announcer audio decode",
    );
    check(
      await ev(async () => {
        for (const key of [
          "title",
          "hub",
          "caves",
          "arena_forest",
          "arena_swamp",
          "arena_stone",
          "arena_ice",
          "boss",
          "ritual",
        ])
          await AudioBus.playTrack(key);
        return (
          AudioBus._buffers.size <= 3 &&
          AudioBus._musicNode.source.loop &&
          AudioBus._currentTrack === "ritual"
        );
      }),
      "nine music files decode, loop and stay within three-buffer cache",
    );
    await p.setViewportSize({ width: 960, height: 540 });
    await p.waitForTimeout(200);
    check(
      await ev(() => {
        const r = Rework.UI.root.getBoundingClientRect(),
          c = GAME.canvas.getBoundingClientRect();
        return (
          Math.abs(r.width - c.width) < 2 && Math.abs(r.height - c.height) < 2
        );
      }),
      "DOM scales with canvas at 960 by 540",
    );
    const savedShards = await ev(() => META.shards);
    for (let i = 0; i < 4; i++) {
      if (await p.locator('[data-act="training-home"]').count()) break;
      await p.waitForFunction(() =>
        GAME.scene.getScene("arena").enemies.some((e) => e.active),
      );
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        s.enemies
          .filter((e) => e.active && !e.dead)
          .forEach((e) => s.hitEnemy(e, 100000));
      });
    }
    await p.click('[data-act="training-home"]');
    await p.waitForFunction(
      () =>
        GAME.scene.isActive("hub") &&
        GAME.scene.getScene("hub").currentLayer === "caves",
    );
    check(
      (await ev(() => META.shards)) === savedShards,
      "training finishes through new UI without meta reward",
    );
    await ev(() => {
      GAME.scene.stop("hub");
      const old = { ...META };
      for (const key of [
        "reworkSchema",
        "cult",
        "skins",
        "equippedSkins",
        "renown",
        "war",
        "favor",
        "keepsake",
        "trials",
        "journal",
        "codex",
      ])
        delete old[key];
      SafeStorage.set("triglav_meta_v3", JSON.stringify(old));
    });
    await p.reload();
    await p.waitForFunction(() => GAME.scene.isActive("title"));
    check(
      await p.evaluate(
        (expected) =>
          META.shards === expected &&
          META.buildings.ossuary === 3 &&
          META.cult.followers.length === 5 &&
          META.reworkSchema === 1 &&
          !!SafeStorage.get("triglav_meta_before_v11"),
        savedShards,
      ),
      "v10 save migration retains progress and backs up old schema",
    );
    check(g.errors.length === 0, "no browser exceptions", g.errors);
    check(g.missing.length === 0, "no missing resources", g.missing);
  } catch (e) {
    console.error(e.stack);
    checks.push({ name: "exception", pass: false, error: e.stack });
    process.exitCode = 1;
  } finally {
    await g.close();
    fs.writeFileSync(
      path.join(__dirname, "presentation-v11-results.json"),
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
