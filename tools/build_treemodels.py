#!/usr/bin/env python3
"""Poly Haven(CC0) 실제 수목 3D 모델 -> 태블릿용 저폴리 인스턴싱 모델(js/treemodels.js)

사용:
  python -I tools/build_treemodels.py --fetch <srcdir>      # 원본 내려받기(api.polyhaven.com, dl.polyhaven.org)
  python -I tools/build_treemodels.py <srcdir> <out.js> [key...] [--allow-missing]   # 변환(약 2분)
  (pine_tree_01.bin 949MB, pine_sapling_medium.bin 263MB 는 커서 저장소에 넣지 않았다 → --fetch 로 다시 받는다)
  TREEMODELS_DEBUG=<dir> 를 주면 구운 아틀라스 PNG를 그 폴더에 남긴다.
필요: numpy, pillow, scipy, fast-simplification

원본은 잎 한 장 한 장이 따로 모델링된 수백만 삼각형 모델이다. 변환은
 1) 줄기·굵은 가지: 실제 메시를 QEM 단순화(fast-simplification)해서 그대로 쓴다.
 2) 잎: 잎(섬)들을 공간 군집(k-means)으로 묶고, 대표 군집 16개를 원본 잎 텍스처+알파로
    정사영 래스터해 512² 아틀라스 한 장으로 굽는다. 모든 군집은 자기 PCA 평면에 놓인 카드(사각형)
    1~2장이 되어 아틀라스의 닮은 칸을 쓴다. 즉 수관의 실제 형태(가지 위치·층·비대칭)가 보존된다.
 3) 위치는 Int16, UV는 Uint16, 색인은 Uint16으로 양자화해 base64로 담는다.
"""
import sys, os, json, re, io, base64, math
import numpy as np

UA = {'User-Agent': 'school-map-builder/0.1'}

# key, asset, node, kind, 예산(bark, leaf 삼각형), 그 밖의 조정값
#  twig: 이 지름(m)보다 가는 가지는 메시에서 빼고 잎 카드 그림 속에 굽는다
#  atlas: 같은 이름이면 잎 아틀라스를 공유(첫 모델에서 굽는다)
GB = (0.30, 0.43, 0.18, 0.7)      # 활엽수 잎 목표 평균색(sRGB)과 적용 강도
GC = (0.22, 0.35, 0.19, 0.7)      # 침엽수
MODELS = [
    dict(key='broad_a', asset='island_tree_01', node='island_tree_01_LOD0', kind='broadleaf', bark=1400, leaf=3200,
         barktex='island_tree_01_diff_1k.jpg', atlas='island', grade=GB, leafscale=1.5),
    dict(key='broad_b', asset='island_tree_02', node='island_tree_02_LOD0', kind='broadleaf', bark=1300, leaf=3200,
         barktex='island_tree_02_diff_1k.jpg', atlas='island', grade=GB, leafscale=1.5),
    dict(key='sapling_a', asset='tree_small_02', node='tree_small_02_LOD0', kind='sapling', bark=1000, leaf=2800,
         barktex='tree_small_02_diff_1k.jpg', atlas='small02', grade=GB, leafscale=1.5),
    dict(key='pine_a', asset='pine_tree_01', node='pine_tree_01_b_LOD0', kind='conifer', bark=1400, leaf=3200,
         barktex='pine_tree_01_bark_diff_1k.jpg', atlas='pine', grade=GC, leafscale=1.25, thicken=1.0),
    dict(key='pine_b', asset='pine_tree_01', node='pine_tree_01_c_LOD0', kind='conifer', bark=1400, leaf=3200,
         barktex='pine_tree_01_bark_diff_1k.jpg', atlas='pine', grade=GC, leafscale=1.25, thicken=1.0),
    dict(key='pine_c', asset='pine_sapling_medium', node='pine_sapling_medium_c_LOD0', kind='conifer', bark=1100, leaf=3000,
         barktex='pine_sapling_medium_bark_diff_1k.jpg', atlas='pine_s', grade=GC, leafscale=1.25, thicken=1.0),
    dict(key='fir_a', asset='fir_sapling_medium', node='fir_sapling_medium_b_LOD0', kind='conifer', bark=900, leaf=3000,
         barktex='fir_sapling_medium_branches_diff_1k.jpg', atlas='fir', grade=GC, leafscale=1.25, thicken=1.0),
    dict(key='shrub_a', asset='searsia_burchellii', node='searsia_burchellii_small_LOD0', kind='shrub', bark=140, leaf=740,
         barktex=None, atlas='burch', grade=GB, leafscale=1.4, grow=1.3),
    dict(key='shrub_b', asset='searsia_lucida', node='searsia_lucida_c_LOD0', kind='shrub', bark=140, leaf=740,
         barktex=None, atlas='searsia', grade=GB, leafscale=1.4, grow=1.3),
    dict(key='shrub_c', asset='wild_rooibos_bush', node='wild_rooibos_bush_a', kind='shrub', bark=0, leaf=800,
         barktex=None, atlas='rooibos', grade=GB, leafscale=1.3, grow=1.2),
    dict(key='bush_a', asset='searsia_burchellii', node='searsia_burchellii_large_LOD0', kind='shrub', bark=300, leaf=1200,
         barktex=None, atlas='burch', grade=GB, leafscale=1.4, grow=1.25),
]
ASSETS = sorted({m['asset'] for m in MODELS})

