// Vector2D math utilities - optimized for performance

export class Vector {
  constructor(public x: number = 0, public y: number = 0) {}

  static fromAngle(angle: number, magnitude: number = 1): Vector {
    return new Vector(Math.cos(angle) * magnitude, Math.sin(angle) * magnitude);
  }

  static random(minX: number, maxX: number, minY: number, maxY: number): Vector {
    return new Vector(
      minX + Math.random() * (maxX - minX),
      minY + Math.random() * (maxY - minY)
    );
  }

  static add(v1: Vector, v2: Vector): Vector {
    return new Vector(v1.x + v2.x, v1.y + v2.y);
  }

  static sub(v1: Vector, v2: Vector): Vector {
    return new Vector(v1.x - v2.x, v1.y - v2.y);
  }

  static dist(v1: Vector, v2: Vector): number {
    const dx = v2.x - v1.x;
    const dy = v2.y - v1.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  static distSq(v1: Vector, v2: Vector): number {
    const dx = v2.x - v1.x;
    const dy = v2.y - v1.y;
    return dx * dx + dy * dy;
  }

  static dot(v1: Vector, v2: Vector): number {
    return v1.x * v2.x + v1.y * v2.y;
  }

  // Instance methods (mutating for performance)
  add(v: Vector): Vector {
    this.x += v.x;
    this.y += v.y;
    return this;
  }

  sub(v: Vector): Vector {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }

  mult(scalar: number): Vector {
    this.x *= scalar;
    this.y *= scalar;
    return this;
  }

  div(scalar: number): Vector {
    if (scalar !== 0) {
      this.x /= scalar;
      this.y /= scalar;
    }
    return this;
  }

  addScaled(v: Vector, scalar: number): Vector {
    this.x += v.x * scalar;
    this.y += v.y * scalar;
    return this;
  }

  set(x: number, y: number): Vector {
    this.x = x;
    this.y = y;
    return this;
  }

  copy(): Vector {
    return new Vector(this.x, this.y);
  }

  mag(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  magSq(): number {
    return this.x * this.x + this.y * this.y;
  }

  setMag(magnitude: number): Vector {
    const m = Math.sqrt(this.x * this.x + this.y * this.y);
    if (m > 0) {
      this.x = (this.x / m) * magnitude;
      this.y = (this.y / m) * magnitude;
    }
    return this;
  }

  normalize(): Vector {
    const m = Math.sqrt(this.x * this.x + this.y * this.y);
    if (m > 0) {
      this.x /= m;
      this.y /= m;
    }
    return this;
  }

  limit(max: number): Vector {
    const mSq = this.x * this.x + this.y * this.y;
    if (mSq > max * max) {
      const scale = max / Math.sqrt(mSq);
      this.x *= scale;
      this.y *= scale;
    }
    return this;
  }

  heading(): number {
    return Math.atan2(this.y, this.x);
  }

  rotate(angle: number): Vector {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const newX = this.x * cos - this.y * sin;
    const newY = this.x * sin + this.y * cos;
    this.x = newX;
    this.y = newY;
    return this;
  }

  equals(v: Vector): boolean {
    return this.x === v.x && this.y === v.y;
  }

  toString(): string {
    return `Vector(${this.x.toFixed(2)}, ${this.y.toFixed(2)})`;
  }
}
