import * as THREE from 'three'

// The wing cells share their root at the thorax. Grow each row out to a
// scalloped rim, with a slight camber so the veins catch the wingbeat.
function wingGeometry() {
  const xyz = [], tones = [], indices = []
  const vertex = (x, y, z, tone) => {
    xyz.push(x, y, z)
    return tones.push(tone) - 1
  }
  function lobe(outline, rise) {
    const root = vertex(0, 0, rise, 0)
    const n = outline.length
    let prev = root
    for (const r of [.25, .68, .85, .96, 1]) {
      const row = tones.length
      outline.forEach(([x, y], i) => {
        const seam = i % 3 === 0 || i === n - 1
        const spot = i > 1 && i % 3 === 2
        const tint = r === 1 ? 0 : r === .96 ? 1 : r === .85 ? (spot ? 5 : 2)
          : r === .68 ? (seam ? 3 : 5) : (seam ? 2 : 4)
        const z = rise + 1.35 * Math.sin(Math.PI * r) + y * r * .08 + (seam ? -.22 : 0)
        const v = vertex(r * x, r * y, z, tint)
        if (i) {
          if (prev === root) indices.push(root, v - 1, v)
          else indices.push(prev + i - 1, v - 1, v, prev + i - 1, v, prev + i)
        }
      })
      prev = row
    }
  }
  lobe([[16, 2], [18,-2], [17,-4], [15,-5], [16,-7], [15,-9], [13,-10],
    [13,-12], [10,-13], [8,-12], [6,-15], [5,-12], [3,-10], [1,-6]], -.6)
  lobe([[1,4], [4,7], [7,10], [10,12], [13,14], [16,15], [19,16],
    [22,16.4], [23.6,15], [23.2,12], [22.7,10], [22,8], [20.5,7],
    [20,5.5], [19,4], [17,3], [16,1], [14,-.5], [11,-.7], [6,-.5], [1,-2]], .45)
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
  const color = new THREE.BufferAttribute(new Float32Array(xyz.length), 3)
  geometry.setAttribute('color', color)
  const gold = [0x733c1c, 0xb66a2b, 0xeaa148, 0xffd583, 0xffedb5, 0xfffdec].map(c => new THREE.Color(c))
  const blue = [0x336599, 0x439ed1, 0x61d5ff, 0x8ee9ff, 0xcbfaff, 0xf6ffff].map(c => new THREE.Color(c))
  const palette = gold.map(c => c.clone())
  let last = -1
  function tint(night) {
    if (night === last) return
    last = night
    palette.forEach((c, i) => c.lerpColors(gold[i], blue[i], night))
    tones.forEach((tone, i) => palette[tone].toArray(color.array, i * 3))
    color.needsUpdate = true
  }
  return { geometry, tint }
}

function bodyMesh() {
  const silhouette = new THREE.Shape()
  silhouette.moveTo(0, -9)
  silhouette.quadraticCurveTo(1.1, -7, 1.25, 1)
  silhouette.bezierCurveTo(1.9, 6, -1.9, 6, -1.25, 1)
  silhouette.quadraticCurveTo(-1.1, -7, 0, -9)
  const parts = [silhouette]
  for (const side of [-1, 1]) {
    const antenna = new THREE.Shape()
    antenna.moveTo(0, 3)
    antenna.quadraticCurveTo(side * .5, 7.5, side * 5, 10)
    antenna.quadraticCurveTo(side, 6, side * .7, 3)
    parts.push(antenna)
  }
  return new THREE.Mesh(new THREE.ExtrudeGeometry(parts, {
    depth: 1.3, bevelEnabled: false, curveSegments: 6,
  }), new THREE.MeshBasicMaterial({ color: 0x653d22, side: THREE.DoubleSide }))
}

function flight(points) {
  return new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
}