# ───────────────────────── 내려받기 ─────────────────────────
def fetch(dst, assets):
    import urllib.request
    def get(url):
        return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180)
    for asset in assets:
        d = os.path.join(dst, asset); os.makedirs(d, exist_ok=True)
        files = json.load(get('https://api.polyhaven.com/files/' + asset))
        info = json.load(get('https://api.polyhaven.com/info/' + asset))
        g = files['gltf']['1k']['gltf']
        todo = [(asset + '.gltf', g['url'], g['size'])]
        for rel, v in g['include'].items():
            if rel.endswith('.bin') or re.search(r'_diff_', rel, re.I):
                todo.append((rel, v['url'], v['size']))
        for k, v in files.items():           # 알파 맵은 gltf 묶음에 없고 따로 있다
            if re.search(r'alpha$', k, re.I) and '1k' in v and 'png' in v['1k']:
                u = v['1k']['png']; todo.append(('textures/' + u['url'].rsplit('/', 1)[1], u['url'], u['size']))
        for rel, url, size in todo:
            p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
            if os.path.exists(p) and os.path.getsize(p) == size: continue
            print('get', rel, size, flush=True)
            with get(url) as r, open(p + '.part', 'wb') as f:
                while True:
                    b = r.read(1 << 20)
                    if not b: break
                    f.write(b)
            os.replace(p + '.part', p)
        json.dump({'id': asset, 'name': info.get('name'), 'authors': info.get('authors'), 'license': 'CC0 1.0 (Poly Haven)',
                   'url': 'https://polyhaven.com/a/' + asset, 'polycount': info.get('polycount'),
                   'files': [t[1] for t in todo]}, open(os.path.join(d, 'SOURCE.json'), 'w'), indent=1, ensure_ascii=False)

# ───────────────────────── glTF 읽기 ─────────────────────────
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

class GLTF:
    def __init__(self, d, a):
        self.dir = os.path.join(d, a); self.g = json.load(open(os.path.join(self.dir, a + '.gltf')))
        self.bufs = [np.memmap(os.path.join(self.dir, b['uri']), dtype=np.uint8, mode='r') for b in self.g['buffers']]
        self._tex = {}
    def acc(self, i):
        a = self.g['accessors'][i]; bv = self.g['bufferViews'][a['bufferView']]
        dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0)
        buf = self.bufs[bv['buffer']]
        if st and st != dt.itemsize * n:
            raw = np.lib.stride_tricks.as_strided(buf[off:], shape=(a['count'], dt.itemsize * n), strides=(st, 1))
            arr = np.ascontiguousarray(raw).view(dt).reshape(a['count'], n)
        else:
            arr = np.frombuffer(buf, dtype=dt, count=a['count'] * n, offset=off).reshape(a['count'], n)
        if a.get('normalized'): arr = arr.astype(np.float32) / np.iinfo(dt).max
        return arr
    def prims(self, nodename):
        n = next(x for x in self.g['nodes'] if x.get('name') == nodename and 'mesh' in x)
        R = None
        if n.get('rotation'):
            x, y, z, w = n['rotation']
            R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                          [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]], np.float32)
        S = np.array(n.get('scale', [1, 1, 1]), np.float32); out = []
        for p in self.g['meshes'][n['mesh']]['primitives']:
            m = self.g['materials'][p['material']]
            pos = np.array(self.acc(p['attributes']['POSITION']), np.float32) * S
            if R is not None: pos = pos @ R.T
            uv = np.array(self.acc(p['attributes']['TEXCOORD_0']), np.float32) if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(pos), 2), np.float32)
            idx = np.array(self.acc(p['indices']), np.uint32).reshape(-1, 3)
            ti = m.get('pbrMetallicRoughness', {}).get('baseColorTexture', {}).get('index')
            img = self.g['images'][self.g['textures'][ti]['source']]['uri'] if ti is not None else None
            out.append(dict(mat=m['name'], pos=pos, uv=uv, idx=idx, img=img))
        return out
    def tex(self, uri):
        """-> (rgb float HxWx3 0..1, alpha HxW 0..1 or None)"""
        from PIL import Image
        if uri in self._tex: return self._tex[uri]
        rgb = np.asarray(Image.open(os.path.join(self.dir, uri)).convert('RGB'), np.float32) / 255
        ap = os.path.join(self.dir, re.sub(r'_diff_', '_alpha_', uri).rsplit('.', 1)[0] + '.png'); al = None
        if os.path.exists(ap):
            im = Image.open(ap)
            if im.mode.startswith('I'): al = np.asarray(im, np.float32); al = al / max(al.max(), 1)
            else: al = np.asarray(im.convert('RGB'), np.float32)[..., 0] / 255
            if al.shape != rgb.shape[:2]:
                al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).resize(rgb.shape[1::-1]), np.float32) / 255
        self._tex[uri] = (rgb, al); return self._tex[uri]

def islands(nv, idx):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([idx[:, [0, 1]], idx[:, [1, 2]]])
    g = coo_matrix((np.ones(len(e), np.int8), (e[:, 0], e[:, 1])), shape=(nv, nv))
    return connected_components(g, directed=False)

def weld(pos, tol=2e-4):
    q = np.round(pos / tol).astype(np.int64)
    key = (q[:, 0] + 2000000) * 4000003 * 4000003 + (q[:, 1] + 2000000) * 4000003 + (q[:, 2] + 2000000)
    _, first, inv = np.unique(key, return_index=True, return_inverse=True)
    return first, inv.reshape(-1)

def tri_area(p, idx):
    return 0.5 * np.linalg.norm(np.cross(p[idx[:, 1]] - p[idx[:, 0]], p[idx[:, 2]] - p[idx[:, 0]]), axis=1)

# ───────────────────────── 줄기 ─────────────────────────
def grid_decimate(P, I, t):
    lo, hi = 1e-3, float(np.linalg.norm(P.max(0) - P.min(0))); best = None
    for _ in range(18):
        c = math.sqrt(lo * hi); q = np.floor(P / c).astype(np.int64)
        u, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.reshape(-1); J = inv[I]
        J = J[(J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])]
        if len(J): _, k = np.unique(np.sort(J, 1), axis=0, return_index=True); J = J[np.sort(k)]
        if len(J) > t: lo = c
        else:
            hi = c
            if len(J) >= 4:
                s = np.zeros((len(u), 3)); np.add.at(s, inv, P); n = np.bincount(inv, minlength=len(u))
                best = ((s / n[:, None]).astype(np.float32), J)
    return best

