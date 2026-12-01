// Fighter Physics, State Machine, Hitboxes & CPU AI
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
    this.superMeter = 25; // Start with 25% meter
    this.roundsWon = 0;

    this.state = 'idle'; // idle, walk, jump, crouch, block, light, heavy, special, dash, hit, ko, victory
    this.stateTimer = 0;
    this.hitRegistered = false;
    this.invulnTimer = 0;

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
  }

  isGrounded() {
    return this.y >= this.groundY - 0.5;
  }

  canAct() {
    return ['idle', 'walk', 'jump', 'crouch', 'block'].includes(this.state);
  }

  getAttackBox() {
    if (!['light', 'heavy', 'special'].includes(this.state)) return null;
    // Active frames window
    if (this.state === 'light' && this.stateTimer >= 3 && this.stateTimer <= 10) {
      return {
        x: this.facing === 1 ? this.x + 15 : this.x - 85,
        y: this.y - 88,
        w: 70,
        h: 45,
        damage: Math.round(8 * this.char.stats.power),
        knockback: 6,
        hitstun: 14,
        word: 'POW!'
      };
    }
    if (this.state === 'heavy' && this.stateTimer >= 7 && this.stateTimer <= 16) {
      return {
        x: this.facing === 1 ? this.x + 15 : this.x - 100,
        y: this.y - 85,
        w: 85,
        h: 55,
        damage: Math.round(15 * this.char.stats.power),
        knockback: 12,
        hitstun: 22,
        word: 'DHISHUM!'
      };
    }
    if (this.state === 'special' && this.stateTimer >= 8 && this.stateTimer <= 24) {
      return {
        x: this.facing === 1 ? this.x + 10 : this.x - 135,
        y: this.y - 105,
        w: 125,
        h: 85,
        damage: Math.round(26 * this.char.stats.power),
        knockback: 18,
        hitstun: 30,
        word: 'SMASH!!'
      };
    }
    return null;
  }

  getHurtBox() {
    const h = this.state === 'crouch' || this.state === 'block' ? 75 : 108;
    return {
      x: this.x - 26,
      y: this.y - h,
      w: 52,
      h
    };
  }

  startAttack(type) {
    if (!this.canAct()) return false;
    if (type === 'special') {
      if (this.superMeter < 50) return false;
      this.superMeter -= 50;
      this.state = 'special';
      this.stateTimer = 0;
      this.hitRegistered = false;
      this.vx = this.facing * 7.5;
      sfx.special();
      return true;
    }
    this.state = type;
    this.stateTimer = 0;
    this.hitRegistered = false;
    if (type === 'light') sfx.punch();
    else sfx.punch();
    return true;
  }

  takeHit(atk, attackerFacing, onEffect) {
    if (this.invulnTimer > 0 || this.state === 'ko') return;

    const isBlocking =
      this.state === 'block' ||
      (this.state === 'walk' && this.facing !== attackerFacing && Math.sign(this.vx) !== attackerFacing);

    if (isBlocking) {
      const chip = Math.max(2, Math.round(atk.damage * 0.22));
      this.health = Math.max(0, this.health - chip);
      this.vx = attackerFacing * (atk.knockback * 0.45);
      this.superMeter = Math.min(100, this.superMeter + 6);
      sfx.block();
      onEffect('BLOCK!', this.x, this.y - 75, '#38bdf8', false);
    } else {
      this.health = Math.max(0, this.health - atk.damage);
      this.vx = (attackerFacing * atk.knockback) / this.char.stats.weight;
      if (atk.knockback >= 14) {
        this.vy = -5.5;
      }
      this.state = this.health <= 0 ? 'ko' : 'hit';
      this.stateTimer = 0;
      this.superMeter = Math.min(100, this.superMeter + 10);
      if (atk.damage >= 14) {
        sfx.heavyHit();
        onEffect(atk.word, this.x, this.y - 95, '#facc15', true);
      } else {
        sfx.punch();
        onEffect(atk.word, this.x, this.y - 85, '#fb923c', false);
      }
    }
  }

  update(input, opponent, onEffect) {
    if (this.invulnTimer > 0) this.invulnTimer--;
    this.stateTimer++;

    // Passive super meter trickle
    if (this.state !== 'ko' && this.state !== 'victory') {
      this.superMeter = Math.min(100, this.superMeter + 0.04);
    }

    // Face opponent when idle/walking
    if (this.canAct() && this.isGrounded()) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    // State durations
    if (this.state === 'light' && this.stateTimer > 15) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
    } else if (this.state === 'heavy' && this.stateTimer > 24) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
    } else if (this.state === 'special' && this.stateTimer > 30) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
    } else if (this.state === 'dash' && this.stateTimer > 12) {
      this.state = 'idle';
    } else if (this.state === 'hit' && this.stateTimer > 18) {
      this.state = this.isGrounded() ? 'idle' : 'jump';
      this.invulnTimer = 8;
    }

    // Controls
    if (this.canAct()) {
      const ctrl = this.isAI ? this.computeAI(opponent) : input;

      if (ctrl.special && this.startAttack('special')) {
        // handled
      } else if (ctrl.heavy && this.startAttack('heavy')) {
        // handled
      } else if (ctrl.light && this.startAttack('light')) {
        // handled
      } else if (ctrl.dash && this.isGrounded()) {
        this.state = 'dash';
        this.stateTimer = 0;
        this.vx = this.facing * 12;
        sfx.dash();
        onEffect('WHOOSH', this.x, this.y - 30, '#cbd5e1', false);
      } else if (ctrl.down && this.isGrounded()) {
        this.state = 'block';
        this.vx *= 0.6;
      } else {
        // Horizontal movement
        const move = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
        if (move !== 0) {
          this.vx = move * this.char.stats.speed;
          if (this.isGrounded()) this.state = 'walk';
        } else {
          this.vx *= 0.7;
          if (this.isGrounded()) this.state = 'idle';
        }

        // Jump
        if (ctrl.up && this.isGrounded()) {
          this.vy = -this.char.stats.jump;
          this.state = 'jump';
          sfx.jump();
        }
      }
    } else {
      // Friction during non-controllable states
      this.vx *= 0.88;
    }

    // Apply physics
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

    // Arena bounds
    this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
  }

  computeAI(opponent) {
    const out = { left: false, right: false, up: false, down: false, light: false, heavy: false, special: false, dash: false };
    const dist = Math.abs(opponent.x - this.x);
    const dirToOpp = opponent.x > this.x ? 1 : -1;

    const reaction = this.difficulty === 'hard' ? 0.85 : this.difficulty === 'medium' ? 0.55 : 0.3;

    if (this.aiCooldown > 0) {
      this.aiCooldown--;
    }

    // Block incoming attacks
    if (['light', 'heavy', 'special'].includes(opponent.state) && dist < 130 && Math.random() < reaction * 0.65) {
      out.down = true;
      return out;
    }

    // Approach if far
    if (dist > 92) {
      if (dirToOpp === 1) out.right = true;
      else out.left = true;
      if (dist > 260 && Math.random() < 0.02 * reaction) out.dash = true;
      if (Math.random() < 0.015 * reaction) out.up = true;
    } else if (this.aiCooldown === 0) {
      const roll = Math.random();
      if (this.superMeter >= 50 && roll < 0.25 * reaction) {
        out.special = true;
        this.aiCooldown = 35;
      } else if (roll < 0.55) {
        out.light = true;
        this.aiCooldown = this.difficulty === 'hard' ? 14 : 24;
      } else if (roll < 0.85) {
        out.heavy = true;
        this.aiCooldown = this.difficulty === 'hard' ? 22 : 34;
      } else {
        out.down = true;
        this.aiCooldown = 18;
      }
    }

    return out;
  }

  draw(ctx, t) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    const shadowScale = Math.max(0.45, 1 - (this.groundY - this.y) / 260);
    ctx.beginPath();
    ctx.ellipse(0, 4, 34 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Invulnerability flash
    if (this.invulnTimer > 0 && Math.floor(t * 30) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    ctx.scale(this.facing, 1);
    this.char.draw(ctx, this.state, t);

    // Block shield ring
    if (this.state === 'block') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(12, -55, 44, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