export function createButterfly(scene) {
  const butterfly = new THREE.Group()
  butterfly.name = 'Window butterfly'
  const wings = wingGeometry()
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true })
  const left = new THREE.Mesh(wings.geometry, material)
  left.scale.x = -1
  const right = new THREE.Mesh(wings.geometry, material.clone())
  const body = bodyMesh()
  const warm = body.material.color.clone(), cool = new THREE.Color(0x436c9b)
  const halo = new THREE.Mesh(new THREE.CircleGeometry(42, 24), new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }))
  const glow = new Float32Array(halo.geometry.attributes.position.count * 3)
  glow.set([.17, .68, 1])
  halo.geometry.setAttribute('color', new THREE.BufferAttribute(glow, 3))
  halo.position.z = -12
  butterfly.add(body, left, right, halo)
  scene.add(butterfly)

  // Pixel coordinates on the two original plates. Both paths share their
  // endpoints so the feet remain fixed through each pause and change of course.
  const wide = [
    flight([[245,182,16], [291,145,24], [372,229,27], [467,195,38],
      [556,270,46], [657,213,35], [725,231,26], [758,289,17]]),
    flight([[758,289,17], [700,242,23], [639,281,40], [567,320,48],
      [491,266,36], [453,171,25], [370,137,22], [300,199,29], [245,182,16]]),
  ]
  const tall = [
    flight([[156,339,16], [209,370,25], [190,456,29], [287,511,46],
      [248,581,37], [330,634,24], [305,697,22], [344,738,17]]),
    flight([[344,738,17], [364,672,26], [307,642,38], [184,615,41],
      [144,540,26], [213,487,22], [254,418,26], [222,347,26], [156,339,16]]),
  ]
  const p = new THREE.Vector3(), dir = new THREE.Vector3()
  const {smoothstep, lerp} = THREE.MathUtils
  const {sin, cos} = Math
  let drift = 0, previous = 0
  return (t, portrait, night, reduce, hover) => {
    butterfly.visible = !reduce
    if (reduce) return
    const clock = (t + 2.2) % 32
    const returning = clock >= 17
    const route = (portrait ? tall : wide)[+returning]
    const elapsed = clock - (returning ? 17 : 0)
    const duration = returning ? 8 : 7
    const u = Math.min(1, elapsed / duration)
    const progress = .45 * u + .55 * smoothstep(u, 0, 1)
    const air = smoothstep(elapsed, 0, .55) * (1 - smoothstep(elapsed, duration - .68, duration))
    route.getPointAt(progress, p)
    route.getTangentAt(progress, dir)
    const beat = t * 29 + 1.7 * sin(3.5 * t) + .55 * sin(7.3 * t)
    drift = THREE.MathUtils.damp(drift, hover === 'fox' ? 8 : 0, 5, Math.max(0, t - previous))
    previous = t
    const z = p.z + air * 5 * sin(3.1 * t)
    const x = p.x + air * 6 * sin(4.6 * t)
    const y = p.y + air * (9 * sin(4.1 * t) + 2 * cos(beat) - drift)
    const cx = portrait ? 426 : 836, cy = portrait ? 923 : 470.5
    // Counter the camera projection at rest so the butterfly meets the flower.
    butterfly.position.set(x + (cx - x) * z / 1300, -y + (y - cy) * z / 1300, z)
    const onFlower = returning ? u < .5 : u > .5
    const rest = onFlower ? -.66 : .72
    const heading = -Math.atan2(dir.x, .64 - .48 * dir.y)
    butterfly.rotation.set(lerp(.53, .3 + .4 * dir.y, air),
      lerp(.49, .44 * sin(3.4 * t), air), lerp(rest, heading + .16 * sin(4 * t), air), 'ZXY')
    const flick = Math.pow(.5 + .5 * cos(1.53 * t), 12)
    const folded = 1.04 + .09 * sin(2.8 * t) - flick * (.52 + .28 * cos(17 * t))
    const flap = lerp(folded, .46 + .79 * sin(beat), air)
    left.rotation.y = flap
    right.rotation.y = -flap + .055 * air * sin(beat + .75)
    wings.tint(night)
    body.material.color.lerpColors(warm, cool, night)
    material.color.setScalar(.92 + .08 * cos(flap + .8))
    right.material.color.setScalar(.88 + .12 * cos(flap - .8))
    halo.visible = night > .01
    halo.material.opacity = night * (.15 + .035 * sin(beat))
  }
}