def build_bark(wood, budget, rng, log):
    """wood: [(pos, idx)] 불투명 재질들. -> (verts, tris) 단순화 결과, dropped: [(pos,idx)] 버린 잔가지(카드 굽기용)"""
    import fast_simplification
    P = []; I = []; o = 0
    for pos, idx in wood:
        P.append(pos); I.append(idx + o); o += len(pos)
    P = np.concatenate(P); I = np.concatenate(I)
    first, inv = weld(P); P = P[first]; I = inv[I]
    I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
    _, uq = np.unique(np.sort(I, 1), axis=0, return_index=True); I = I[np.sort(uq)]   # 겹쳐 있는 중복 면 제거
    nc, lab = islands(len(P), I); tl = lab[I[:, 0]]
    area = np.bincount(tl, tri_area(P, I), nc)
    mn = np.full((nc, 3), 1e9, np.float32); mx = np.full((nc, 3), -1e9, np.float32)
    np.minimum.at(mn, lab, P); np.maximum.at(mx, lab, P)
    diag = np.linalg.norm(mx - mn, axis=1)
    rad = area / (2 * math.pi * np.maximum(diag, 1e-4))          # 관으로 봤을 때 평균 반지름
    cnt = np.bincount(tl, minlength=nc)
    H = float(P[:, 1].max())
    # 후보: 충분히 굵고 긴 가지만. 넓은 것부터 예산을 나눠 준다.
    order = np.argsort(-area); keep = []
    for i in order:
        if rad[i] < max(0.006, 0.0012 * H) or diag[i] < 0.05 * H: continue
        keep.append(i)
    keep = keep[:60]
    if not keep: return None, None, (P, I), len(I)
    w = area[keep] ** 0.75
    while True:
        tgt = np.maximum(12, np.floor(budget * w / w.sum())).astype(int)
        tgt = np.minimum(tgt, cnt[keep])
        if tgt.sum() <= budget or len(keep) == 1: break
        keep = keep[:-1]; w = w[:-1]
    spare = budget - tgt.sum()                                       # 남는 예산은 가장 큰 줄기에
    tgt[0] = min(cnt[keep[0]], tgt[0] + spare)
    V = []; T = []; o = 0; kept = np.zeros(nc, bool)
    for i, t in zip(keep, tgt):
        m = tl == i; sub = I[m]; u, ri = np.unique(sub, return_inverse=True); sp = P[u]; si = ri.reshape(-1, 3)
        if len(si) > t:
            best = None
            for agg in (5, 7, 9):                                    # 목표에 못 미치면 더 공격적으로
                try:
                    sp2, si2 = fast_simplification.simplify(sp.astype(np.float32), si.astype(np.int32), target_count=int(t), agg=agg)
                except Exception as e:
                    log('  simplify fail', e); break
                si2 = np.asarray(si2).reshape(-1, 3)
                if len(si2) >= 4 and (best is None or len(si2) < len(best[1])): best = (np.asarray(sp2, np.float32), si2)
                if best is not None and len(best[1]) <= t * 1.1 + 4: break
            if best is None or len(best[1]) > t * 1.25 + 8:           # QEM이 막히는 비다양체 조각 → 격자 군집 단순화로 마무리
                bp, bi = best if best is not None else (sp, si)
                best = grid_decimate(bp, bi, int(t))
                if best is None: continue
            sp, si = best
        kept[i] = True; V.append(sp); T.append(si + o); o += len(sp)
    dm = ~kept[tl]
    dropped = (P, I[dm])
    V = np.concatenate(V); T = np.concatenate(T).astype(np.int64)
    log(f'  bark: islands {nc} kept {int(kept.sum())}, tris {len(I)} -> {len(T)}')
    return V, T, dropped, len(I)

def bark_attrs(V, T, tile, tint=None):
    """매끈한 법선 + 상자 투영 UV(주 법선 축에 따라 꼭짓점 분리) + 밑동 쪽이 살짝 어두운 색"""
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    vn = np.zeros_like(V);
    for k in range(3): np.add.at(vn, T[:, k], fn)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
    ax = np.argmax(np.abs(fn) * np.array([1, 0.6, 1]), axis=1)       # 줄기는 대부분 옆면 → x/z 투영 우선
    key = T * 3 + ax[:, None]; u, inv = np.unique(key, return_inverse=True)
    vi = u // 3; a = u % 3; P = V[vi]; N = vn[vi]
    uv = np.where((a == 0)[:, None], P[:, [2, 1]], np.where((a == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]])) / tile
    H = V[:, 1].max()
    col = np.clip(0.80 + 0.20 * np.clip(P[:, 1] / (0.25 * H), 0, 1), 0, 1)
    col = np.repeat(col[:, None], 3, 1)
    if tint is not None: col = col * np.asarray(tint)[None, :]
    return P, N, uv.astype(np.float32), col, inv.reshape(-1, 3)

# ───────────────────────── 잎 군집 ─────────────────────────
def kmeans(pts, K, rng, it=8):
    from scipy.spatial import cKDTree
    K = max(1, min(K, len(pts)))
    lab = np.zeros(len(pts), np.int64); groups = [np.arange(len(pts))]
    while len(groups) < K:                                           # k-d 이등분으로 초기화
        groups.sort(key=len); g = groups.pop()
        if len(g) < 2: groups.insert(0, g); break
        p = pts[g]; a = np.argmax(p.max(0) - p.min(0)); o = np.argsort(p[:, a]); h = len(g) // 2
        groups += [g[o[:h]], g[o[h:]]]
    cen = np.array([pts[g].mean(0) for g in groups])
    for _ in range(it):
        lab = cKDTree(cen).query(pts)[1]
        s = np.zeros((len(cen), 3)); np.add.at(s, lab, pts); c = np.bincount(lab, minlength=len(cen))
        ok = c > 0; cen = (s[ok] / c[ok, None])
    lab = cKDTree(cen).query(pts)[1]
    return lab, len(cen)

