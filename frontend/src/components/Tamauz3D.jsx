import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const L = THREE.MathUtils.lerp
const PI = Math.PI

export default function Tamauz3D({ gesture = 'idle', emotion = 'neutral', isPlaying = false }) {
  const root     = useRef()
  const head     = useRef()
  const ring1    = useRef()
  const ring2    = useRef()
  const lHand    = useRef()
  const rHand    = useRef()

  // LED Face refs
  const mouth    = useRef()
  const lEye     = useRef()
  const rEye     = useRef()
  const lBrow    = useRef()
  const rBrow    = useRef()

  // ── Materials: Quantum Gold + Violet energy ───────────────────────────────
  const M_body = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#1a0a00',     // Deep dark amber
    roughness: 0.2,
    metalness: 1.0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    emissive: '#3d1a00',
    emissiveIntensity: 0.3,
  }), [])

  const M_gold = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#B45309',     // Rich amber gold
    roughness: 0.1,
    metalness: 1.0,
    clearcoat: 1.0,
  }), [])

  const M_led = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#FF6B00',     // Neon orange — energy glow
  }), [])

  const M_ring = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#7C3AED',     // Deep violet rings
    roughness: 0.0,
    metalness: 0.9,
    emissive: '#4c1d95',
    emissiveIntensity: 0.6,
  }), [])

  const M_crystal = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#6D28D9',
    roughness: 0.0,
    metalness: 0.2,
    transmission: 0.5,
    thickness: 0.5,
    transparent: true,
    opacity: 0.85,
  }), [])

  const T = useRef({
    rotY: 0, rotX: 0, rotZ: 0,
    posY: 0, posZ: 0,
    headX: 0, headY: 0, headZ: 0,
    lHx: -0.55, lHy: -0.1, lHz: 0.0, lHrx: 0, lHrz: 0.3,
    rHx:  0.55, rHy: -0.1, rHz: 0.0, rHrx: 0, rHrz: -0.3,
    eyeSY: 1, eyeSX: 1, eyePY: 0,
    mouthSY: 0.1, mouthSX: 1,
    browLY: 0.05, browRY: 0.05, browLZ: 0, browRZ: 0,
  })

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const sp = 0.12

    // Eerily smooth organic hover
    const hoverAmp = isPlaying ? 0.07 : 0.04
    let basePosY = Math.sin(t * 1.2) * hoverAmp + Math.sin(t * 0.7 + 1) * 0.02

    // Rings orbit independently
    if (ring1.current) ring1.current.rotation.y = t * 1.4
    if (ring2.current) ring2.current.rotation.z = t * -1.1 + PI / 3

    // Mouth lip-sync
    if (isPlaying) {
      const raw = 0.5 * Math.sin(t * 22) + 0.3 * Math.sin(t * 30) + 0.2 * Math.sin(t * 11)
      T.current.mouthSY = Math.max(0.08, 0.55 + raw * 1.4)
      T.current.mouthSX = 1.0 + 0.12 * Math.sin(t * 3.5)
    } else {
      T.current.mouthSY = 0.08
      T.current.mouthSX = 0.5
    }

    // Reset
    T.current.browLY = 0.05; T.current.browRY = 0.05
    T.current.browLZ = 0; T.current.browRZ = 0
    T.current.rotX = 0; T.current.rotY = 0; T.current.rotZ = 0; T.current.posZ = 0
    T.current.headX = 0; T.current.headY = 0; T.current.headZ = 0
    T.current.eyeSX = 1; T.current.eyeSY = 1; T.current.eyePY = 0

    // Thin arm defaults — very alien floating limbs
    T.current.lHx = -0.55; T.current.lHy = -0.1 + 0.06 * Math.sin(t * 1.1); T.current.lHz = 0.0
    T.current.lHrx = 0; T.current.lHrz = 0.3
    T.current.rHx =  0.55; T.current.rHy = -0.1 + 0.06 * Math.sin(t * 1.1 + PI); T.current.rHz = 0.0
    T.current.rHrx = 0; T.current.rHrz = -0.3

    switch (gesture) {
      case 'explaining':
        // Wide mystical arc — arms sweep outward dramatically
        T.current.rotY = 0.25 * Math.sin(t * 2.5)
        T.current.headX = -0.08
        T.current.lHx = -0.85; T.current.lHy = 0.2 + 0.25 * Math.sin(t * 3.5); T.current.lHrx = 0.8; T.current.lHrz = -0.4
        T.current.rHx =  0.85; T.current.rHy = 0.2 - 0.25 * Math.sin(t * 3.5); T.current.rHrx = 0.8; T.current.rHrz =  0.4
        T.current.browLY = 0.07; T.current.browRY = 0.07
        break

      case 'pointing':
        T.current.rotY = -0.45; T.current.headY = 0.25
        T.current.rHx = 0.2; T.current.rHy = 0.12; T.current.rHz = 0.9; T.current.rHrx = -PI/2 - 0.3
        T.current.lHx = -0.5; T.current.lHy = -0.5; T.current.lHrz = 0.6
        T.current.browLZ = -0.12; T.current.browRZ = 0.12
        break

      case 'thinking':
        // Floats back, rings spin faster (handled above), fingertip raises to chin
        T.current.rotX = -0.3; T.current.headX = -0.22; T.current.headZ = 0.2
        T.current.eyeSY = 0.25; T.current.eyeSX = 0.85
        T.current.rHx = 0.18; T.current.rHy = 0.40; T.current.rHz = 0.35; T.current.rHrz = PI / 3
        T.current.browLY = 0.07; T.current.browLZ = 0.18; T.current.browRZ = -0.12
        break

      case 'excited':
      case 'celebrate':
        // Levitates high, spins joyfully, arms fly up
        basePosY += 0.35 + 0.22 * Math.abs(Math.sin(t * 10))
        T.current.rotY = Math.sin(t * 7) * 0.25
        T.current.eyeSY = 1.4; T.current.eyeSX = 1.15
        T.current.mouthSX = 2.2; T.current.mouthSY = 1.6
        T.current.lHx = -0.75; T.current.lHy = 0.7; T.current.lHrz = -0.4; T.current.lHrx = 0.3
        T.current.rHx =  0.75; T.current.rHy = 0.7; T.current.rHrz =  0.4; T.current.rHrx = 0.3
        T.current.browLY = 0.09; T.current.browRY = 0.09; T.current.browLZ = 0.12; T.current.browRZ = -0.12
        break

      case 'confused':
        T.current.rotZ = 0.45; T.current.headZ = 0.28; T.current.posZ = -0.12
        T.current.eyeSY = 0.35; T.current.eyeSX = 0.8
        T.current.lHx = -0.65; T.current.lHy = -0.4; T.current.lHrz = 0.8
        T.current.rHx =  0.65; T.current.rHy =  0.2; T.current.rHrz = -0.3
        T.current.browLY = 0.03; T.current.browRY = 0.08;
        break

      case 'talking':
        T.current.rotX = 0.04 + 0.04 * Math.sin(t * 2.8)
        T.current.headY = 0.12 * Math.sin(t * 1.8)
        T.current.lHx = -0.6; T.current.lHy = -0.05 + 0.18 * Math.sin(t * 5)
        T.current.rHx =  0.6; T.current.rHy = -0.05 - 0.18 * Math.sin(t * 5)
        break

      case 'shrugging':
        T.current.lHx = -0.75; T.current.lHy = 0.05; T.current.lHrx = PI / 3
        T.current.rHx =  0.75; T.current.rHy = 0.05; T.current.rHrx = PI / 3
        T.current.headZ = 0.12; T.current.browLY = 0.07; T.current.browRY = 0.07
        break

      case 'nodding':
        T.current.headX = 0.18 * Math.sin(t * 7)
        break

      case 'shaking_head':
        T.current.headY = 0.22 * Math.sin(t * 7)
        break

      default: // idle — eerily slow drift
        T.current.rotY = 0.08 * Math.sin(t * 0.8)
        T.current.headZ = 0.05 * Math.sin(t * 0.4)
    }

    // Emotions
    if (emotion === 'curious')   { T.current.headZ += 0.22; T.current.browLY += 0.04 }
    if (emotion === 'serious')   { T.current.rotX += 0.18; T.current.browLY -= 0.03; T.current.browRY -= 0.03; T.current.browLZ = -0.06; T.current.browRZ = 0.06; T.current.mouthSY = 0.04 }
    if (emotion === 'surprised') { T.current.eyeSY = 1.5; T.current.eyeSX = 1.15; T.current.headX -= 0.18; T.current.browLY = 0.09; T.current.browRY = 0.09 }
    if (emotion === 'sad')       { T.current.headX += 0.18; T.current.browLZ = 0.12; T.current.browRZ = -0.12; T.current.mouthSY = 0.02 }
    if (emotion === 'proud')     { T.current.headX -= 0.18; T.current.rotX -= 0.12; T.current.eyeSY = 0.75; T.current.browLY = 0.08; T.current.browRY = 0.08 }
    if (emotion === 'skeptical') { T.current.headX += 0.1; T.current.browLY = 0.03; T.current.browRY = 0.08; T.current.eyeSY = 0.55 }

    // Apply
    if (!root.current) return
    root.current.position.y = L(root.current.position.y, basePosY + T.current.posY, sp)
    root.current.position.z = L(root.current.position.z, T.current.posZ, sp)
    root.current.rotation.x = L(root.current.rotation.x, T.current.rotX, sp)
    root.current.rotation.y = L(root.current.rotation.y, T.current.rotY, sp)
    root.current.rotation.z = L(root.current.rotation.z, T.current.rotZ, sp)

    if (head.current) {
      head.current.rotation.x = L(head.current.rotation.x, T.current.headX, sp * 1.5)
      head.current.rotation.y = L(head.current.rotation.y, T.current.headY, sp * 1.5)
      head.current.rotation.z = L(head.current.rotation.z, T.current.headZ, sp * 1.5)
    }

    const updateH = (ref, x, y, z, rx, rz) => {
      ref.current.position.x = L(ref.current.position.x, x, sp * 1.5)
      ref.current.position.y = L(ref.current.position.y, y, sp * 1.5)
      ref.current.position.z = L(ref.current.position.z, z, sp * 1.5)
      ref.current.rotation.x = L(ref.current.rotation.x, rx, sp * 1.5)
      ref.current.rotation.z = L(ref.current.rotation.z, rz, sp * 1.5)
    }
    if (lHand.current) updateH(lHand, T.current.lHx, T.current.lHy, T.current.lHz, T.current.lHrx, T.current.lHrz)
    if (rHand.current) updateH(rHand, T.current.rHx, T.current.rHy, T.current.rHz, T.current.rHrx, T.current.rHrz)

    if (mouth.current) {
      mouth.current.scale.y = L(mouth.current.scale.y, T.current.mouthSY, 0.35)
      mouth.current.scale.x = L(mouth.current.scale.x, T.current.mouthSX, 0.28)
    }
    const updateE = (ref) => {
      ref.current.scale.y = L(ref.current.scale.y, T.current.eyeSY, sp * 2)
      ref.current.scale.x = L(ref.current.scale.x, T.current.eyeSX, sp * 2)
      ref.current.position.y = L(ref.current.position.y, 0.04 + T.current.eyePY, sp * 2)
    }
    if (lEye.current) updateE(lEye)
    if (rEye.current) updateE(rEye)

    if (lBrow.current) {
      lBrow.current.position.y = L(lBrow.current.position.y, T.current.browLY, sp * 2)
      lBrow.current.rotation.z = L(lBrow.current.rotation.z, T.current.browLZ, sp * 2)
    }
    if (rBrow.current) {
      rBrow.current.position.y = L(rBrow.current.position.y, T.current.browRY, sp * 2)
      rBrow.current.rotation.z = L(rBrow.current.rotation.z, T.current.browRZ, sp * 2)
    }
  })

  return (
    <group ref={root} position={[0, -0.1, 0]}>

      {/* Core body — faceted orb / icosahedron shape */}
      <mesh castShadow receiveShadow material={M_body}>
        <icosahedronGeometry args={[0.38, 1]} />
      </mesh>

      {/* Gold equator band */}
      <mesh rotation={[PI / 2, 0, 0]} material={M_gold}>
        <torusGeometry args={[0.40, 0.025, 16, 64]} />
      </mesh>

      {/* Energy core inside — glowing crystal sphere */}
      <mesh material={M_crystal}>
        <sphereGeometry args={[0.27, 32, 32]} />
      </mesh>

      {/* Orbiting ring 1 — XY plane */}
      <group ref={ring1}>
        <mesh rotation={[PI / 2, 0, 0]} material={M_ring}>
          <torusGeometry args={[0.52, 0.018, 16, 80]} />
        </mesh>
        {/* Nodes on ring */}
        {[0, PI / 2, PI, 3 * PI / 2].map((a, i) => (
          <mesh key={i} position={[0.52 * Math.cos(a), 0, 0.52 * Math.sin(a)]} material={M_led}>
            <sphereGeometry args={[0.025, 8, 8]} />
          </mesh>
        ))}
      </group>

      {/* Orbiting ring 2 — diagonal tilt */}
      <group ref={ring2} rotation={[0.8, 0, 0.4]}>
        <mesh rotation={[PI / 2, 0, 0]} material={M_gold}>
          <torusGeometry args={[0.62, 0.013, 12, 80]} />
        </mesh>
      </group>

      {/* Head — sleek sphere with transparent gem visor */}
      <group ref={head} position={[0, 0.62, 0]}>

        {/* Head orb */}
        <mesh castShadow receiveShadow material={M_body}>
          <sphereGeometry args={[0.28, 32, 32]} />
        </mesh>

        {/* Gold crown band */}
        <mesh rotation={[PI / 2, 0, 0]} material={M_gold} position={[0, 0.1, 0]}>
          <torusGeometry args={[0.24, 0.018, 12, 48]} />
        </mesh>

        {/* Crystal visor lens */}
        <mesh position={[0, 0, 0.24]} rotation={[PI / 2, 0, 0]} material={M_crystal}>
          <cylinderGeometry args={[0.2, 0.2, 0.04, 32]} />
        </mesh>

        {/* LED Face on visor */}
        <group position={[0, 0, 0.28]}>
          {/* Brows — thin arcs */}
          <mesh ref={lBrow} position={[-0.1, 0.06, 0]} material={M_led}>
            <capsuleGeometry args={[0.008, 0.07, 4, 8]} />
          </mesh>
          <mesh ref={rBrow} position={[ 0.1, 0.06, 0]} material={M_led}>
            <capsuleGeometry args={[0.008, 0.07, 4, 8]} />
          </mesh>

          {/* Eyes — triangular diamond shape via capsule */}
          <mesh ref={lEye} position={[-0.1, 0.03, 0]} material={M_led}>
            <capsuleGeometry args={[0.022, 0.04, 4, 8]} />
          </mesh>
          <mesh ref={rEye} position={[ 0.1, 0.03, 0]} material={M_led}>
            <capsuleGeometry args={[0.022, 0.04, 4, 8]} />
          </mesh>

          {/* Mouth */}
          <mesh ref={mouth} position={[0, -0.07, 0]} material={M_led}>
            <capsuleGeometry args={[0.008, 0.1, 4, 8]} />
          </mesh>
        </group>

        {/* Mini orbital around head */}
        <mesh rotation={[0.4, 0, 0.6]} material={M_ring}>
          <torusGeometry args={[0.35, 0.01, 8, 48]} />
        </mesh>
      </group>

      {/* Arms — thin segmented alien limbs */}
      {/* Left arm */}
      <group ref={lHand} position={[-0.55, -0.1, 0]} rotation={[0, 0, 0.3]}>
        {/* Upper segment */}
        <mesh castShadow material={M_gold}>
          <capsuleGeometry args={[0.038, 0.22, 8, 8]} />
        </mesh>
        {/* Joint sphere */}
        <mesh position={[0, -0.14, 0]} material={M_led}>
          <sphereGeometry args={[0.045, 12, 12]} />
        </mesh>
        {/* Forearm */}
        <mesh position={[0, -0.30, 0]} material={M_body}>
          <capsuleGeometry args={[0.028, 0.16, 8, 8]} />
        </mesh>
        {/* End effector — glowing orb tip */}
        <mesh position={[0, -0.42, 0]} material={M_led}>
          <sphereGeometry args={[0.038, 12, 12]} />
        </mesh>
      </group>

      {/* Right arm */}
      <group ref={rHand} position={[0.55, -0.1, 0]} rotation={[0, 0, -0.3]}>
        <mesh castShadow material={M_gold}>
          <capsuleGeometry args={[0.038, 0.22, 8, 8]} />
        </mesh>
        <mesh position={[0, -0.14, 0]} material={M_led}>
          <sphereGeometry args={[0.045, 12, 12]} />
        </mesh>
        <mesh position={[0, -0.30, 0]} material={M_body}>
          <capsuleGeometry args={[0.028, 0.16, 8, 8]} />
        </mesh>
        <mesh position={[0, -0.42, 0]} material={M_led}>
          <sphereGeometry args={[0.038, 12, 12]} />
        </mesh>
      </group>

    </group>
  )
}
