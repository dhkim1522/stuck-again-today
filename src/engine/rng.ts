// 시드 난수. 같은 (시드, 이름표)는 언제 어디서 불러도 같은 수열을 낸다.
//
// 원칙: 난수 흐름을 하나로 길게 이어 쓰지 않고, (시드, 날짜, 종목 id, 용도)마다
// 따로 만든다. 그래서 종목을 하나 더해도 다른 종목의 주가가 바뀌지 않고,
// 어느 날짜든 그날의 흐름만 바로 만들 수 있다.

/** 문자열·숫자 묶음을 32비트 정수 하나로 섞는다 (FNV-1a + 마무리 섞기). */
export function hashKey(...parts: (string | number)[]): number {
  let h = 0x811c9dc5;
  for (const part of parts) {
    const s = typeof part === 'number' ? `#${part}` : `$${part}`;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= 0xff;
    h = Math.imul(h, 0x01000193);
  }
  // murmur3 마무리: 비슷한 입력도 멀리 떨어진 값으로
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** sfc32 기반 난수기. 상태가 작고 빠르며 품질이 충분하다. */
export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;
  private spare: number | null = null;

  constructor(seed: number) {
    this.a = 0x9e3779b9;
    this.b = 0x243f6a88;
    this.c = 0xb7e15162;
    this.d = seed >>> 0;
    for (let i = 0; i < 15; i++) this.next();
  }

  /** (시드, 이름표...)로 독립된 난수기를 만든다. */
  static of(...parts: (string | number)[]): Rng {
    return new Rng(hashKey(...parts));
  }

  /** [0, 1) 균등분포 */
  next(): number {
    let { a, b, c, d } = this;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
    return (t >>> 0) / 4294967296;
  }

  /** [min, max) 균등분포 */
  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  /** [min, max] 정수 */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** 확률 p로 true */
  chance(p: number): boolean {
    return this.next() < p;
  }

  /** 표준정규분포 (Box-Muller) */
  normal(): number {
    if (this.spare !== null) {
      const s = this.spare;
      this.spare = null;
      return s;
    }
    let u = 0;
    while (u === 0) u = this.next();
    const v = this.next();
    const r = Math.sqrt(-2 * Math.log(u));
    this.spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  }

  /** 가중치에 따라 하나 고른다 */
  pick<T>(items: readonly T[], weight: (item: T) => number = () => 1): T {
    let total = 0;
    for (const it of items) total += weight(it);
    let r = this.next() * total;
    for (const it of items) {
      r -= weight(it);
      if (r < 0) return it;
    }
    return items[items.length - 1]!;
  }
}
