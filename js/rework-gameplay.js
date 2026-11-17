/* v11 combat integration: status builds, hero transformations, siege and rewards. */
(function () {
  "use strict";
  const R = Rework,
    U = R.UI,
    A = ArenaScene.prototype;
  const alive = (e) => e?.active && !e.dead;
  const nearest = (s, p, r = 8) =>
    s.enemies
      .filter((e) => alive(e) && dist(e, p) < r)
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
  R.hideLegacy = function (s) {
    for (const o of s.children.list)
      if (o.scrollFactorX === 0 && o.depth >= 1800) o.setVisible(false);
  };
  function line(s, a, b, color = 0x9edfe8) {
    const p = iso(a.ix, a.iy),
      q = iso(b.ix, b.iy),
      g = s.add.graphics().setDepth(1800);
    g.lineStyle(3, color, 0.9).lineBetween(p.x, p.y - 14, q.x, q.y - 14);
    s.tweens.add({
      targets: g,
      alpha: 0,
      duration: 180,
      onComplete: () => g.destroy(),
    });
  }
  function direct(s, e, damage, color = 0xc1d98b) {
    if (!alive(e) || s.p.dead || s.roomCleared) return;
    e.hpVal -= damage;
    s.damageText(e.ix, e.iy, Math.round(damage));
    s.spawnHitFlash(e.ix, e.iy);
    if (e.hpVal <= 0) s.killEnemy(e);
    else s.positionEnemy(e);
  }
  R.directDamage = direct;
  const spawn = A.spawnEnemy;
  A.spawnEnemy = function () {
    const e = spawn.apply(this, arguments);
    if (e) {
      Object.assign(e, {
        poisonTime: 0,
        poisonStacks: 0,
        poisonPower: 0,
        bleedTime: 0,
        bleedPower: 0,
        dotTick: 0.5,
        _chainT: 0,
      });
      if (this.mode === "run" && META.trials.includes("measures")) {
        e.maxHp *= 1.25;
        e.hpVal = e.maxHp;
      }
    }
    return e;
  };
  const create = A.create;
  A.create = function () {
    const saved = RUN.playerState ? { ...RUN.playerState } : null;
    create.call(this);
    if (!this.p) return;
    this._reworkSerial = (this._reworkSerial || 0) + 1;
    this._spiritT = 1;
    this._classT = 0;
    this._combatAge = 0;
    this._procDepth = 0;
    R.Boons.rebuild(this);
    this.p.hp =
      saved && this.mode === "run"
        ? clamp(saved.hp, 1, this.p.maxHp)
        : this.p.maxHp;
    if (!saved && META.war.focus === "mid")
      this.p.energy = Math.min(100, this.p.energy + 15);
    const alt = !!META.equippedSkins[this.heroId],
      key = "hero_" + this.heroId + (alt ? "_alt" : "");
    ContentLoader.bind(this, this.p.o, key);
    this.p.animBase = key;
    const colors = {
      warrior: 0x73dfff,
      assassin: 0xe67883,
      archer: 0xc6d4aa,
      support: 0xe8bc65,
      mage: 0x82d5e7,
    };
    this.hero = {
      ...HEROES[this.heroId],
      color: alt ? colors[this.heroId] : HEROES[this.heroId].color,
    };
    this._spirit = this.add
      .image(0, 0, "spirit_veles")
      .setScale(0.35)
      .setAlpha(0.7)
      .setVisible(false);
    if (this.nodeType === "lane" && this.mode === "run") this.initSiege();
    else this.siege = null;
    U.hud(this, "arena");
    R.hideLegacy(this);
    if (RUN.roomIndex === 0) {
      U.subtitle(HERO_DIALOGUES[this.heroId][0]);
      if (SETTINGS.voice !== false) R.Sound.file("fighter", "begin", 0.22);
      R.Sound.say(HERO_DIALOGUES[this.heroId][0], this.heroId);
    }
  };
  const hit = A.hitEnemy;
  A.hitEnemy = function (e, damage, heavy = false, stun = false) {
    if (!alive(e)) return;
    const p = this.p,
      m = p.mod || {},
      proc = this._procDepth > 0;
    if (!proc) {
      if (m.execute && e.hpVal / e.maxHp < 0.3) damage *= 1 + m.execute;
      if (m.desperate && p.hp / p.maxHp < 0.5) damage *= 1 + m.desperate;
      if (m.crit && Math.random() < m.crit) {
        damage *= 1.5;
        this.spawnCritFlash(e.ix, e.iy);
        AudioBus.play("crit");
      }
      if (this.heroId === "assassin" && p.combo === p.comboLen) damage *= 1.2;
      if (this.heroId === "archer" && (p.bodyProxy?.body.speed || 0) < 0.5)
        damage *= 1.15;
      if (m.poison) {
        e.poisonStacks = Math.min(5, (e.poisonStacks || 0) + 1);
        e.poisonTime = 4;
        e.poisonPower = m.poison;
      }
      if (
        (m.bleed && p.combo === p.comboLen) ||
        (this.heroId === "assassin" && p.combo === p.comboLen)
      ) {
        e.bleedTime = 3;
        e.bleedPower = m.bleed || 5;
      }
    }
    hit.call(this, e, damage, heavy, stun);
    if (proc || this.roomCleared) return;
    if (m.hitWard && (p._wardT || 0) <= 0) {
      p.shield = Math.min(100, p.shield + m.hitWard);
      p._wardT = 1;
    }
    if (m.chain && (p._chainT || 0) <= 0) {
      p._chainT = 0.55;
      const target = this.enemies
        .filter((t) => t !== e && alive(t) && dist(t, e) < 3.5)
        .sort((a, b) => dist(a, e) - dist(b, e))[0];
      if (target) {
        let power = m.chain;
        if (m.conduct && (e.poisonTime > 0 || e.burnTime > 0))
          power *= 1 + m.conduct;
        if (m.duoStorm && e.poisonTime > 0) power *= 1.75;
        line(this, e, target);
        this._procDepth++;
        hit.call(this, target, power, false);
        this._procDepth--;
      }
    }
  };
  const ai = A.enemyAI;
  A.enemyAI = function (e, dt) {
    if (!alive(e)) return;
    e.poisonTime = Math.max(0, (e.poisonTime || 0) - dt);
    e.bleedTime = Math.max(0, (e.bleedTime || 0) - dt);
    e.dotTick = (e.dotTick ?? 0.5) - dt;
    if (e.dotTick <= 0) {
      e.dotTick = 0.5;
      const m = this.p.mod || {},
        dmg =
          ((e.poisonTime > 0 ? e.poisonPower * e.poisonStacks : 0) +
            (e.bleedTime > 0 ? e.bleedPower : 0)) *
          0.5 *
          (m.dot || 1);
      if (dmg > 0) direct(this, e, dmg);
    }
    if (alive(e)) {
      ai.call(this, e, dt);
      if (e.poisonTime > 0 && !(e.stun > 0)) e.o.setTint(0xb2d58b);
    }
    if (!e._statusLabel)
      e._statusLabel = this.add
        .text(0, 0, "", {
          fontFamily: "Arial",
          fontSize: 10,
          color: "#c7dcad",
          stroke: "#09131b",
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(1720);
    const label = !alive(e)
      ? ""
      : [
          e.poisonTime > 0 ? "ЯД ×" + e.poisonStacks : "",
          e.bleedTime > 0 ? "КРОВЬ" : "",
          e.burnTime > 0 ? "ОЖОГ" : "",
        ]
          .filter(Boolean)
          .join(" · ");
    if (e._statusLabel.text !== label) e._statusLabel.setText(label);
    const pos = iso(e.ix, e.iy);
    e._statusLabel.setPosition(pos.x, pos.y - 76).setVisible(!!label);
  };
  const kill = A.killEnemy;
  A.killEnemy = function (e) {
    if (!alive(e)) return;
    const m = this.p.mod || {},
      poisoned = e.poisonTime > 0,
      x = e.ix,
      y = e.iy,
      power = e.poisonPower || 3;
    if (this.mode === "run") RUN.gold += e === this.boss ? 20 : 3;
    kill.call(this, e);
    if (e._statusLabel) e._statusLabel.setVisible(false);
    if (m.duoBlood) this.p.shield = Math.min(100, this.p.shield + 10);
    if (poisoned && m.plague) {
      const t = nearest(this, { ix: x, iy: y }, 3);
      if (t) {
        t.poisonTime = 4;
        t.poisonStacks = Math.min(5, 2 + Math.floor(m.plague));
        t.poisonPower = power;
      }
    }
    if (poisoned && m.duoDecay) {
      this.spawnArc(x, y, 0x9cbd7c);
      this.enemies
        .filter((t) => alive(t) && Math.hypot(t.ix - x, t.iy - y) < 2)
        .forEach((t) => direct(this, t, 20));
    }
  };
  const damage = A.damagePlayer;
  A.damagePlayer = function (amount) {
    if (this.mode === "run" && META.trials.includes("hard_labor"))
      amount *= 1.2;
    const landed = damage.call(this, amount);
    if (landed && this.p.mod?.thorns) {
      const e = nearest(this, this.p, 3);
      if (e) {
        line(this, this.p, e, 0xe6cd92);
        direct(this, e, this.p.mod.thorns);
      }
    }
    return landed;
  };
  const projectile = A.spawnProjectile;
  A.spawnProjectile = function (ix, iy, dx, dy, damage, team, effect, texture) {
    const shot = projectile.apply(this, arguments);
    if (shot && team === 0) {
      const m = this.p.mod || {};
      if (m.heroic === "archer") shot.pierce = true;
      if (m.heroic === "mage") shot.splash = 1.5;
      shot.o.setTint(this.hero.color);
      if (m.multishot && !this._multi) {
        this._multi = true;
        for (const a of [-0.24, 0.24]) {
          const sx = dx * Math.cos(a) - dy * Math.sin(a),
            sy = dx * Math.sin(a) + dy * Math.cos(a);
          const side = projectile.call(
            this,
            ix,
            iy,
            sx,
            sy,
            damage * m.multishot,
            team,
            effect,
            texture,
          );
          if (side) {
            side.o.setTint(this.hero.color);
            if (m.heroic === "archer") side.pierce = true;
          }
        }
        this._multi = false;
      }
    }
    return shot;
  };
  const melee = A.doMelee;
  A.doMelee = function () {
    melee.call(this);
    if (!["archer", "mage"].includes(this.heroId) && this.siege?.hp > 0) {
      const v = this.computeAimVector(),
        t = this.siege,
        d = dist(t, this.p),
        dot = ((t.ix - this.p.ix) * v.x + (t.iy - this.p.iy) * v.y) / (d || 1);
      if (d < this.p.range + 1 && dot > 0.15)
        this.damageTower(
          this.p.damage * (this.p.combo === this.p.comboLen ? 1.5 : 1),
        );
    }
    if (this.heroId === "warrior" && this.p.combo === 3) {
      this.p.energy = clamp(this.p.energy + 4, 0, 100);
    }
  };
  const skill = A.skill;
  A.skill = function () {
    const before = this.p.skillT;
    skill.call(this);
    if (before > 0 || !this.p.skillT) return;
    this.p.skillT *= this.p.mod?.cooldown || 1;
    const id = this.p.mod?.heroic;
    if (id === "warrior" || id === "assassin") {
      const n = id === "warrior" ? 1 : 3;
      for (let i = 0; i < n; i++)
        this.time.delayedCall(220 + i * 100, () => {
          if (this.p.dead || this.roomCleared) return;
          this.spawnArc(this.p.ix, this.p.iy, this.hero.color);
          this.enemies
            .filter(
              (e) => alive(e) && dist(e, this.p) < (id === "warrior" ? 2.8 : 2),
            )
            .forEach((e) =>
              this.hitEnemy(
                e,
                this.p.damage *
                  (id === "warrior" ? 1.1 : 0.45) *
                  (this.p.skillMult || 1),
                true,
              ),
            );
        });
    }
    if (this.siege?.hp > 0 && dist(this.p, this.siege) < 3)
      this.damageTower(this.p.damage * 1.3);
  };
  const q = A.abilityQ;
  A.abilityQ = function () {
    const before = this.p.qT;
    q.call(this);
    if (before > 0 || !this.p.qT) return;
    this.p.qT *= this.p.mod?.cooldown || 1;
    if (this.p.mod?.heroic === "support")
      for (let i = 1; i <= 3; i++)
        this.time.delayedCall(500 * i, () => {
          if (this.p.dead) return;
          this.p.hp = clamp(
            this.p.hp + 8 * (this.p.healMult || 1),
            0,
            this.p.maxHp,
          );
          this.spawnArc(this.p.ix, this.p.iy, 0xe9c57d);
        });
  };
  const ult = A.ultimate;
  A.ultimate = function () {
    const before = this.p.ultT;
    ult.call(this);
    if (before <= 0 && this.p.ultT > 0) {
      this.p.ultT *= this.p.mod?.cooldown || 1;
      R.Sound.say(
        {
          warrior: "Пусть гром рассудит!",
          assassin: "Тени, за мной!",
          archer: "Небо станет стрелами.",
          support: "За моей спиной — Дом.",
          mage: "Память костей проснулась.",
        }[this.heroId],
        this.heroId,
      );
      if (this.siege?.hp > 0 && dist(this.p, this.siege) < 4)
        this.damageTower(this.p.damage * 2.5);
    }
  };
  const dash = A.dash;
  A.dash = function () {
    const before = this.p.dashT;
    dash.call(this);
    if (before > 0 || !this.p.dashT) return;
    const m = this.p.mod || {};
    if (m.duoHalo) this.p.invuln += 0.15;
    if (m.duoDash) {
      const e = nearest(this, this.p, 4);
      if (e) {
        line(this, this.p, e);
        direct(this, e, 30);
      }
    }
  };
  const slash = A.spawnSlash;
  A.spawnSlash = function () {
    slash.call(this);
    if (META.equippedSkins[this.heroId])
      for (const fx of this.slashes)
        if (fx.active) fx.o.setTint(this.hero.color);
  };

  /* One lane room is an actual siege. Allies are lightweight actors, not physics bodies. */
  A.initSiege = function () {
    let tw = this.towers.find((t) => t.team === 1);
    if (!tw) {
      const t = tileFallback(this.ARENA);
      tw = { ...t, team: 1, cd: 1.5 };
      const p = iso(t.ix, t.iy);
      tw.o = this.add
        .image(p.x, p.y, "bld_tower")
        .setOrigin(0.5, 0.85)
        .setTint(0xdb7080)
        .setDepth(t.ix + t.iy + 1);
      tw.g = this.add.graphics().setDepth(500);
      this.towers.push(tw);
    }
    Object.assign(tw, {
      hp: 140 + (RUN.regionIndex || 0) * 40,
      maxHp: 140 + (RUN.regionIndex || 0) * 40,
      allies: [],
      waveT: 0,
    });
    const p = iso(tw.ix, tw.iy);
    tw.hpBg = this.add
      .rectangle(p.x, p.y - 105, 94, 7, 0x101423)
      .setDepth(1700);
    tw.hpFill = this.add
      .rectangle(p.x - 45, p.y - 105, 90, 5, 0xdb7080)
      .setOrigin(0, 0.5)
      .setDepth(1701);
    tw.label = this.add
      .text(p.x, p.y - 128, "БАШНЯ ТРОНА", {
        fontFamily: "Arial",
        fontSize: 11,
        color: "#e8a7ac",
        stroke: "#080d16",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(1701);
    this.siege = tw;
  };
  function tileFallback(n) {
    return { ix: Math.min(4, n - 2), iy: Math.min(4, n - 2) };
  }
  A.damageTower = function (amount) {
    const t = this.siege;
    if (!t || t.hp <= 0 || this.p.dead) return;
    t.hp = Math.max(0, t.hp - amount);
    t.hpFill.width = (90 * t.hp) / t.maxHp;
    this.spawnHitFlash(t.ix, t.iy);
    this.damageText(t.ix, t.iy, Math.round(amount));
    this.p.energy = clamp(this.p.energy + 4, 0, 100);
    if (t.hp <= 0) {
      t.o.setAlpha(0.3).setTint(0x606578);
      t.hpBg.setVisible(false);
      t.hpFill.setVisible(false);
      t.label.setText("БАШНЯ ПАЛА");
      RUN.gold += 15;
      AudioBus.play("levelUp");
      U.toast("Башня разрушена · +15 золота");
      if (WaveManager.allWavesComplete(this)) this.completeNode();
    }
  };
  A.spawnAllies = function () {
    const t = this.siege;
    if (!t || t.allies.length >= 6 || t.hp <= 0) return;
    const source = this.towers.find((t) => t.team === 0) || { ix: -4, iy: -4 };
    for (let i = 0; i < 3; i++) {
      const ix = source.ix + (i - 1) * 0.6,
        iy = source.iy - (i - 1) * 0.6,
        p = iso(ix, iy),
        img = this.add
          .image(p.x, p.y, "npc_guard")
          .setOrigin(0.5, 0.85)
          .setScale(0.52)
          .setTint(0x99d7e9);
      t.allies.push({ ix, iy, img, hp: 50, atkT: 0.5, phase: i });
    }
  };
  A.updateTowers = function (dt) {
    const t = this.siege;
    if (this.roomCleared) return;
    if (t) {
      t.waveT -= dt;
      if (t.waveT <= 0 && t.hp > 0) {
        t.waveT = 9;
        this.spawnAllies();
      }
      for (const ally of t.allies.slice()) {
        ally.atkT -= dt;
        const enemy = nearest(this, ally, 3.3),
          target = enemy || t,
          dd = dist(ally, target);
        if (dd > 1.5 && (!enemy || dd > 1.3)) {
          const step = dt * 1.6;
          ally.ix += ((target.ix - ally.ix) / dd) * step;
          ally.iy += ((target.iy - ally.iy) / dd) * step;
        } else if (ally.atkT <= 0) {
          ally.atkT = 1.1;
          if (enemy) {
            direct(this, enemy, 7);
            ally.hp -= 3;
          } else if (t.hp > 0) this.damageTower(8);
        }
        const p = iso(ally.ix, ally.iy);
        ally.img
          .setPosition(p.x, p.y + Math.sin(this.time.now * 0.01 + ally.phase))
          .setDepth(ally.ix + ally.iy + 3);
        if (ally.hp <= 0) {
          ally.img.destroy();
          t.allies.splice(t.allies.indexOf(ally), 1);
        }
      }
    }
    for (const tw of this.towers) {
      tw.cd -= dt;
      tw.g.clear();
      if (tw.cd > 0 || tw.hp === 0) continue;
      let target = null;
      if (tw.team === 0) target = nearest(this, tw, 4);
      else
        target =
          t?.allies.find((a) => dist(a, tw) < 4) ||
          (!this.p.hidden && dist(tw, this.p) < 4 ? this.p : null);
      if (target) {
        tw.cd = 1.6;
        line(this, tw, target, tw.team === 0 ? 0x81cedd : 0xe58687);
        if (target === this.p) {
          this.spawnTelegraph(this.p.ix, this.p.iy, 0.7);
          this.damagePlayer(18);
        } else if (t?.allies.includes(target)) target.hp -= 22;
        else direct(this, target, 10);
      }
    }
  };
  // Swept collisions include the siege objective; no instantaneous ranged tower damage.
  A.updateProjectiles = function (dt) {
    for (const shot of this.projectiles) {
      if (!shot.active) continue;
      shot.life -= dt;
      const speed = shot.team === 0 ? 10 : 5,
        steps = Math.max(1, Math.ceil((speed * dt) / 0.2));
      for (let i = 0; i < steps && shot.life > 0; i++) {
        shot.x += (shot.vx * speed * dt) / steps;
        shot.y += (shot.vy * speed * dt) / steps;
        if (this.projectileBlocked(shot.x, shot.y)) {
          shot.life = 0;
          break;
        }
        if (shot.team === 0) {
          const t = this.siege;
          if (
            t?.hp > 0 &&
            !shot.hit.has(t) &&
            Math.hypot(t.ix - shot.x, t.iy - shot.y) < 0.9
          ) {
            shot.hit.add(t);
            this.damageTower(shot.damage);
            if (!shot.pierce) {
              shot.life = 0;
              break;
            }
          }
          for (const e of this.enemies) {
            if (
              !alive(e) ||
              shot.hit.has(e) ||
              Math.hypot(e.ix - shot.x, e.iy - shot.y) > 0.7
            )
              continue;
            shot.hit.add(e);
            this.hitEnemy(e, shot.damage);
            if (shot.grantEnergy)
              this.p.energy = clamp(
                this.p.energy + 8 * (this.p.energyMult || 1),
                0,
                100,
              );
            if (shot.splash) {
              this.spawnArc(shot.x, shot.y, this.hero.color);
              this.enemies
                .filter(
                  (t) =>
                    t !== e &&
                    alive(t) &&
                    Math.hypot(t.ix - shot.x, t.iy - shot.y) < shot.splash,
                )
                .forEach((t) => direct(this, t, shot.damage * 0.65));
            }
            if (!shot.pierce) {
              shot.life = 0;
              break;
            }
          }
        } else if (Math.hypot(this.p.ix - shot.x, this.p.iy - shot.y) < 0.65) {
          if (this.damagePlayer(shot.damage) && shot.effect)
            this.applyPlayerEffect(shot.effect);
          shot.life = 0;
        }
      }
      const p = iso(shot.x, shot.y);
      shot.o.setPosition(p.x, p.y - 8);
      if (shot.life <= 0) {
        shot.active = false;
        shot.o.setVisible(false).setActive(false);
      }
    }
  };

  /* Rewards are part of combat flow, not only the optional rest room. */
  const complete = A.completeNode;
  A.completeNode = function () {
    if (this.nodeComplete) return;
    if (this.roomKind === "combat" && !WaveManager.allWavesComplete(this))
      return;
    if (this.mode === "run" && this.siege?.hp > 0) {
      U.toast("Волна повержена. Разрушьте башню Трона");
      return;
    }
    // The original completion code banks final victory; add heat before that point.
    const bonusHeat =
      this.mode === "run" && this.roomKind === "combat"
        ? Math.round(
            (this.nodeType === "jungle_danger"
              ? 12
              : this.nodeType === "jungle_safe"
                ? 8
                : 5) *
              R.heat() *
              0.1,
          )
        : 0;
    RUN.shardsEarned += bonusHeat;
    complete.call(this);
    if (!this.roomCleared) return;
    R.Cult.room(this.roomKind === "boss" ? "boss" : this.nodeType);
    if (META.camps.priests >= 2)
      this.p.energy = Math.min(100, this.p.energy + 15);
    if (this.mode === "run" && this.roomKind === "combat" && !U.modalState) {
      U.reward(this);
    }
    captureRunState(this.p);
    R.hideLegacy(this);
  };
  A.openRestModal = function (options = {}) {
    if (U.modalState || this.p.dead) return;
    U.reward(this, {
      heal: !options.bonus,
      done: () => {
        if (options.bonus) {
          RUN.priestGiftUsed = true;
          if (this.roomKind === "combat") U.reward(this);
        } else this.completeNode();
      },
    });
  };
  A.openShopModal = function () {
    if (U.modalState) U.close();
    this._modalOpen = false;
    U.shop(this);
  };
  A.openEventModal = function () {
    if (U.modalState || this.roomCleared) return;
    U.on("event-shop", () => this.openShopModal());
    U.on("event-heal", () => {
      if (RUN.gold < 15) return;
      RUN.gold -= 15;
      this.p.hp = clamp(
        this.p.hp + 40 * (this.p.healMult || 1),
        0,
        this.p.maxHp,
      );
      U.close();
      this.completeNode();
    });
    U.on("event-gift", () => {
      RUN.gold += 10;
      U.close();
      this.completeNode();
    });
    U.open(
      this,
      "КУПЕЦ У РЕКИ",
      "«Река забирает имена. Я беру только золото».",
      `<div class="grid"><div class="card"><h3>Снаряжение</h3><p>Предметы дополняют дары. Покупки действуют до конца похода.</p>${U.button("event-shop", "Посмотреть товары")}</div><div class="card"><h3>Травяной настой</h3><p>Восстановить 40 HP с учётом усилений лечения.</p>${U.button("event-heal", "Выпить · 15 золота", RUN.gold < 15)}</div><div class="card"><h3>Поручение разведки</h3><p>Примите припасы и продолжите путь.</p>${U.button("event-gift", "Получить 10 золота")}</div></div>`,
      { allowClose: false },
    );
  };
  A.showBossRewardAndAdvance = function (nextIdx, lore) {
    this._switching = true;
    U.reward(this, {
      heroic: true,
      done: () => {
        U.on("next-biome", () => {
          U.close();
          RUN.regionIndex = nextIdx;
          RUN.region = REGION_ORDER[nextIdx];
          RUN.roomIndex = -1;
          startRoom(this, { roomKind: "combat", nodeType: "lane" }, null);
        });
        U.open(
          this,
          "ХРАНИТЕЛЬ ПОВЕРЖЕН",
          lore
            ? "Найдена летопись: " + lore
            : "Ваш герой пересёк ещё одну границу.",
          `<div class="card"><span class="tag">ПУТЬ ПРОДОЛЖАЕТСЯ</span><h3>${L(REGIONS[REGION_ORDER[nextIdx]].name)}</h3><p>Билд, здоровье, энергия и перезарядки сохраняются. В Домен отправлены вести: новый последователь и 2 славы.</p>${U.button("next-biome", "Войти в следующий биом")}</div>`,
          { allowClose: false },
        );
      },
    });
  };
  A.showRunVictory = function (lore) {
    this._switching = true;
    R.Cult.settle(true);
    U.on("victory-home", () => {
      U.close();
      RUN.active = false;
      RUN.shardsEarned = 0;
      RUN.playerState = null;
      fadeTo(this, "hub", { layer: "hall" });
    });
    U.open(
      this,
      "ЧЕТЫРЕ ОСКОЛКА ВЕРНУЛИСЬ ДОМОЙ",
      `${RUN.shardsEarned} осколков · ${RUN.blessings.length} даров · ${L(HEROES[this.heroId].name)}`,
      `<p class="lore">Герой прошёл Лес, Болото, Камень и Лёд. За Рекой стало тише. В вашем Доме — больше огней.</p><div class="notice">Осколки сохранены. Военный совет укрепил выбранную линию. В общине ждут новые последователи.</div>${U.button("victory-home", "Вернуться в Чертог")}`,
      { allowClose: false },
    );
    if (SETTINGS.voice !== false) R.Sound.file("fighter", "you_win", 0.2);
  };
  const lose = A.lose;
  A.lose = function () {
    if (this.p.dead) return;
    if (U.modalState) U.close();
    if (this.mode === "run") R.Cult.settle(false);
    lose.call(this);
    U.subtitle(
      this.mode === "training"
        ? "Тренировка завершена. Вы возвращаетесь в Пещеры."
        : "Герой вернулся к Реке. Осколки сохранены.",
    );
    R.hideLegacy(this);
  };
  A.completeTraining = function () {
    if (this.trainingDone) return;
    this.trainingDone = true;
    this.clearHostileEffects();
    U.on("training-home", () => {
      U.close();
      fadeTo(this, "hub", { layer: "caves" });
    });
    U.on("training-again", () => {
      U.close();
      fadeTo(this, "select", { mode: "training", layer: "caves" });
    });
    U.open(
      this,
      "ТРЕНИРОВКА ЗАВЕРШЕНА",
      "Все тренировочные противники повержены.",
      `<div class="notice">Герой готов. Попробуйте другой класс или вернитесь к покровителям. Осколки и награды за тренировку не начисляются.</div><div class="tabs">${U.button("training-again", "Другой герой")}${U.button("training-home", "Вернуться в Пещеры")}</div>`,
      { allowClose: false },
    );
    AudioBus.play("levelUp");
  };
  A.togglePause = function () {
    if (this.p.dead || this._switching) return;
    U.pause(this);
  };
  A.toggleBuild = function () {
    if (U.modalState?.kind === "build") {
      U.close();
      return;
    }
    if (U.modalState || this.p.dead || this._switching) return;
    U.build(this);
  };
  const update = A.update;
  A.update = function (time, dtMs) {
    if (U.modalState?.scene === this) {
      this.time.paused = true;
      this.physics.pause();
      U.update(this);
      R.hideLegacy(this);
      return;
    }
    update.call(this, time, dtMs);
    if (!this.p) return;
    R.hideLegacy(this);
    if (!this.p.dead && !this.roomCleared && !this.hitStopT) {
      const dt = Math.min(0.033, dtMs / 1000),
        p = this.p,
        m = p.mod || {};
      this._combatAge += dt;
      p._wardT = Math.max(0, (p._wardT || 0) - dt);
      p._chainT = Math.max(0, (p._chainT || 0) - dt);
      this._spirit.setVisible(!!m.spirit);
      if (m.spirit) {
        this._spiritT -= dt;
        const pos = iso(p.ix + 0.8, p.iy - 0.8);
        this._spirit
          .setPosition(pos.x, pos.y - 22 + Math.sin(time * 0.004) * 6)
          .setDepth(p.ix + p.iy + 6);
        if (this._spiritT <= 0) {
          this._spiritT = 2;
          const e = nearest(this, p, 5);
          if (e) {
            line(this, { ix: p.ix + 0.8, iy: p.iy - 0.8 }, e, 0xa1ce85);
            direct(this, e, m.spirit);
          }
        }
      }
      this._classT -= dt;
      if (this.heroId === "support" && this._classT <= 0) {
        this._classT = 4;
        p.shield = Math.min(75, p.shield + 5);
      }
      if (this.heroId === "mage" && this._classT <= 0) {
        this._classT = 3;
        const e = nearest(this, p, 2);
        if (e) {
          this.spawnArc(p.ix, p.iy, this.hero.color);
          direct(this, e, 10);
        }
      }
    } else if (this._spirit) this._spirit.setVisible(false);
    U.update(this);
  };
})();
