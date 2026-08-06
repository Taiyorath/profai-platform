import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const L = THREE.MathUtils.lerp
const PI = Math.PI

export default function Professor3D({ gesture = 'idle', emotion = 'neutral', isPlaying = false }) {
  const root   = useRef()
  const body   = useRef()
  const head   = useRef()
  const lHand  = useRef()
  const rHand  = useRef()
  
  // LED Face Elements
  const mouth  = useRef()
  const lEye   = useRef()
  const rEye   = useRef()
  const lBrow  = useRef()
  const rBrow  = useRef()

  // Materials
  const M_body = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.1,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }), [])

  // Solid dark glossy plastic instead of transmission (fixes weird refraction blobs entirely)
  const M_visor = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#050505',
    roughness: 0.05,
    metalness: 0.8,
    clearcoat: 1.0,
  }), [])

  // Pure emissive basic material for LED face
  const M_led = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#00F0FF', // Cyberpunk cyan
  }), [])

  // Warm LED for accent
  const M_accent = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#3B82F6',
  }), [])

  const T = useRef({
    rotY: 0, rotX: 0, rotZ: 0,
    posY: 0, posZ: 0,
    headX: 0, headY: 0, headZ: 0,
    lHx: -0.6, lHy: -0.2, lHz: 0.1, lHrx: 0, lHrz: 0,
    rHx:  0.6, rHy: -0.2, rHz: 0.1, rHrx: 0, rHrz: 0,
    
    // Expressive LED face targets
    eyeSY: 1, eyeSX: 1, eyePY: 0,
    mouthSY: 0.1, mouthSX: 1,
    browLY: 0.14, browRY: 0.14, browLZ: 0, browRZ: 0
  })

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const sp = 0.15 // Fast crisp lerp for robotic snap

    // ── 1. Breathing / Hovering
    const hoverAmp = isPlaying ? 0.05 : 0.03
    const hoverSpd = isPlaying ? 3.0 : 1.5
    let basePosY = Math.sin(t * hoverSpd) * hoverAmp

    // ── 2. Precise Lip Sync & Eyebrows
    if (isPlaying) {
      // Create a rapid digital audio waveform simulation for the mouth
      const raw = 0.5 * Math.sin(t * 26) + 0.3 * Math.sin(t * 32) + 0.2 * Math.sin(t * 12)
      T.current.mouthSY = Math.max(0.1, 0.6 + raw * 1.5) // Mouth snaps open and closed rapidly
      T.current.mouthSX = 1.0 + 0.1 * Math.sin(t * 4)
    } else {
      T.current.mouthSY = 0.1
      T.current.mouthSX = 0.5
    }

    // Default brows
    T.current.browLY = 0.15; T.current.browRY = 0.15
    T.current.browLZ = 0; T.current.browRZ = 0

    // ── 3. Reset Targets
    T.current.rotX = 0; T.current.rotY = 0; T.current.rotZ = 0; T.current.posZ = 0;
    T.current.headX = 0; T.current.headY = 0; T.current.headZ = 0;
    T.current.eyeSX = 1; T.current.eyeSY = 1; T.current.eyePY = 0;
    
    T.current.lHx = -0.45; T.current.lHy = -0.2 + 0.05 * Math.sin(t * 1.5); T.current.lHz = 0.1; 
    T.current.lHrx = 0; T.current.lHrz = 0.2;
    T.current.rHx =  0.45; T.current.rHy = -0.2 + 0.05 * Math.sin(t * 1.5 + PI); T.current.rHz = 0.1;
    T.current.rHrx = 0; T.current.rHrz = -0.2;

    // ── 4. Highly Energetic Actions
    switch (gesture) {
      case 'explaining':
        // Assertive sweeping hand gestures, leaning into the audience
        T.current.rotY = 0.3 * Math.sin(t * 3) 
        T.current.rotX = 0.15
        T.current.headX = -0.05
        T.current.lHx = -0.7; T.current.lHy =  0.1 + 0.2 * Math.sin(t*4.5); T.current.lHrx = 0.6
        T.current.rHx =  0.7; T.current.rHy =  0.1 - 0.2 * Math.sin(t*4.5); T.current.rHrx = 0.6
        T.current.browLY = 0.16; T.current.browRY = 0.16
        break
        
      case 'pointing':
        // Snap one hand forward, body banks away sharply
        T.current.rotY = -0.5; T.current.rotZ = -0.15; T.current.headY = 0.3
        T.current.rHx = 0.15; T.current.rHy = 0.1; T.current.rHz = 0.8; T.current.rHrx = -PI/2 - 0.2
        T.current.lHx = -0.4; T.current.lHy = -0.5; T.current.lHrx = 0.5
        T.current.browLZ = -0.1; T.current.browRZ = 0.1
        break
        
      case 'thinking':
        // Robot leans back, tilts head up, taps chin, squinting eyes
        T.current.rotX = -0.25; T.current.headX = -0.2; T.current.headZ = 0.15
        T.current.eyeSY = 0.3; T.current.eyeSX = 0.9; T.current.eyePY = 0.02
        T.current.rHx = 0.22; T.current.rHy = 0.35; T.current.rHz = 0.38; T.current.rHrz = PI/4
        T.current.browLY = 0.18; T.current.browLZ = 0.15; T.current.browRZ = -0.1
        break
        
      case 'excited':
      case 'celebrate':
        // Extreme bobbing, eyes huge, hands thrown up high
        basePosY += 0.3 + 0.2 * Math.sin(t * 12)
        T.current.rotY = Math.sin(t * 8) * 0.2
        T.current.eyeSY = 1.3; T.current.eyeSX = 1.1; T.current.mouthSX = 2.0; T.current.mouthSY = 1.5
        T.current.lHx = -0.6; T.current.lHy = 0.65; T.current.lHrz = -0.3; T.current.lHrx = 0.2
        T.current.rHx =  0.6; T.current.rHy = 0.65; T.current.rHrz = 0.3; T.current.rHrx = 0.2
        T.current.browLY = 0.19; T.current.browRY = 0.19; T.current.browLZ = 0.1; T.current.browRZ = -0.1
        break
        
      case 'confused':
        // Shrug: bank sharply sideways, drop hands
        T.current.rotZ = 0.4; T.current.headZ = 0.25; T.current.posZ = -0.15
        T.current.eyeSY = 0.4; T.current.eyeSX = 0.8
        T.current.lHx = -0.6; T.current.lHy = -0.5; T.current.lHrz = 0.7
        T.current.rHx =  0.6; T.current.rHy =  0.1; T.current.rHrz = -0.4
        T.current.browLY = 0.11; T.current.browRY = 0.18; // uneven brows!
        break
        
      case 'talking':
        // Dynamic assertive pulsing
        T.current.rotX = 0.05 + 0.05 * Math.sin(t*3)
        T.current.headY = 0.15 * Math.sin(t*2)
        T.current.lHx = -0.5; T.current.lHy = -0.1 + 0.15 * Math.sin(t*6)
        T.current.rHx =  0.5; T.current.rHy = -0.1 - 0.15 * Math.sin(t*6)
        break
        
      case 'shrugging':
        T.current.lHx = -0.6; T.current.lHy = -0.1; T.current.lHrx = PI/4
        T.current.rHx =  0.6; T.current.rHy = -0.1; T.current.rHrx = PI/4
        T.current.headZ = 0.1; T.current.browLY = 0.17; T.current.browRY = 0.17
        break

      case 'nodding':
        T.current.headX = 0.15 * Math.sin(t * 8)
        T.current.lHy = -0.2; T.current.rHy = -0.2
        break

      case 'shaking_head':
        T.current.headY = 0.2 * Math.sin(t * 8)
        T.current.lHy = -0.2; T.current.rHy = -0.2
        break
        
      default: // idle
        T.current.rotY = 0.1 * Math.sin(t * 1)
        T.current.headZ = 0.04 * Math.sin(t * 0.5)
        T.current.lHx = -0.45 
    }

    if (emotion === 'curious') { T.current.headZ += 0.2; T.current.browLY += 0.04 }
    if (emotion === 'serious') { T.current.rotX += 0.15; T.current.browLY -= 0.03; T.current.browRY -= 0.03; T.current.browLZ = -0.05; T.current.browRZ = 0.05; T.current.mouthSY = 0.05 }
    if (emotion === 'surprised') { T.current.eyeSY = 1.4; T.current.eyeSX = 1.1; T.current.headX -= 0.15; T.current.browLY = 0.19; T.current.browRY = 0.19 }
    if (emotion === 'sad') { T.current.headX += 0.15; T.current.browLY += 0.02; T.current.browRY += 0.02; T.current.browLZ = 0.1; T.current.browRZ = -0.1; T.current.mouthSY = 0.02 }
    if (emotion === 'proud') { T.current.headX -= 0.15; T.current.rotX -= 0.1; T.current.eyeSY = 0.8; T.current.browLY = 0.18; T.current.browRY = 0.18 }
    if (emotion === 'skeptical') { T.current.headX += 0.1; T.current.browLY = 0.12; T.current.browRY = 0.18; T.current.eyeSY = 0.6 }

    // ── 5. Apply physics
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
      ref.current.position.x = L(ref.current.position.x, x, sp*1.5)
      ref.current.position.y = L(ref.current.position.y, y, sp*1.5)
      ref.current.position.z = L(ref.current.position.z, z, sp*1.5)
      ref.current.rotation.x = L(ref.current.rotation.x, rx, sp*1.5)
      ref.current.rotation.z = L(ref.current.rotation.z, rz, sp*1.5)
    }
    if (lHand.current) updateH(lHand, T.current.lHx, T.current.lHy, T.current.lHz, T.current.lHrx, T.current.lHrz)
    if (rHand.current) updateH(rHand, T.current.rHx, T.current.rHy, T.current.rHz, T.current.rHrx, T.current.rHrz)

    if (mouth.current) {
      mouth.current.scale.y = L(mouth.current.scale.y, T.current.mouthSY, 0.4) 
      mouth.current.scale.x = L(mouth.current.scale.x, T.current.mouthSX, 0.3)
    }
    
    const updateE = (ref) => {
      ref.current.scale.y = L(ref.current.scale.y, T.current.eyeSY, sp*2)
      ref.current.scale.x = L(ref.current.scale.x, T.current.eyeSX, sp*2)
      ref.current.position.y = L(ref.current.position.y, 0.05 + T.current.eyePY, sp*2)
    }
    if (lEye.current) updateE(lEye)
    if (rEye.current) updateE(rEye)

    if (lBrow.current) {
      lBrow.current.position.y = L(lBrow.current.position.y, T.current.browLY, sp*2)
      lBrow.current.rotation.z = L(lBrow.current.rotation.z, T.current.browLZ, sp*2)
    }
    if (rBrow.current) {
      rBrow.current.position.y = L(rBrow.current.position.y, T.current.browRY, sp*2)
      rBrow.current.rotation.z = L(rBrow.current.rotation.z, T.current.browRZ, sp*2)
    }
  })

  return (
    <group ref={root} position={[0, -0.4, 0]}>

      {/* Main Body */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow material={M_body}>
          <capsuleGeometry args={[0.38, 0.5, 32, 32]} />
        </mesh>
      </group>

      {/* Head / Visor */}
      <group ref={head} position={[0, 0.65, 0]}>
        
        {/* Solid glossy visor, perfectly dark and reflective */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow material={M_visor}>
          <capsuleGeometry args={[0.36, 0.15, 32, 32]} />
        </mesh>

        {/* LED Screen floating slightly off the surface to avoid any clipping */}
        <group position={[0, 0.02, 0.365]} rotation={[-0.05, 0, 0]}>
          
          {/* Expressive Eyebrows */}
          <mesh ref={lBrow} position={[-0.14, 0.15, 0]} material={M_led}>
            <capsuleGeometry args={[0.015, 0.08, 8, 8]} />
            <group rotation={[0, 0, PI/2]} />
          </mesh>
          <mesh ref={rBrow} position={[ 0.14, 0.15, 0]} material={M_led}>
            <capsuleGeometry args={[0.015, 0.08, 8, 8]} />
            <group rotation={[0, 0, PI/2]} />
          </mesh>

          {/* Big Cartoon Eyes */}
          <mesh ref={lEye} position={[-0.14, 0.05, 0]} material={M_led}>
            <capsuleGeometry args={[0.038, 0.05, 16, 16]} />
          </mesh>
          <mesh ref={rEye} position={[ 0.14, 0.05, 0]} material={M_led}>
            <capsuleGeometry args={[0.038, 0.05, 16, 16]} />
          </mesh>

          {/* Sharp Digital Mouth */}
          <mesh ref={mouth} position={[0, -0.08, 0]} material={M_led}>
             <boxGeometry args={[0.12, 0.025, 0.01]} />
          </mesh>
        </group>
      </group>

      {/* Magnetic Hands */}
      <group ref={lHand} position={[-0.5, -0.2, 0]} rotation={[0, 0, 0.2]}>
        <mesh castShadow material={M_body}>
          <capsuleGeometry args={[0.06, 0.2, 16, 16]} />
        </mesh>
        <mesh position={[0, -0.14, 0.04]} material={M_accent}>
          <sphereGeometry args={[0.02, 16, 16]} />
        </mesh>
      </group>

      <group ref={rHand} position={[0.5, -0.2, 0]} rotation={[0, 0, -0.2]}>
        <mesh castShadow material={M_body}>
          <capsuleGeometry args={[0.06, 0.2, 16, 16]} />
        </mesh>
        <mesh position={[0, -0.14, 0.04]} material={M_accent}>
          <sphereGeometry args={[0.02, 16, 16]} />
        </mesh>
      </group>

    </group>
  )
}
