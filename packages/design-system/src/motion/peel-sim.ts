/**
 * 포스트잇 뜯김 시뮬레이션 (Position-Based Dynamics 천 + 입자별 접착면).
 *
 * "마우스 위치 → 모양" 같은 매개변수 보간이 아니라, 실제로 물리가 모양을 만듭니다.
 *  - 노트는 nx×ny 입자 격자입니다. 이웃끼리 거리 제약(늘어나지 않는 종이), 대각 제약(전단), 한 칸 건너 제약(휨 저항=종이의 뻣뻣함)으로 묶여 있습니다.
 *  - 윗부분 띠(glueFrac)의 입자는 벽에 "접착"되어 있습니다. 접착은 무한한 핀이 아니라 부드러운 스프링이고,
 *    입자가 벽에서 떨어진 거리(수직은 그대로, 면 방향은 가중치 낮게 = 전단에 더 강함)가 한계를 넘으면 그 입자의 접착이 풀립니다.
 *  - 이미 풀린 이웃이 있으면 한계가 낮아져서(균열 전파) 한쪽부터 번지듯 떼어집니다.
 *  - 풀린 입자가 제자리로 돌아와 벽에 닿으면 다시 붙습니다. 말림은 코드에 없고, 뻣뻣한 종이가 접착선에서 꺾인 결과입니다.
 *  - 포인터는 한 입자를 잡아당기는 것뿐입니다. 위/아래/좌/우 어느 쪽으로 당겨도 같은 규칙으로 동작합니다.
 *
 * 좌표: 노트 로컬 px. x 오른쪽, y 아래, z 보는 쪽(벽은 z=0).
 */
export type SimOpts = {
  w: number;
  h: number;
  nx?: number;
  ny?: number;
  /** 접착 세기 배수 (클수록 잘 안 떨어짐) */
  adhesion?: number;
  /** 윗변에서 접착면이 차지하는 높이 비율 (포스트잇은 윗부분 띠만 끈적임) */
  glueFrac?: number;
};

// Both the solver and WebGL mesh store vertex indices in Uint16Array.
export function assertPeelGrid(nx: number, ny: number) {
  if (
    !Number.isInteger(nx) ||
    !Number.isInteger(ny) ||
    nx < 2 ||
    ny < 2 ||
    nx * ny > 65536
  ) {
    throw new RangeError(
      "Peel grid requires at least 2×2 and at most 65536 vertices",
    );
  }
}

const SUB = 4; // 서브스텝
const ITER = 14; // 서브스텝당 제약 반복
const GRAVITY = 900; // px/s²
const DAMP = 0.975;
const BEND_FREE = 0.32; // 떨어지는 동안 더 유연하게 휘는 종이
const DAMP_FREE = 0.996; // 떨어지는 동안: 관성이 오래 유지됨

// Preserve the NaN propagation of out-of-bounds reads in the solver math.
function sample(buffer: Float32Array | Uint16Array, index: number): number {
  return buffer[index] ?? NaN;
}

export class PeelSim {
  readonly nx: number;
  readonly ny: number;
  readonly n: number;
  readonly w: number;
  readonly h: number;
  readonly glueFrac: number;
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly pz: Float32Array;
  private ox: Float32Array;
  private oy: Float32Array;
  private oz: Float32Array;
  private rx: Float32Array;
  private ry: Float32Array;
  private inv: Float32Array;
  private glued: Uint8Array;
  private thr: Float32Array;
  private cool: Float32Array;
  private ca: Uint16Array;
  private cb: Uint16Array;
  private cr: Float32Array;
  private ck: Float32Array;
  /** 1이면 휨 저항 제약: 떨어지는 동안에는 덜 뻣뻣하게 한다 */
  private cbend: Uint8Array;
  /** 원래(평평한) 제약 길이: 종이의 기억(소성)을 걸었다가 되돌릴 때 사용 */
  private cr0!: Float32Array;
  /** 매달리는 순간의 들림(z)을 일부 기억해서, 뜯긴 정도가 유지되게 한다 */
  private memZ!: Float32Array;
  private nc = 0;
  private gluedRows: number;
  private adh: number;

