// Fighter Physics, State Machine, Combo Chains, Grab/Sweep, Hitboxes & CPU AI
import { sfx } from './audio.js';

const ARENA_LEFT = 55;
const ARENA_RIGHT = 1045;
const GRAVITY = 0.82;

export class Fighter {
  constructor({ id, charDef, x, groundY, facing, isAI = false, difficulty = 'medium' }) {
    this.id = id;
    this.char = charDef;
    this.x = x;
    this.y = groundY;
    this.groundY = groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left

    this.maxHealth = 100;
    this.health = 100;
    this.superMeter = 25;
    this.roundsWon = 0;

    this.state = 'idle'; // idle, walk, jump, crouch, block, light, heavy, sweep, grab, special, dash, hit, ko, victory
    this.stateTimer = 0;
    this.hitRegistered = false;
    this.invulnTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.chainQueued = false;
    this.boostTimer = 0;

    this.isAI = isAI;
    this.difficulty = difficulty;
    this.aiCooldown = 0;
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = this.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = this.maxHealth;
    this.state = 'idle';
    this.stateTimer = 0;
    this.hitRegistered = false;
    this.invulnTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.chainQueued = false;
    this.boostTimer = 0;
  }

  isGrounded() {
    return this.y >= this.groundY - 0.5;
  }

  canAct() {
    return ['idle', 'walk', 'jump', 'crouch', 'block'].includes(this.state);
  }

  getAttackBox() {
    if (!['light', 'heavy', 'sweep', 'grab', 'special'].includes(this.state)) return null;
    const boost = this.boostTimer > 0 ? 1.5 : 1.0;

    if (this.state === 'light' && this.stateTimer >= 3 && this.stateTimer <= 10) {
      return {
        x: this.facing === 1 ? this.x + 15 : this.x - 125,
        y: this.y - 95,
        w: 110,
        h: 48,
        damage: Math.round(7 * this.char.stats.power * boost),
        knockback: 5,
        word: 'POW!',
        unblockable: false
      };
    }
    if (this.state === 'heavy' && this.stateTimer >= 6 && this.stateTimer <= 16) {
      return {
        x: this.facing === 1 ? this.x + 15 : this.x - 140,
        y: this.y - 95,
        w: 125,
        h: 58,
        damage: Math.round(14 * this.char.stats.power * boost),
        knockback: 12,
        word: 'DHISHUM!',
        unblockable: false
      };
    }
    if (this.state === 'sweep' && this.stateTimer >= 5 && this.stateTimer <= 14) {
      return {
        x: this.facing === 1 ? this.x + 10 : this.x - 140,
        y: this.y - 45,
        w: 130,
        h: 40,
        damage: Math.round(11 * this.char.stats.power * boost),
        knockback: 14,
        word: 'SWEEP!',
        unblockable: false
      };
    }
    if (this.state === 'grab' && this.stateTimer >= 4 && this.stateTimer <= 12) {
      return {
        x: this.facing === 1 ? this.x + 5 : this.x - 125,
        y: this.y - 100,
        w: 120,
        h: 75,
        damage: Math.round(13 * this.char.stats.power * boost),
        knockback: 16,
        word: 'THROW!',
        unblockable: true
      };
    }
    if (this.state === 'special' && this.stateTimer >= 8 && this.stateTimer <= 24) {
      return {
        x: this.facing === 1 ? this.x + 10 : this.x - 170,
        y: this.y - 120,
        w: 160,
        h: 100,
        damage: Math.round(28 * this.char.stats.power * boost),
        knockback: 19,
        word: 'SUPER!!',
        unblockable: false
      };
    }
    return null;
  }

  getHurtBox() {
    const h = this.state === 'crouch' || this.state === 'block' ? 85 : 135;
    return {
      x: this.x - 32,
      y: this.y - h,
      w: 64,
      h
    };
  }

  startAttack(type, onEffect) {
    // Allow punch-to-punch or punch-to-kick chain cancel!
    if (this.state === 'light' && this.stateTimer >= 6 && (type === 'light' || type === 'heavy')) {
      this.state = type;
      this.stateTimer = 0;
      this.hitRegistered = false;
      sfx.punch();
      return true;
    }

    if (!this.canAct()) return false;

    if (type === 'special') {
      if (this.superMeter < 50) return false;
      this.superMeter -= 50;
      this.state = 'special';
      this.stateTimer = 0;
      this.hitRegistered = false;
      this.vx = this.facing * 8.5;
      sfx.special();
      if (onEffect) {
        onEffect(this.char.specialName.toUpperCase() + '!', this.x, this.y - 165, '#facc15', false);
      }
      return true;
    }

    this.state = type;
    this.stateTimer = 0;
    this.hitRegistered = false;
    sfx.punch();
    return true;
  }

  registerLandedHit() {
    this.comboCount++;
    this.comboTimer = 95;
  }

  takeHit(atk, attackerFacing, onEffect) {
    if (this.invulnTimer > 0 || this.state === 'ko') return false;

    const isBlocking =
      !atk.unblockable &&
      (this.state === 'block' ||
        (this.state === 'walk' && this.facing !== attackerFacing && Math.sign(this.vx) !== attackerFacing));

    if (isBlocking) {
      const chip = Math.max(2, Math.round(atk.damage * 0.2));
      this.health = Math.max(0, this.health - chip);
      this.vx = attackerFacing * (atk.knockback * 0.45);
      this.superMeter = Math.min(100, this.superMeter + 7);
      sfx.block();
      onEffect('BLOCKED!', this.x, this.y - 105, '#38bdf8', false);
      return false;
    }

    this.health = Math.max(0, this.health - atk.damage);
    this.vx = (attackerFacing * atk.knockback) / this.char.stats.weight;
    if (atk.knockback >= 14) {
      this.vy = -5.8;
    }
    this.state = this.health <= 0 ? 'ko' : 'hit';
    this.stateTimer = 0;
    this.superMeter = Math.min(100, this.superMeter + 12);

    if (atk.damage >= 14 || atk.unblockable) {
      sfx.heavyHit();
      onEffect(atk.word, this.x, this.y - 115, '#facc15', true);
    } else {
      sfx.punch();
      onEffect(atk.word, this.x, this.y - 105, '#fb923c', false);
    }
    return true;
  }

