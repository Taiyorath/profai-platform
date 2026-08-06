import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Float, Environment, Stars } from '@react-three/drei'
import Professor3D from './Professor3D'
import Robo23D from './Robo23D'
import Tamauz3D from './Tamauz3D'

function Lights() {
  return (
    <>
      <ambientLight intensity={0.55} color="#ddeeff" />
      <directionalLight
        position={[3.5, 6, 4]}
        intensity={1.6}
        color="#FFF8E7"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-4, 1, -3]} intensity={0.9} color="#93C5FD" />
      <pointLight position={[0, -2, 3]} intensity={0.45} color="#FDE68A" />
      <pointLight position={[0, -1.8, 0.5]} intensity={0.6} color="#3B82F6" distance={3} decay={2} />
    </>
  )
}

export default function ProfessorScene({ currentGesture, currentEmotion, isPlaying, teacherModel }) {
  const cameraPos = [0, 0.18, 3.8] // Default for procedural bots
  const cameraFov = 40

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: cameraPos, fov: cameraFov }}
        shadows
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: 3,
          toneMappingExposure: 1.05,
        }}
        style={{ background: 'transparent' }}
      >
        <Stars radius={50} depth={40} count={500} factor={1.8} fade speed={0.3} />
        <Lights />
        <Environment preset="studio" />

        <Suspense fallback={null}>
          <Float speed={1.4} rotationIntensity={0.06} floatIntensity={0.12}>
            {teacherModel === 'tamauz' ? (
              <Tamauz3D
                gesture={currentGesture}
                emotion={currentEmotion}
                isPlaying={isPlaying}
              />
            ) : teacherModel === 'robo2' ? (
              <Robo23D
                gesture={currentGesture}
                emotion={currentEmotion}
                isPlaying={isPlaying}
              />
            ) : (
              <Professor3D
                gesture={currentGesture}
                emotion={currentEmotion}
                isPlaying={isPlaying}
              />
            )}
          </Float>

          {/* Soft shadow underneath character */}
          <ContactShadows
            position={[0, -1.58, 0]}
            opacity={0.6}
            scale={4}
            blur={3}
            far={5}
            color="#1E40AF"
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