  private grabIdx = -1;
  private tx = 0;
  private ty = 0;
  private tz = 0;
  private gx = 0;
  private gy = 0;
  private gz = 0;
  private returning = false;
  private tRet = 0;
  /** 접착이 모두 풀려 화면 밖으로 날아가는 상태 */
  private detached = false;
  /** 일부만 뜯긴 채 놓인 상태: 남은 접착이 붙잡고, 나머지는 중력으로 처진다. 완전히 풀리면 떨어진다 */
  private hanging = false;
  private sleepT = 0;
  /** 매달린 뒤 경과 시간: 오래 남은 떨림은 무시한다 */
  private fallT = 0;
  private restickMode = false;
  /** 잡고 있던 입자의 서브스텝당 속도(부드럽게 평균): 놓는 순간 관성으로 이어받는다 */
  private gvx = 0;
  private gvy = 0;
  private gvz = 0;
  /** 스크립트(수식) 애니메이션: 다시 붙을 때 돌돌 말려 날아와 왼쪽부터 펴지며 붙는다 */
  private script: {
    t: number;
    x: Float32Array;
    y: Float32Array;
    z: Float32Array;
  } | null = null;

  constructor(o: SimOpts) {
    this.w = o.w;
    this.h = o.h;
    this.nx = o.nx ?? 20;
    this.ny = o.ny ?? 20;
    assertPeelGrid(this.nx, this.ny);
    this.n = this.nx * this.ny;
    this.glueFrac = o.glueFrac ?? 0.16;
    this.adh = o.adhesion ?? 1;
    const n = this.n;
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.pz = new Float32Array(n);
    this.ox = new Float32Array(n);
    this.oy = new Float32Array(n);
    this.oz = new Float32Array(n);
    this.rx = new Float32Array(n);
    this.ry = new Float32Array(n);
    this.inv = new Float32Array(n).fill(1);
    this.glued = new Uint8Array(n);
    this.thr = new Float32Array(n);
    this.cool = new Float32Array(n);
    this.gluedRows = Math.min(
      this.ny - 1,
      Math.max(1, Math.ceil(this.glueFrac * (this.ny - 1)) + 1),
    );
    const dx = this.w / (this.nx - 1);
    const dy = this.h / (this.ny - 1);
    for (let r = 0; r < this.ny; r++) {
      for (let c = 0; c < this.nx; c++) {
        const i = r * this.nx + c;
        this.rx[i] = this.px[i] = this.ox[i] = c * dx;
        this.ry[i] = this.py[i] = this.oy[i] = r * dy;
        if (r < this.gluedRows) {
          this.glued[i] = 1;
          // 접착 세기는 입자마다 조금씩 달라서 한꺼번에 떨어지지 않고 어딘가부터 시작됨
          this.thr[i] = this.w * 0.03 * this.adh * (0.85 + Math.random() * 0.3);
        }
      }
    }
    // 제약: 구조(상하좌우) / 전단(대각) / 휨(한 칸 건너)
    const cap = n * 14;
    this.ca = new Uint16Array(cap);
    this.cb = new Uint16Array(cap);
    this.cr = new Float32Array(cap);
    this.ck = new Float32Array(cap);
    this.cbend = new Uint8Array(cap);
    let bendMode = 0;
    const add = (a: number, b: number, k: number) => {
      this.ca[this.nc] = a;
      this.cb[this.nc] = b;
      this.cr[this.nc] = Math.hypot(
        sample(this.rx, a) - sample(this.rx, b),
        sample(this.ry, a) - sample(this.ry, b),
      );
      this.ck[this.nc] = k;
      this.cbend[this.nc] = bendMode;
      this.nc++;
    };
    for (let r = 0; r < this.ny; r++) {
      for (let c = 0; c < this.nx; c++) {
        const i = r * this.nx + c;
        if (c + 1 < this.nx) add(i, i + 1, 1);
        if (r + 1 < this.ny) add(i, i + this.nx, 1);
        if (c + 1 < this.nx && r + 1 < this.ny) {
          add(i, i + this.nx + 1, 1);
          add(i + 1, i + this.nx, 1);
        }
        // 휨 저항(종이의 뻣뻣함): 가까운 거리는 강하게, 먼 거리는 완만한 곡률만 허용하게
        bendMode = 1;
        if (c + 2 < this.nx) add(i, i + 2, 1);
        if (r + 2 < this.ny) add(i, i + 2 * this.nx, 1);
        if (c + 4 < this.nx) add(i, i + 4, 0.9);
        if (r + 4 < this.ny) add(i, i + 4 * this.nx, 0.9);
        if (c + 6 < this.nx) add(i, i + 6, 0.55);
        if (r + 6 < this.ny) add(i, i + 6 * this.nx, 0.55);
        if (c + 2 < this.nx && r + 2 < this.ny) {
          add(i, i + 2 * this.nx + 2, 0.8);
          add(i + 2, i + 2 * this.nx, 0.8);
        }
        bendMode = 0;
      }
    }
    this.cr0 = this.cr.slice();
    this.memZ = new Float32Array(this.n);
  }