def build_leaf(G, fol, dropped_wood, woodimg, budget, crown_c, rng, log, grow, atlas, leafscale=1.0, twigs=False, cells=4, cell_px=128):
    """fol: 잎 재질 prim 목록. -> cards dict, atlas 이미지"""
    # 섬(잎 한 장/잔가지 하나) 단위 중심
    TP = []; TU = []; TM = []; TL = []; cents = []; lo = 0
    for mi, pr in enumerate(fol):
        pos, uv, idx = pr['pos'], pr['uv'], pr['idx']
        nc, lab = islands(len(pos), idx)
        s = np.zeros((nc, 3)); np.add.at(s, lab, pos); c = np.bincount(lab, minlength=nc)
        cents.append(s / c[:, None]); TL.append(lab[idx[:, 0]] + lo); lo += nc
        TP.append(pos[idx]); TU.append(uv[idx]); TM.append(np.full(len(idx), mi, np.int32))
    TC = cents_of = None
    TP = np.concatenate(TP); TU = np.concatenate(TU); TM = np.concatenate(TM); TL = np.concatenate(TL); cents = np.concatenate(cents)
    TC = cents[TL].astype(np.float32)                              # 삼각형이 속한 섬(잎)의 중심
    ntri = len(TP)
    icount = np.bincount(TL, minlength=len(cents))
    def cluster(K):
        lab, K = kmeans(cents, K, rng); tl = lab[TL]
        # 군집별 PCA (삼각형 꼭짓점 기준)
        pts = TP.reshape(-1, 3); pl = np.repeat(tl, 3)
        n = np.bincount(pl, minlength=K).astype(np.float64); n[n == 0] = 1
        mu = np.zeros((K, 3)); np.add.at(mu, pl, pts); mu /= n[:, None]
        d = pts - mu[pl]; cov = np.zeros((K, 3, 3))
        np.add.at(cov, pl, d[:, :, None] * d[:, None, :]); cov /= n[:, None, None]
        w, v = np.linalg.eigh(cov)                                   # 오름차순
        A = v[:, :, 2]; B = v[:, :, 1]; N = v[:, :, 0]
        # 거의 공 모양이면 법선을 바깥쪽으로 돌린다(옆에서 봤을 때 카드가 서 보이지 않게)
        out = mu - crown_c; out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6)
        blob = np.sqrt(np.maximum(w[:, 0], 0) / np.maximum(w[:, 1], 1e-12))
        iso = np.sqrt(np.maximum(w[:, 1], 0) / np.maximum(w[:, 2], 1e-12)) > 0.75
        for k in np.nonzero(iso & (blob > 0.7))[0]:
            nn = out[k]; a = np.cross(nn, [0, 1, 0]);
            if np.linalg.norm(a) < 0.2: a = np.cross(nn, [1, 0, 0])
            a /= np.linalg.norm(a); A[k] = a; B[k] = np.cross(nn, a); N[k] = nn
        s = np.sign(np.einsum('ij,ij->i', N, out)); s[s == 0] = 1; N *= s[:, None]
        B = np.cross(N, A)
        ext = np.zeros((K, 3))
        for j, ax in enumerate((A, B, N)):
            pr = np.abs(np.einsum('ij,ij->i', d, ax[pl])); np.maximum.at(ext[:, j], pl, pr)
        return tl, K, mu, A, B, N, ext, blob
    K0 = max(4, int(budget / 2 / 1.4))
    tl, K, mu, A, B, N, ext, blob = cluster(K0)
    cross = (ext[:, 2] / np.maximum(ext[:, 1], 1e-6)) > 0.5
    K1 = max(4, int(budget / 2 / (1 + cross.mean())))
    if abs(K1 - K) > 0.05 * K:
        tl, K, mu, A, B, N, ext, blob = cluster(K1)
        cross = (ext[:, 2] / np.maximum(ext[:, 1], 1e-6)) > 0.5
    while K + cross.sum() > budget // 2:                             # 예산 맞추기: 가장 납작한 교차 카드부터 뺀다
        cand = np.nonzero(cross)[0]; cross[cand[np.argmin(ext[cand, 2] / ext[cand, 1])]] = False
    ext = np.maximum(ext, 1e-3)
    ha, hb, hc = ext[:, 0] * 1.03, ext[:, 1] * 1.03, ext[:, 2] * 1.03
    tcount = np.bincount(tl, minlength=K)

    # ── 아틀라스 굽기 ──
    M = cells * cells
    if atlas.get('img') is None:
        S = cell_px * 4; pad = 3 * 4                                  # 4배 초표본, 칸 가장자리 여백
        good = np.nonzero(tcount >= np.percentile(tcount, 45))[0]
        ar = np.log(ha[good] * hb[good]); o = good[np.argsort(ar)]
        reps = o[np.linspace(len(o) * 0.12, len(o) * 0.95, M).astype(int).clip(0, len(o) - 1)]
        img = np.zeros((cells * cell_px, cells * cell_px, 4), np.float32)
        wp, wi = dropped_wood if dropped_wood is not None else (np.zeros((0, 3), np.float32), np.zeros((0, 3), np.int64))
        wtp = wp[wi] if len(wi) else np.zeros((0, 3, 3), np.float32)
        wcen = wtp.mean(1) if len(wtp) else np.zeros((0, 3))
        wrgb = None
        if woodimg is not None:
            wrgb = G.tex(woodimg)[0].reshape(-1, 3).mean(0) * 0.9
        for ci, k in enumerate(reps):
            col = np.zeros((S, S, 3), np.float32); alp = np.zeros((S, S), np.float32)
            m = tl == k
            tpm = TP[m]
            if leafscale != 1.0: tpm = TC[m][:, None, :] + (tpm - TC[m][:, None, :]) * leafscale   # 잎을 제 중심에서 키워 카드가 성기지 않게
            parts = [(tpm, TU[m], TM[m])]
            if twigs and len(wcen) and wrgb is not None:
                d = wcen - mu[k]
                wm = (np.abs(d @ A[k]) < ha[k]) & (np.abs(d @ B[k]) < hb[k]) & (np.abs(d @ N[k]) < hc[k] * 1.2)
                if wm.any(): parts.append((wtp[wm], None, None))
            XS = []; YS = []; ZS = []; CS = []
            for tp, tu, tm in parts:
                e1 = tp[:, 1] - tp[:, 0]; e2 = tp[:, 2] - tp[:, 0]
                # 투영 면적(픽셀) × 밀도
                x1 = np.stack([e1 @ A[k], e1 @ B[k]], 1); x2 = np.stack([e2 @ A[k], e2 @ B[k]], 1)
                apx = 0.5 * np.abs(x1[:, 0] * x2[:, 1] - x1[:, 1] * x2[:, 0]) * (S / (2 * ha[k])) * (S / (2 * hb[k]))
                ns = np.ceil(apx * 3.0).astype(np.int64) + 1
                if tu is None: ns = np.minimum(ns, 4000)
                ti = np.repeat(np.arange(len(tp)), ns)
                r1 = rng.random(len(ti), dtype=np.float32); r2 = rng.random(len(ti), dtype=np.float32)
                fl = r1 + r2 > 1; r1[fl] = 1 - r1[fl]; r2[fl] = 1 - r2[fl]
                p = tp[ti, 0] + e1[ti] * r1[:, None] + e2[ti] * r2[:, None] - mu[k]
                if tu is not None:
                    uv = tu[ti, 0] + (tu[ti, 1] - tu[ti, 0]) * r1[:, None] + (tu[ti, 2] - tu[ti, 0]) * r2[:, None]
                    c = np.zeros((len(ti), 3), np.float32); a = np.ones(len(ti), np.float32); mm = tm[ti]
                    for mi in np.unique(mm):
                        rgb, al = G.tex(fol[mi]['img']); h, w = rgb.shape[:2]; s = mm == mi
                        px = np.clip((uv[s, 0] % 1.0) * w, 0, w - 1).astype(np.int32); py = np.clip((uv[s, 1] % 1.0) * h, 0, h - 1).astype(np.int32)
                        c[s] = rgb[py, px]
                        if al is not None: a[s] = al[py, px]
                    ok = a > 0.5; p = p[ok]; c = c[ok]
                else:
                    c = np.tile(wrgb.astype(np.float32), (len(p), 1))
                XS.append(p @ A[k]); YS.append(p @ B[k]); ZS.append(p @ N[k]); CS.append(c)
            X = np.concatenate(XS); Y = np.concatenate(YS); Z = np.concatenate(ZS); C = np.concatenate(CS)
            px = (pad + (X / ha[k] * 0.5 + 0.5) * (S - 2 * pad)).astype(np.int32)
            py = (pad + (0.5 - Y / hb[k] * 0.5) * (S - 2 * pad)).astype(np.int32)
            ok = (px >= 0) & (px < S) & (py >= 0) & (py < S); px, py, Z, C = px[ok], py[ok], Z[ok], C[ok]
            zn = np.clip((Z / hc[k]) * 0.5 + 0.5, 0, 1)
            C = C * (0.68 + 0.32 * zn[:, None] ** 0.8)                # 안쪽 잎은 어둡게(구운 깊이 음영)
            o = np.argsort(Z, kind='stable'); col[py[o], px[o]] = C[o]; alp[py[o], px[o]] = 1
            # 표본 사이 구멍 메우기(3×3 닫기)
            from scipy import ndimage
            filled = ndimage.binary_closing(alp > 0, np.ones((3, 3), bool))
            hole = filled & (alp == 0)
            if hole.any():
                idxs = ndimage.distance_transform_edt(alp == 0, return_distances=False, return_indices=True)
                col[hole] = col[idxs[0][hole], idxs[1][hole]]; alp[hole] = 1
            cs = (col * alp[..., None]).reshape(cell_px, 4, cell_px, 4, 3).sum((1, 3)); as_ = alp.reshape(cell_px, 4, cell_px, 4).sum((1, 3))
            cc = cs / np.maximum(as_[..., None], 1e-6); aa = as_ / 16
            y0 = (ci // cells) * cell_px; x0 = (ci % cells) * cell_px
            img[y0:y0 + cell_px, x0:x0 + cell_px, :3] = cc; img[y0:y0 + cell_px, x0:x0 + cell_px, 3] = aa
        atlas['img'] = img; atlas['rep'] = np.stack([ha[reps], hb[reps]], 1)
        log(f'  atlas baked from {M} clusters (card half-size {ha[reps].min():.2f}..{ha[reps].max():.2f} m)')
    rep = atlas['rep']
    # ── 카드 ──
    C = [];
    cy0, cy1 = TP[..., 1].min(), TP[..., 1].max()
    rr = np.linalg.norm((mu - crown_c) / np.maximum(np.abs(TP.reshape(-1, 3) - crown_c).max(0), 1e-6), axis=1)
    def pick(a, b):
        # 닮은 칸을 고르고, 그림이 한쪽으로 늘어나 번져 보이지 않게 카드 비율을 칸 비율 쪽으로 맞춘다(넓이는 유지)
        d = np.abs(np.log(a / rep[:, 0])) + np.abs(np.log(b / rep[:, 1]))
        c = int(rng.choice(np.argsort(d)[:4]))
        asp = (rep[c, 0] / rep[c, 1]) ** 0.75 * (a / b) ** 0.25; ar = a * b
        return c, math.sqrt(ar * asp), math.sqrt(ar / asp)
    for k in range(K):
        if tcount[k] == 0: continue
        shade = np.clip(0.80 + 0.2 * min(1.0, rr[k] / 0.75) + (rng.random() - 0.5) * 0.10, 0.74, 1.0)
        c, a2, b2 = pick(ha[k], hb[k])
        C.append((mu[k], A[k] * a2 * grow, B[k] * b2 * grow, c, shade, int(rng.integers(0, 4))))
        if cross[k]:
            h2 = max(hc[k], 0.75 * hb[k])
            c, a2, b2 = pick(ha[k], h2)
            C.append((mu[k], A[k] * a2 * grow, N[k] * b2 * grow, c, shade * 0.97, int(rng.integers(0, 4))))
    log(f'  leaf: tris {ntri} islands {len(cents)} -> clusters {K}, cards {len(C)} ({2 * len(C)} tris)')
    return C, ntri

def finish_atlas(img, q=82, grade=None, thicken=0.5):
    """알파 다듬기 + 투명 영역으로 색 번지기(alphaTest 가장자리 검은 테 방지) -> webp bytes"""
    from PIL import Image
    from scipy import ndimage
    a = np.clip((img[..., 3] - 0.12) * 1.7, 0, 1)
    # 밉맵에서 가는 잎·바늘잎이 alphaTest에 잘려 사라지지 않게 알파를 1픽셀쯤 살찌운다
    a = a * (1 - thicken) + ndimage.maximum_filter(a, size=3) * thicken
    rgb = img[..., :3].copy(); known = img[..., 3] > 0.05
    if grade is not None and known.any():                           # 평균색을 목표색 쪽으로(곱셈 이득) — 종 고유의 얼룩은 유지
        tgt, amt = np.array(grade[:3], np.float32), grade[3]
        lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
        srg = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
        L = lin(rgb); mean = L[img[..., 3] > 0.5].mean(0); gain = (lin(tgt) / np.maximum(mean, 1e-4)) ** amt
        rgb = srg(np.clip(L * gain, 0, 1)).astype(np.float32)
    if known.any():
        idxs = ndimage.distance_transform_edt(~known, return_distances=False, return_indices=True)
        rgb = rgb[idxs[0], idxs[1]]
        far = ndimage.distance_transform_edt(~known) > 10
        mean = rgb[known].mean(0); bl = ndimage.gaussian_filter(rgb, (3, 3, 0))
        rgb = np.where(known[..., None], rgb, bl); rgb[far] = rgb[far] * 0.3 + mean * 0.7
    out = np.dstack([np.clip(rgb, 0, 1), a]); im = Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, exact=True); return b.getvalue(), im

