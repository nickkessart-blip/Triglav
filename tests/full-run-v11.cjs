/* All 20 rooms, actual waves, reward UI, E gates and four bosses.
   Enemy damage is accelerated; this is a progression test, not a balance playtest. */
const { launchGame } = require("./harness.cjs"),
  fs = require("fs"),
  path = require("path");
(async () => {
  const g = await launchGame(),
    p = g.page,
    rooms = [];
  let passed = false,
    bank = 0;
  const ev = (f) => p.evaluate(f);
  let serial = 0;
  async function waitArena() {
    await p.waitForFunction(
      (n) => (GAME.scene.getScene("arena")._reworkSerial || 0) > n,
      serial,
    );
    serial = await ev(() => GAME.scene.getScene("arena")._reworkSerial);
    await p.waitForFunction(
      () =>
        GAME.scene.isActive("arena") &&
        Rework.UI.scene === GAME.scene.getScene("arena"),
    );
    await ev(() => {
      GAME.scene.getScene("arena").p.invuln = 10000;
    });
  }
  async function finishCombat() {
    for (let i = 0; i < 5; i++) {
      await p.waitForFunction(() => {
        const s = GAME.scene.getScene("arena");
        return (
          s.enemies.some((e) => e.active) || WaveManager.allWavesComplete(s)
        );
      });
      await ev(() => {
        const s = GAME.scene.getScene("arena");
        s.enemies
          .filter((e) => e.active && !e.dead)
          .forEach((e) => s.hitEnemy(e, 100000));
      });
      if (
        await ev(() =>
          WaveManager.allWavesComplete(GAME.scene.getScene("arena")),
        )
      )
        break;
    }
    if (await ev(() => GAME.scene.getScene("arena").siege?.hp > 0)) {
      // Exercise the player's melee objective interaction, not a completion shortcut.
      await ev(() => {
        const s = GAME.scene.getScene("arena"),
          t = s.siege;
        s.p.ix = t.ix - 1.2;
        s.p.iy = t.iy;
        Physics.teleportPlayer(s.p, s.p.ix, s.p.iy);
        s.computeAimVector = () => ({ x: 1, y: 0 });
        for (let i = 0; i < 30 && t.hp > 0; i++) {
          s.p.atkT = 0;
          s.attack();
        }
        delete s.computeAimVector;
      });
    }
  }
  async function pickRewards() {
    for (let i = 0; i < 3; i++) {
      if (!(await p.locator('[data-act="boon0"]').count())) break;
      await p.click('[data-act="boon0"]');
    }
  }
  async function enter(node) {
    const old = await ev(() => RUN.roomIndex);
    await p.evaluate((node) => {
      const s = GAME.scene.getScene("arena"),
        gate = s.roomGates.find((g) => !g.closed && g.option.nodeType === node);
      if (!gate) throw Error("No open gate " + node);
      s.p.ix = gate.ix;
      s.p.iy = gate.iy;
      Physics.teleportPlayer(s.p, gate.ix, gate.iy);
    }, node);
    await p.keyboard.press("e", { delay: 180 });
    await p.waitForFunction((i) => RUN.roomIndex !== i, old);
    await waitArena();
  }
  try {
    await ev(() => {
      META.camps.priests = 5;
      META.buildings.ossuary = 3;
      RUN.reset("warrior");
      GAME.scene
        .getScene("title")
        .scene.start("arena", {
          heroId: "warrior",
          mode: "run",
          nodeType: "lane",
          roomKind: "combat",
        });
    });
    await waitArena();
    for (let region = 0; region < 4; region++) {
      for (let room = 0; room < 5; room++) {
        const info = await ev(() => {
          const s = GAME.scene.getScene("arena");
          return {
            region: RUN.region,
            index: RUN.roomIndex,
            node: s.nodeType,
            kind: s.roomKind,
          };
        });
        if (info.index !== room)
          throw Error("Wrong room index " + JSON.stringify(info));
        if (info.kind === "rest" || info.kind === "event") {
          await ev(() => {
            const s = GAME.scene.getScene("arena"),
              o = s._roomInteractables[0];
            s.p.ix = o.ix;
            s.p.iy = o.iy;
            Physics.teleportPlayer(s.p, o.ix, o.iy);
          });
          await p.keyboard.press("e", { delay: 180 });
          if (info.kind === "event") await p.click('[data-act="event-gift"]');
          else await pickRewards();
        } else {
          await finishCombat();
          if (room !== 4 || region < 3) await pickRewards();
        }
        const state = await ev(() => {
          const s = GAME.scene.getScene("arena");
          return {
            cleared: s.roomCleared,
            kills: s.kills,
            boons: RUN.blessings.length,
            shards: RUN.shardsEarned,
            priest: RUN.priestGiftUsed,
          };
        });
        if (!state.cleared)
          throw Error("Room incomplete " + JSON.stringify(info));
        rooms.push({ ...info, ...state });
        console.log("ROOM", region + 1, room + 1, info.node, state.boons);
        if (room < 4) {
          await enter(
            room === 0
              ? region % 2
                ? "lane"
                : "rest"
              : room === 1
                ? "event"
                : room === 2
                  ? region % 2
                    ? "jungle_danger"
                    : "jungle_safe"
                  : "boss",
          );
        }
      }
      if (region < 3) {
        await p.click('[data-act="next-biome"]');
        await p.waitForFunction(
          (r) => RUN.regionIndex === r + 1 && RUN.roomIndex === 0,
          region,
        );
        await waitArena();
      }
    }
    if (!(await p.locator('[data-act="victory-home"]').isVisible()))
      throw Error("No final victory screen");
    const state = await ev(() => ({
      won: RUN.won,
      bosses: META.bossesTotal,
      mage: Object.values(META.heroCycles).some(Boolean),
      shards: META.shards,
      followers: META.cult.followers.length,
      priest: RUN.priestGiftUsed,
      faith: META.cult.faith,
    }));
    if (
      !state.won ||
      state.bosses !== 4 ||
      !state.mage ||
      !state.priest ||
      state.followers !== 8 ||
      state.shards <= 0
    )
      throw Error("Victory state " + JSON.stringify(state));
    bank = state.shards;
    await p.click('[data-act="victory-home"]');
    await p.waitForFunction(() => GAME.scene.isActive("hub"));
    if ((await ev(() => META.shards)) !== bank)
      throw Error("Final reward banked twice");
    if (await ev(() => RUN.active || RUN.shardsEarned !== 0))
      throw Error("Run not reset after victory");
    if (g.errors.length || g.missing.length)
      throw Error(JSON.stringify({ errors: g.errors, missing: g.missing }));
    passed = true;
    console.log(
      "PASS 20-room victory, four bosses, priest bonus, rescue limit, single deposit",
      state,
    );
  } catch (e) {
    console.error(e.stack);
    process.exitCode = 1;
    rooms.push({ error: e.stack });
  } finally {
    await g.close();
    fs.writeFileSync(
      path.join(__dirname, "full-run-v11-results.json"),
      JSON.stringify(
        {
          date: new Date().toISOString(),
          passed,
          rooms,
          bank,
          errors: g.errors,
          missing: g.missing,
        },
        null,
        2,
      ),
    );
  }
})();