  /** 노트 로컬 좌표 (x,y)에 가장 가까운 입자를 잡는다. 접착 띠는 잡을 수 없으니 그 아래 첫 줄로 보정 */
  grab(x: number, y: number) {
    let best = -1;
    let bd = 1e9;
    for (let r = this.gluedRows; r < this.ny; r++) {
      for (let c = 0; c < this.nx; c++) {
        const i = r * this.nx + c;
        const d = (sample(this.px, i) - x) ** 2 + (sample(this.py, i) - y) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
    }
    if (best < 0) return;
    if (this.grabIdx >= 0) this.inv[this.grabIdx] = 1;
    this.grabIdx = best;
    this.inv[best] = 0;
    this.gvx = this.gvy = this.gvz = 0;
    this.returning = false;
    this.hanging = false;
    this.sleepT = 0;
    this.fallT = 0;
    this.tx = this.gx = sample(this.px, best);
    this.ty = this.gy = sample(this.py, best);
    this.tz = this.gz = sample(this.pz, best);
  }

  /** 잡은 점이 향할 목표(잡은 시작점 기준 변위). z는 당긴 거리에 비례해 벽에서 떨어진다 */
  pull(dx: number, dy: number) {
    if (this.grabIdx < 0) return;
    const d = Math.hypot(dx, dy);
    this.tx = this.gx + dx;
    this.ty = this.gy + dy;
    this.tz = Math.min(this.gz + d * 0.6, this.w * 0.9);
  }

  /** 접착이 풀린 비율(0~1) */
  releasedFraction() {
    let total = 0;
    let open = 0;
    for (let r = 0; r < this.gluedRows; r++) {
      for (let c = 0; c < this.nx; c++) {
        total++;
        if (!this.glued[r * this.nx + c]) open++;
      }
    }
    return open / Math.max(total, 1);
  }

  /**
   * 종이의 기억(소성): 뜯긴 채 놓이면 지금의 휨을 새 기준 모양으로 삼아, 탄성으로 평평하게 되돌아가지 않고
   * 뜯긴 자세를 유지한다(중력과 남은 접착만 작용).
   */
  private plasticize() {
    for (let i = 0; i < this.n; i++) this.memZ[i] = sample(this.pz, i) * 0.7;
    for (let k = 0; k < this.nc; k++) {
      if (!this.cbend[k]) continue;
      const a = sample(this.ca, k);
      const b = sample(this.cb, k);
      this.cr[k] = Math.hypot(
        sample(this.px, a) - sample(this.px, b),
        sample(this.py, a) - sample(this.py, b),
        sample(this.pz, a) - sample(this.pz, b),
      );
    }
  }

  private restoreRest() {
    this.cr.set(this.cr0);
  }

  /**
   * 포인터를 놓는다.
   *  - 접착이 모두 풀렸으면: 아래로 떨어진다
   *  - 일부만 풀렸으면: 뜯긴 정도를 유지한 채 매달리고, 중력으로 조금 더 처진다(더 풀리면 결국 떨어짐)
   *  - 하나도 안 풀렸으면(살짝 당김): 접착이 끌어당겨 다시 붙는다
   */
  release() {
    const g = this.grabIdx;
    if (g >= 0) {
      this.inv[g] = 1;
      // 잡고 있던 점의 속도를 이어받고, 종이 전체에도 일부 전달해서 놓는 순간의 힘이 유지되게 한다
      for (let i = 0; i < this.n; i++) {
        const w = i === g ? 1 : 0.6;
        // 베를레 적분에서 속도는 (현재 - 이전)이므로, 속도를 더하려면 이전 위치를 그만큼 뒤로 민다
        this.ox[i] = sample(this.ox, i) - this.gvx * w;
        this.oy[i] = sample(this.oy, i) - this.gvy * w;
        this.oz[i] = sample(this.oz, i) - this.gvz * w;
      }
    }
    this.grabIdx = -1;
    const frac = this.releasedFraction();
    if (frac >= 1) {
      this.detach();
    } else if (frac > 0) {
      this.plasticize();
      this.hanging = true;
      this.returning = false;
      this.sleepT = 0;
      this.fallT = 0;
    } else {
      this.restoreRest();
      this.returning = true;
      this.tRet = 0;
    }
  }

  /** 접착을 전부 풀어 떨어지게 한다 */
  private detach() {
    this.restoreRest();
    this.detached = true;
    this.hanging = false;
    this.returning = false;
    this.sleepT = 0;
    this.fallT = 0;
    for (let r = 0; r < this.gluedRows; r++) {
      for (let c = 0; c < this.nx; c++) {
        const i = r * this.nx + c;
        this.glued[i] = 0;
        this.cool[i] = 1e9;
      }
    }
  }

  /**
   * 다시 붙이기. 물리가 아니라 설계한 애니메이션이다(속도와 타이밍을 직접 정함):
   *  1) 돌돌 말리며 제자리로 날아온다  2) 왼쪽부터 펴지며 벽에 붙는다
   */
  restick(offset?: { x: number; y: number }) {
    this.restoreRest();
    this.detached = false;
    this.hanging = false;
    this.returning = true;
    this.restickMode = true;
    this.tRet = 0;
    this.sleepT = 0;
    if (offset) {
      for (let i = 0; i < this.n; i++) {
        this.px[i] = sample(this.rx, i) + offset.x;
        this.py[i] = sample(this.ry, i) + offset.y;
      }
    }
    this.script = {
      t: 0,
      x: this.px.slice(),
      y: this.py.slice(),
      z: this.pz.slice(),
    };
  }

  /** 가장 말린 상태(왼쪽 가장자리부터 돌돌 말린 두루마리)와 f만큼 펴진 상태의 정점 위치 */
  private rollAt(
    i: number,
    f: number,
    R: number,
    out: { x: number; y: number; z: number },
  ) {
    const x = sample(this.rx, i);
    const l = Math.max(x - f, 0);
    const th = l / R;
    out.x = x - l + R * Math.sin(th);
    out.y = sample(this.ry, i) + l * 0.035; // 말린 쪽이 살짝 처짐
    out.z = R * (1 - Math.cos(th));
  }

  private stepScript(dt: number) {
    const sc = this.script;
    if (!sc) return;
    sc.t += dt;
    const FLY = 0.7; // 말리며 날아오는 시간(초)
    const UNROLL = 0.85; // 펴지며 붙는 시간(초)
    const R = this.w * 0.21; // 말린 정도: 클수록 덜 말림(약 0.7바퀴)
    const ease = (u: number) =>
      u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
    const tmp = { x: 0, y: 0, z: 0 };
    if (sc.t < FLY) {
      // 현재 모양 → 두루마리로 서서히 변하면서 제자리로 이동 (튕김 없이 부드럽게)
      const e = ease(sc.t / FLY);
      for (let i = 0; i < this.n; i++) {
        this.rollAt(i, 0, R, tmp);
        const x = sample(sc.x, i);
        const y = sample(sc.y, i);
        const z = sample(sc.z, i);
        this.px[i] = x + (tmp.x - x) * e;
        this.py[i] = y + (tmp.y - y) * e;
        this.pz[i] = z + (tmp.z - z) * e;
      }
    } else {
      const u = Math.min((sc.t - FLY) / UNROLL, 1);
      const f = ease(u) * this.w;
      for (let i = 0; i < this.n; i++) {
        this.rollAt(i, f, R, tmp);
        this.px[i] = tmp.x;
        this.py[i] = tmp.y;
        this.pz[i] = tmp.z;
      }
      if (u >= 1) {
        // 완전히 펴져 붙음: 제자리, 접착 복원
        for (let i = 0; i < this.n; i++) {
          this.px[i] = this.ox[i] = sample(this.rx, i);
          this.py[i] = this.oy[i] = sample(this.ry, i);
          this.pz[i] = this.oz[i] = 0;
        }
        for (let r = 0; r < this.gluedRows; r++)
          for (let c = 0; c < this.nx; c++) this.glued[r * this.nx + c] = 1;
        this.script = null;
        this.restickMode = false;
      }
    }
  }

  get isHanging() {
    return this.hanging;
  }

  /** 다시 붙이는 스크립트 애니메이션이 진행 중인가 */
  get scripting() {
    return this.script !== null;
  }

  get isDetached() {
    return this.detached;
  }

  /** 매달린 상태에서 안정되었는가 */
  get asleep() {
    return this.hanging && this.sleepT > 0.5;
  }

  get holding() {
    return this.grabIdx >= 0;
  }

  /** 벽에서 얼마나 들렸는가(0~1): 그림자 전환 등에 사용 */
  get lift01() {
    let m = 0;
    for (const z of this.pz) if (z > m) m = z;
    return Math.min(1, m / (this.w * 0.16));
  }

  /** 벽에서 떨어진 상태인가 (시각 전환용) */
  get disturbed() {
    let m = 0;
    for (let i = 0; i < this.n; i++)
      m = Math.max(
        m,
        sample(this.pz, i),
        Math.abs(sample(this.px, i) - sample(this.rx, i)),
        Math.abs(sample(this.py, i) - sample(this.ry, i)),
      );
    return m > 0.4;
  }

  /** 놓은 뒤 완전히 제자리에 붙었는가 */
  get settled() {
    if (this.grabIdx >= 0 || !this.returning || this.script) return false;
    for (let i = 0; i < this.n; i++) {
      if (
        Math.abs(sample(this.px, i) - sample(this.rx, i)) > 0.35 ||
        Math.abs(sample(this.py, i) - sample(this.ry, i)) > 0.35 ||
        sample(this.pz, i) > 0.35
      )
        return false;
    }
    return true;
  }

  step(dt: number) {
    if (this.script) {
      this.stepScript(dt);
      return;
    }
    if (this.asleep) return; // 멈춘 노트는 계산하지 않는다
    const h = dt / SUB;
    for (let s = 0; s < SUB; s++) this.substep(h);
    this.checkRestick(dt);
    if (this.returning) this.tRet += dt;
    if (this.hanging) {
      let v = 0;
      for (let i = 0; i < this.n; i++)
        v = Math.max(
          v,
          Math.abs(sample(this.px, i) - sample(this.ox, i)),
          Math.abs(sample(this.py, i) - sample(this.oy, i)),
          Math.abs(sample(this.pz, i) - sample(this.oz, i)),
        );
      this.fallT += dt;
      this.sleepT = v < 0.35 ? this.sleepT + dt : 0;
      // 매달린 종이의 잔떨림이 남아도 충분히 시간이 지나면 멈춘 것으로 보고 속도를 지운다
      if (this.fallT > 2.4 && this.sleepT <= 0.5) {
        this.sleepT = 0.6;
        for (let i = 0; i < this.n; i++) {
          this.ox[i] = sample(this.px, i);
          this.oy[i] = sample(this.py, i);
          this.oz[i] = sample(this.pz, i);
        }
      }
    }
  }

  private substep(h: number) {
    const { px, py, pz, ox, oy, oz, inv, n } = this;
    const g = GRAVITY * h * h;
    // 잡은 입자는 목표를 부드럽게 따라간다(손이 천천히 당기는 느낌)
    if (this.grabIdx >= 0) {
      const k = 1 - Math.exp(-h * 22);
      const i = this.grabIdx;
      const x = sample(px, i);
      const y = sample(py, i);
      const z = sample(pz, i);
      const dx = (this.tx - x) * k;
      const dy = (this.ty - y) * k;
      const dz = (this.tz - z) * k;
      this.gvx = this.gvx * 0.75 + dx * 0.25;
      this.gvy = this.gvy * 0.75 + dy * 0.25;
      this.gvz = this.gvz * 0.75 + dz * 0.25;
      px[i] = x + dx;
      py[i] = y + dy;
      pz[i] = z + dz;
      ox[i] = sample(px, i);
      oy[i] = sample(py, i);
      oz[i] = sample(pz, i);
    }
    // 적분(Verlet). 떨어진 뒤에는 공기저항을 줄여 놓는 순간의 관성이 이어지게 한다
    const damp = this.detached ? DAMP_FREE : DAMP;
    for (let i = 0; i < n; i++) {
      if (inv[i] === 0) continue;
      const x = sample(px, i);
      const y = sample(py, i);
      const z = sample(pz, i);
      const vx = (x - sample(ox, i)) * damp;
      const vy = (y - sample(oy, i)) * damp;
      const vz = (z - sample(oz, i)) * damp;
      ox[i] = x;
      oy[i] = y;
      oz[i] = z;
      px[i] = x + vx;
      py[i] = y + (vy + g);
      pz[i] = z + vz;
    }
    // 놓은 뒤: 접착이 끌어당기는 힘이 시간이 지나며 커져 천천히 다시 붙는다
    const home = this.returning
      ? Math.min(this.tRet / 0.5, 1) * (this.restickMode ? 0.0075 : 0.0045)
      : 0;
    for (let it = 0; it < ITER; it++) {
      this.project();
      for (let i = 0; i < n; i++) {
        if (inv[i] === 0) continue;
        if (this.glued[i]) {
          // 접착면: 벽의 원래 자리로 당기는 부드러운 스프링
          const x = sample(px, i);
          const y = sample(py, i);
          const z = sample(pz, i);
          px[i] = x + (sample(this.rx, i) - x) * 0.3;
          py[i] = y + (sample(this.ry, i) - y) * 0.3;
          pz[i] = z + (0 - z) * 0.3;
        } else if (home > 0) {
          const x = sample(px, i);
          const y = sample(py, i);
          const z = sample(pz, i);
          px[i] = x + (sample(this.rx, i) - x) * home;
          py[i] = y + (sample(this.ry, i) - y) * home;
          pz[i] = z + (0 - z) * home;
        }
        if (this.detached) {
          pz[i] = sample(pz, i) * 0.996; // 떨어지는 종이는 공기에 눌려 벽 쪽으로 서서히 붙어 내려간다
        } else if (this.hanging && !this.glued[i]) {
          // 매달린 종이는 뜯긴 높이를 유지한다(벽으로 끌려가 평평해지지 않게)
          const z = sample(pz, i);
          pz[i] = z + (sample(this.memZ, i) - z) * 0.02;
        }
        if (sample(pz, i) < 0) {
          pz[i] = 0; // 벽을 뚫지 않는다
          // 벽에 닿은 면은 마찰로 면 방향 속도를 줄인다. 제약을 반복할 때마다 적용되므로 떨어지는 중에는 거의 없어야 벽을 타고 미끄러진다
          const fr = this.detached ? 0.003 : 0.12;
          const x = sample(ox, i);
          const y = sample(oy, i);
          ox[i] = x + (sample(px, i) - x) * fr;
          oy[i] = y + (sample(py, i) - y) * fr;
        }
      }
    }
    this.smooth();
    this.peel(h);
  }

  /** 구김 방지: 자유로운 입자의 깊이(z)를 이웃 평균 쪽으로 살짝 당겨 표면을 매끈하게 */
  private smooth() {
    const { nx, ny, pz, inv, glued } = this;
    for (let r = 1; r < ny - 1; r++) {
      for (let c = 1; c < nx - 1; c++) {
        const i = r * nx + c;
        if (inv[i] === 0 || glued[i]) continue;
        const avg =
          (sample(pz, i - 1) +
            sample(pz, i + 1) +
            sample(pz, i - nx) +
            sample(pz, i + nx)) *
          0.25;
        const z = sample(pz, i);
        pz[i] = z + (avg - z) * (this.detached ? 0.06 : 0.22);
      }
    }
  }

  private project() {
    const { px, py, pz, inv, ca, cb, cr, ck, cbend } = this;
    const bendK = this.detached ? BEND_FREE : 1;
    for (let k = 0; k < this.nc; k++) {
      const a = sample(ca, k);
      const b = sample(cb, k);
      const wa = sample(inv, a);
      const wb = sample(inv, b);
      const ws = wa + wb;
      if (ws === 0) continue;
      const ax = sample(px, a);
      const ay = sample(py, a);
      const az = sample(pz, a);
      const bx = sample(px, b);
      const by = sample(py, b);
      const bz = sample(pz, b);
      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      const diff =
        ((len - sample(cr, k)) / len) * sample(ck, k) * (cbend[k] ? bendK : 1);
      const fa = (wa / ws) * diff;
      const fb = (wb / ws) * diff;
      px[a] = ax + dx * fa;
      py[a] = ay + dy * fa;
      pz[a] = az + dz * fa;
      px[b] = sample(px, b) - dx * fb;
      py[b] = sample(py, b) - dy * fb;
      pz[b] = sample(pz, b) - dz * fb;
    }
  }

  /** 접착 해제 판정: 벽에서 떨어진 정도가 한계를 넘으면 그 입자의 접착이 풀린다 */
  private peel(h: number) {
    const { px, py, pz, rx, ry, glued, thr, nx } = this;
    // 당김의 미달량: 잡은 점이 목표에 닿지 못한 만큼이 종이를 통해 접착면에 걸리는 힘이다.
    // 종이가 늘어나 이 힘을 흡수해 버리면 접착 판정이 힘을 못 보므로 하중에 더해 준다
    const g = this.grabIdx;
    const pullStrain =
      g >= 0
        ? Math.hypot(
            this.tx - sample(px, g),
            this.ty - sample(py, g),
            this.tz - sample(pz, g),
          )
        : 0;
    for (let r = 0; r < this.gluedRows; r++) {
      for (let c = 0; c < nx; c++) {
        const i = r * nx + c;
        if (!glued[i]) continue;
        const inPlane = Math.hypot(
          sample(px, i) - sample(rx, i),
          sample(py, i) - sample(ry, i),
        );
        const load =
          Math.hypot(sample(pz, i), inPlane * (this.hanging ? 0.8 : 0.35)) +
          pullStrain * 0.045; // 매달린 뒤에는 종이 무게(면 방향 하중)가 더 크게 작용해 조금씩 더 떨어진다
        // 균열 전파: 이웃이 이미 풀렸으면 이 입자는 더 약하다
        let open = 0;
        let cnt = 0;
        if (c > 0) {
          cnt++;
          open += glued[i - 1] ? 0 : 1;
        }
        if (c + 1 < nx) {
          cnt++;
          open += glued[i + 1] ? 0 : 1;
        }
        if (r > 0) {
          cnt++;
          open += glued[i - nx] ? 0 : 1;
        }
        if (r + 1 < this.gluedRows) {
          cnt++;
          open += glued[i + nx] ? 0 : 1;
        }
        const limit = sample(thr, i) * (1 - 0.5 * (open / Math.max(cnt, 1)));
        if (load > limit) {
          glued[i] = 0;
          this.cool[i] = 0.35;
        }
      }
    }
    void h;
    // 매달려 있던 노트의 접착이 마지막까지 풀리면 떨어진다
    if (this.hanging && this.releasedFraction() >= 1) this.detach();
  }

  /** 풀린 접착 입자가 제자리로 돌아와 벽에 닿으면 다시 붙는다 */
  private checkRestick(dt: number) {
    // 매달려 있던 노트의 접착이 모두 다시 붙었으면 평소 상태로 돌아간다
    if (this.hanging && this.releasedFraction() === 0) {
      this.restoreRest();
      this.hanging = false;
      this.returning = true;
      this.tRet = 0;
    }
    const { px, py, pz, ox, oy, rx, ry, glued, cool, nx } = this;
    const tol = this.returning ? 4 : 2.2;
    for (let r = 0; r < this.gluedRows; r++) {
      for (let c = 0; c < nx; c++) {
        const i = r * nx + c;
        if (glued[i]) continue;
        cool[i] = sample(cool, i) - dt;
        if (sample(cool, i) > 0 || i === this.grabIdx) continue;
        const x = sample(px, i);
        const y = sample(py, i);
        const near =
          Math.hypot(x - sample(rx, i), y - sample(ry, i)) < tol &&
          sample(pz, i) < tol * 0.7;
        const slow = Math.hypot(x - sample(ox, i), y - sample(oy, i)) < 0.6;
        if (near && slow) glued[i] = 1;
      }
    }
  }

  /** 렌더러용 정점 배열 채우기: [x,y,z, nx,ny,nz, u,v] × n */
  fill(out: Float32Array) {
    const { nx, ny, px, py, pz } = this;
    for (let r = 0; r < ny; r++) {
      for (let c = 0; c < nx; c++) {
        const i = r * nx + c;
        const cl = c > 0 ? i - 1 : i;
        const cr2 = c + 1 < nx ? i + 1 : i;
        const ru = r > 0 ? i - nx : i;
        const rd = r + 1 < ny ? i + nx : i;
        const ux = sample(px, cr2) - sample(px, cl);
        const uy = sample(py, cr2) - sample(py, cl);
        const uz = sample(pz, cr2) - sample(pz, cl);
        const vx = sample(px, rd) - sample(px, ru);
        const vy = sample(py, rd) - sample(py, ru);
        const vz = sample(pz, rd) - sample(pz, ru);
        let nxn = uy * vz - uz * vy;
        let nyn = uz * vx - ux * vz;
        let nzn = ux * vy - uy * vx;
        const l = Math.sqrt(nxn * nxn + nyn * nyn + nzn * nzn) || 1;
        nxn /= l;
        nyn /= l;
        nzn /= l;
        const o = i * 8;
        out[o] = sample(px, i);
        out[o + 1] = sample(py, i);
        out[o + 2] = sample(pz, i);
        out[o + 3] = nxn;
        out[o + 4] = nyn;
        out[o + 5] = nzn;
        out[o + 6] = c / (nx - 1);
        out[o + 7] = 1 - r / (ny - 1);
      }
    }
  }
}