def bark_tile(G, uri, size=256):
    """모델의 줄기 텍스처 한가운데를 잘라 이음매 없는 타일로"""
    from PIL import Image
    im = Image.open(os.path.join(G.dir, 'textures', uri)).convert('RGB'); w, h = im.size
    c = np.asarray(im.crop((w // 4, h // 4, w // 4 + w // 2, h // 4 + h // 2)).resize((size, size), Image.LANCZOS), np.float32)
    # 반 칸 민 사본과 가장자리 가중 혼합 → 사방 이음매 제거
    sh = np.roll(c, (size // 2, size // 2), (0, 1))
    t = np.abs(np.linspace(-1, 1, size, endpoint=False)); wgt = np.clip((np.maximum(t[:, None], t[None, :]) - 0.55) / 0.35, 0, 1)[..., None]
    out = c * (1 - wgt) + sh * wgt
    b = io.BytesIO(); Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(b, 'JPEG', quality=80); return b.getvalue()

# ───────────────────────── 한 모델 ─────────────────────────
def build(src, cfg, atlases, log):
    rng = np.random.default_rng(sum(map(ord, cfg['key'])))            # 모델마다 고정 씨앗 → 재실행해도 같은 결과
    G = GLTF(src, cfg['asset']); prims = G.prims(cfg['node'])
    fol = []; wood = []
    for p in prims:
        hasA = p['img'] and G.tex(p['img'])[1] is not None
        isleaf = bool(re.search(r'lea(f|ves)|twig|needle', p['mat'])) and hasA
        if cfg.get('leafmats'): isleaf = p['mat'] in cfg['leafmats']
        if not any(o['img'] and re.search(r'lea(f|ves)|twig', o['mat']) for o in prims): isleaf = bool(hasA)   # 재질이 하나뿐인 관목
        if 'dead' in p['mat'] and cfg.get('nodead', True): continue
        (fol if isleaf else wood).append(p)
    log(cfg['key'], cfg['asset'], cfg['node'], 'leaf mats', [p['mat'] for p in fol], 'wood mats', [p['mat'] for p in wood])
    allp = np.concatenate([p['pos'] for p in prims])
    # 밑동 중심을 원점으로
    base = np.concatenate([p['pos'] for p in (wood or fol)]); H0 = allp[:, 1].max()
    low = base[base[:, 1] < max(0.04 * H0, base[:, 1].min() + 0.03)]
    off = np.array([low[:, 0].mean(), 0, low[:, 2].mean()], np.float32)
    for p in prims: p['pos'] = p['pos'] - off
    fp = np.concatenate([p['pos'] for p in fol])
    cy0, cy1 = np.percentile(fp[:, 1], 1), fp[:, 1].max()
    crown_c = np.array([fp[:, 0].mean(), cy0 + 0.42 * (cy1 - cy0), fp[:, 2].mean()])
    out = dict(key=cfg['key'], kind=cfg['kind'], source=cfg['asset'], node=cfg['node'], center=crown_c)
    dropped = None; out['bark'] = None; out['bark_src'] = 0
    if wood and cfg['bark'] > 0:
        V, T, dropped, n0 = build_bark([(p['pos'], p['idx']) for p in wood], cfg['bark'], rng, log)
        tile = cfg.get('tile', 1.0 if H0 > 4 else 0.5)
        tint = None
        if not cfg.get('barktex'):                                    # 줄기 텍스처를 안 쓰는 관목: 원본 줄기 색 평균을 꼭짓점 색으로
            w0 = max(wood, key=lambda p: len(p['idx'])); rgb = G.tex(w0['img'])[0]; hh, ww = rgb.shape[:2]
            uvs = w0['uv'][::7]; tint = rgb[np.clip((uvs[:, 1] % 1) * hh, 0, hh - 1).astype(int), np.clip((uvs[:, 0] % 1) * ww, 0, ww - 1).astype(int)].mean(0) * 0.6
        out['bark'] = bark_attrs(V, T, tile, tint) if V is not None else None; out['bark_src'] = n0
    at = atlases.setdefault(cfg['atlas'], {})
    woodimg = wood[0]['img'] if wood else None
    cards, n1 = build_leaf(G, fol, dropped, woodimg, cfg['leaf'], crown_c, rng, log, cfg.get('grow', 1.12), at,
                           leafscale=cfg.get('leafscale', 1.0), twigs=cfg.get('twigs', False))
    at.setdefault('grade', cfg.get('grade')); at.setdefault('thicken', cfg.get('thicken', 0.5))
    out['cards'] = cards; out['leaf_src'] = n1
    if cfg.get('barktex') and 'barkjpg' not in at: at['barkjpg'] = bark_tile(G, cfg['barktex'])
    cc = np.array([c[0] for c in cards]); hs = np.array([np.linalg.norm(c[1]) for c in cards])
    out['h'] = float(max(cy1, out['bark'][0][:, 1].max() if out['bark'] else 0))
    out['r'] = float(np.percentile(np.hypot(cc[:, 0], cc[:, 2]) + hs * 0.7, 95))
    return out

def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()

def pack(m):
    """양자화. 위치 Int16(모델별 배율), 법선 Int8, UV Uint16, 색 Uint8, 색인 Uint16"""
    d = dict(kind=m['kind'], h=round(m['h'], 2), r=round(m['r'], 2), source=m['source'], atlas=m['atlas'], cone=1 if m['kind'] == 'conifer' else 0,
             c=[round(float(x), 3) for x in m['center']])
    cards = m['cards']; ext = max(np.abs(c[0]).max() + 0 for c in cards)
    ext = max(ext, max(max(np.abs(c[1]).max(), np.abs(c[2]).max()) for c in cards))
    if m['bark']: ext = max(ext, np.abs(m['bark'][0]).max())
    s = float(ext) / 32760; d['s'] = s
    n = len(cards); q = np.zeros((n, 9), np.int16); meta = np.zeros((n, 3), np.uint8)
    for i, (c, a, b, cell, shade, flip) in enumerate(cards):
        q[i, 0:3] = np.round(c / s); q[i, 3:6] = np.round(a / s); q[i, 6:9] = np.round(b / s)
        meta[i] = (cell, int(round(shade * 255)), flip)
    d['n'] = n; d['cq'] = b64(q); d['cm'] = b64(meta); d['tris'] = 2 * n
    if m['bark']:
        P, N, uv, col, T = m['bark']; assert len(P) < 65536
        u0 = uv.min(0); us = float((uv.max(0) - u0).max()) or 1.0
        d['bp'] = b64(np.round(P / s).astype(np.int16)); d['bn'] = b64(np.round(N * 127).astype(np.int8))
        d['bu'] = b64(np.round((uv - u0) / us * 65535).astype(np.uint16)); d['bu0'] = [float(u0[0]), float(u0[1]), us]
        d['bc'] = b64(np.round(col * 255).astype(np.uint8)); d['bi'] = b64(T.astype(np.uint16))
        d['bv'] = len(P); d['bt'] = len(T); d['tris'] += len(T)
    return d

JS_RUNTIME = r"""
  const D = __DATA__, AT = __ATLAS__, CELLS = __CELLS__, G = {}, TX = {}, BTX = {};
  const bin = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  function leafGeo(d) {
    const q = bin(d.cq, Int16Array), m = bin(d.cm, Uint8Array), n = d.n, s = d.s, c = d.c;
    const P = new Float32Array(n * 12), N = new Float32Array(n * 12), U = new Float32Array(n * 8), C = new Float32Array(n * 12), I = new Uint16Array(n * 6);
    const sx = [-1, 1, 1, -1], sy = [-1, -1, 1, 1], inset = 0.5 / (CELLS * 128);
    for (let i = 0; i < n; i++) {
      const o = i * 9, cx = q[o] * s, cy = q[o + 1] * s, cz = q[o + 2] * s, ax = q[o + 3] * s, ay = q[o + 4] * s, az = q[o + 5] * s, bx = q[o + 6] * s, by = q[o + 7] * s, bz = q[o + 8] * s;
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; let l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * (cx - c[0]) + ny * (cy - c[1]) + nz * (cz - c[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const cell = m[i * 3], sh = m[i * 3 + 1] / 255, fl = m[i * 3 + 2], u0 = (cell % CELLS) / CELLS, v0 = 1 - Math.floor(cell / CELLS) / CELLS, w = 1 / CELLS;
      for (let k = 0; k < 4; k++) {
        const j = i * 4 + k, x = cx + sx[k] * ax + sy[k] * bx, y = cy + sx[k] * ay + sy[k] * by, z = cz + sx[k] * az + sy[k] * bz;
        P[j * 3] = x; P[j * 3 + 1] = y; P[j * 3 + 2] = z;
        let rx = x - c[0], ry = y - c[1], rz = z - c[2];
        if (d.cone) { l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l; ry = 0.7; }   // 침엽수: 줄기에서 바깥+위쪽(층층이 위에서 빛을 받는 수형)
        l = Math.hypot(rx, ry, rz) || 1;
        let mx = rx / l + nx, my = ry / l + ny, mz = rz / l + nz; l = Math.hypot(mx, my, mz) || 1;
        N[j * 3] = mx / l; N[j * 3 + 1] = my / l; N[j * 3 + 2] = mz / l;
        let fu = sx[k] > 0 ? 1 : 0, fv = sy[k] > 0 ? 1 : 0; if (fl & 1) fu = 1 - fu; if (fl & 2) fv = 1 - fv;
        U[j * 2] = u0 + inset + fu * (w - 2 * inset); U[j * 2 + 1] = v0 - w + inset + fv * (w - 2 * inset);
        C[j * 3] = C[j * 3 + 1] = C[j * 3 + 2] = sh;
      }
      I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  function barkGeo(d) {
    if (!d.bp) return null;
    const p = bin(d.bp, Int16Array), nn = bin(d.bn, Int8Array), u = bin(d.bu, Uint16Array), cc = bin(d.bc, Uint8Array), v = d.bv;
    const P = new Float32Array(v * 3), N = new Float32Array(v * 3), U = new Float32Array(v * 2), C = new Float32Array(v * 3);
    for (let i = 0; i < v * 3; i++) { P[i] = p[i] * d.s; N[i] = nn[i] / 127; C[i] = cc[i] / 255; }
    for (let i = 0; i < v; i++) { U[i * 2] = d.bu0[0] + u[i * 2] / 65535 * d.bu0[2]; U[i * 2 + 1] = d.bu0[1] + u[i * 2 + 1] / 65535 * d.bu0[2]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(bin(d.bi, Uint16Array), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  function mk(uri, rep) {
    const im = new Image(), t = new THREE.Texture(im);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    im.onload = () => { t.needsUpdate = true; }; im.src = uri; return t;
  }
  const info = {}; for (const k in D) info[k] = { kind: D[k].kind, h: D[k].h, r: D[k].r, tris: D[k].tris, source: D[k].source };
  return {
    list: Object.keys(D), info,
    geo(name) { const d = D[name]; if (!d) return null; return G[name] || (G[name] = { bark: barkGeo(d), leaf: leafGeo(d), tris: d.tris }); },
    tex(name) { const a = D[name].atlas; return TX[a] || (TX[a] = mk(AT[a].leaf, false)); },
    barkTex(name) { const a = D[name].atlas; if (!AT[a].bark) return null; return BTX[a] || (BTX[a] = mk(AT[a].bark, true)); }
  };
"""

def main():
    if sys.argv[1] == '--fetch':
        fetch(sys.argv[2], sys.argv[3:] or ASSETS); return
    args = [a for a in sys.argv[1:] if a != '--allow-missing']; allow = '--allow-missing' in sys.argv
    src, outp = args[0], args[1]
    only = set(args[2:])
    log = lambda *a: print(*a, flush=True)
    atlases = {}; D = {}; rep = []
    for cfg in MODELS:
        if only and cfg['key'] not in only: continue
        if not os.path.exists(os.path.join(src, cfg['asset'], cfg['asset'] + '.bin')):
            msg = f"{cfg['key']}: 원본 {cfg['asset']}.bin 없음. 먼저: build_treemodels.py --fetch {src} {cfg['asset']}"
            if not allow: sys.exit(msg + '  (없는 모델을 빼고 만들려면 --allow-missing)')
            log('SKIP', msg); continue
        m = build(src, cfg, atlases, log); m['atlas'] = cfg['atlas']
        d = pack(m); D[cfg['key']] = d
        bt = d.get('bt', 0)
        rep.append(f"{cfg['key']:10s} {cfg['asset']:20s} h={d['h']:.2f} r={d['r']:.2f} bark {m['bark_src']}->{bt} leaf {m['leaf_src']}->{2 * d['n']}")
    AT = {}; dbg = os.environ.get('TREEMODELS_DEBUG')
    for k, a in atlases.items():
        if a.get('img') is None: continue
        wb, im = finish_atlas(a['img'], grade=a.get('grade'), thicken=a.get('thicken', 0.5))
        if dbg: os.makedirs(dbg, exist_ok=True); im.save(os.path.join(dbg, 'atlas_' + k + '.png'))
        AT[k] = {'leaf': 'data:image/webp;base64,' + base64.b64encode(wb).decode()}
        if a.get('barkjpg'): AT[k]['bark'] = 'data:image/jpeg;base64,' + base64.b64encode(a['barkjpg']).decode()
        log(f'atlas {k}: leaf webp {len(wb)} B, bark jpg {len(a.get("barkjpg") or b"")} B')
    credit = sorted({(c['asset']) for c in MODELS if c['key'] in D})
    head = ('/* 실제 수목 3D 모델(저폴리 변환본). tools/build_treemodels.py 가 만든 파일 — 직접 고치지 말 것.\n'
            '   원본: Poly Haven (https://polyhaven.com) CC0 1.0 — ' + ', '.join(credit) + '\n'
            '   줄기는 원본 메시를 단순화, 잎은 원본 잎 군집을 카드로 구워 512² 아틀라스(4×4칸)에 담았다. */\n')
    js = head + 'window.TREEMODELS = (function () {' + JS_RUNTIME.replace('__DATA__', json.dumps(D, separators=(',', ':'))) \
        .replace('__ATLAS__', json.dumps(AT, separators=(',', ':'))).replace('__CELLS__', '4') + '})();\n'
    open(outp, 'w').write(js)
    log('\n'.join(rep)); log('wrote', outp, len(js), 'bytes')

if __name__ == '__main__':
    main()