  update(input, opponent, onEffect) {
    if (this.invulnTimer > 0) this.invulnTimer--;
    if (this.boostTimer > 0) this.boostTimer--;
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) this.comboCount = 0;
    }
    this.stateTimer++;

    if (this.state !== 'ko' && this.state !== 'victory') {
      this.superMeter = Math.min(100, this.superMeter + 0.045);
    }

    if (this.canAct() && this.isGrounded()) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    // State durations
    if (this.state === 'light' && this.stateTimer > 14) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
    } else if ((this.state === 'heavy' || this.state === 'sweep' || this.state === 'grab') && this.stateTimer > 22) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
    } else if (this.state === 'special' && this.stateTimer > 30) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
    } else if (this.state === 'dash' && this.stateTimer > 12) {
      this.state = 'idle';
    } else if (this.state === 'hit' && this.stateTimer > 18) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
      this.invulnTimer = 8;
    }

    const ctrl = this.isAI ? this.computeAI(opponent) : input;

    // Allow chain attacks during light punch OR normal actions
    if (this.canAct() || this.state === 'light') {
      if (ctrl.special && this.startAttack('special', onEffect)) {
        // handled
      } else if (ctrl.grab && this.startAttack('grab', onEffect)) {
        // handled
      } else if (ctrl.down && ctrl.heavy && this.isGrounded() && this.startAttack('sweep', onEffect)) {
        // handled
      } else if (ctrl.heavy && this.startAttack('heavy', onEffect)) {
        // handled
      } else if (ctrl.light && this.startAttack('light', onEffect)) {
        // handled
      } else if (this.canAct()) {
        if (ctrl.dash && this.isGrounded()) {
          this.state = 'dash';
          this.stateTimer = 0;
          this.vx = this.facing * 12;
          sfx.dash();
          onEffect('WHOOSH', this.x, this.y - 45, '#cbd5e1', false);
        } else if (ctrl.down && this.isGrounded()) {
          this.state = 'block';
          this.vx *= 0.6;
        } else {
          const move = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
          if (move !== 0) {
            this.vx = move * this.char.stats.speed;
            if (this.isGrounded()) this.state = 'walk';
          } else {
            this.vx *= 0.7;
            if (this.isGrounded()) this.state = 'idle';
          }

          if (ctrl.up && this.isGrounded()) {
            this.vy = -this.char.stats.jump;
            this.state = 'jump';
            sfx.jump();
          }
        }
      }
    } else {
      this.vx *= 0.88;
    }

    this.x += this.vx;
    this.y += this.vy;

    if (!this.isGrounded()) {
      this.vy += GRAVITY;
    }
    if (this.y >= this.groundY) {
      this.y = this.groundY;
      this.vy = 0;
      if (this.state === 'jump') this.state = 'idle';
    }

    this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
  }

  computeAI(opponent) {
    const out = { left: false, right: false, up: false, down: false, light: false, heavy: false, grab: false, special: false, dash: false };
    const dist = Math.abs(opponent.x - this.x);
    const dirToOpp = opponent.x > this.x ? 1 : -1;
    const reaction = this.difficulty === 'hard' ? 0.85 : this.difficulty === 'medium' ? 0.55 : 0.3;

    if (this.aiCooldown > 0) this.aiCooldown--;

    if (['light', 'heavy', 'special'].includes(opponent.state) && dist < 130 && Math.random() < reaction * 0.62) {
      out.down = true;
      return out;
    }

    if (dist > 142) {
      if (dirToOpp === 1) out.right = true;
      else out.left = true;
      if (dist > 280 && Math.random() < 0.02 * reaction) out.dash = true;
      if (Math.random() < 0.015 * reaction) out.up = true;
    } else if (this.aiCooldown === 0) {
      const roll = Math.random();
      if (opponent.state === 'block' && roll < 0.45 * reaction) {
        out.grab = true;
        this.aiCooldown = 28;
      } else if (this.superMeter >= 50 && roll < 0.25 * reaction) {
        out.special = true;
        this.aiCooldown = 36;
      } else if (roll < 0.55) {
        out.light = true;
        this.aiCooldown = this.difficulty === 'hard' ? 12 : 22;
      } else if (roll < 0.85) {
        out.heavy = true;
        this.aiCooldown = this.difficulty === 'hard' ? 20 : 32;
      } else {
        out.down = true;
        out.heavy = true; // Sweep!
        this.aiCooldown = 26;
      }
    }
    return out;
  }

  draw(ctx, t) {
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    const shadowScale = Math.max(0.45, 1 - (this.groundY - this.y) / 260);
    ctx.beginPath();
    ctx.ellipse(0, 4, 38 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.invulnTimer > 0 && Math.floor(t * 30) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    if (this.boostTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -80, 48 + Math.sin(t * 16) * 4, 88, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.scale(this.facing, 1);
    this.char.draw(ctx, this.state, t, this.stateTimer, this.vy);

    if (this.state === 'block') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(14, -75, 58, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
