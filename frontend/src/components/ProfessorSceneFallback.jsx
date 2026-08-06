import { useRef, useEffect } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Box, Sphere, OrbitControls } from "@react-three/drei"
import * as THREE from "three"

// Fallback 3D Professor (geometric shape) when GLB model is not available
function ProfessorFallback({ currentGesture, currentEmotion }) {
  const group = useRef()
  
  useFrame(() => {
    if (group.current) {
      // Add subtle floating animation
      group.current.position.y = Math.sin(Date.now() * 0.001) * 0.1
      
      // Gesture-based rotation
      const rotationSpeed = currentGesture === "excited" ? 0.05 : 
                           currentGesture === "talking" ? 0.02 : 0.005
      group.current.rotation.y += rotationSpeed
    }
  })

  return (
    <group ref={group}>
      {/* Head */}
      <Sphere args={[0.5, 32, 32]} position={[0, 1.2, 0]}>
        <meshStandardMaterial color="#f5a623" />
      </Sphere>
      
      {/* Body */}
      <Box args={[0.8, 1.2, 0.5]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#4a90e2" />
      </Box>
      
      {/* Left Arm */}
      <Box args={[0.2, 0.8, 0.2]} position={[-0.6, 0.5, 0]}>
        <meshStandardMaterial color="#e8e8e8" />
      </Box>
      
      {/* Right Arm */}
      <Box args={[0.2, 0.8, 0.2]} position={[0.6, 0.5, 0]}>
        <meshStandardMaterial color="#e8e8e8" />
      </Box>
      
      {/* Eyes */}
      <Sphere args={[0.1, 16, 16]} position={[-0.15, 1.4, 0.4]}>
        <meshStandardMaterial color="#000" />
      </Sphere>
      <Sphere args={[0.1, 16, 16]} position={[0.15, 1.4, 0.4]}>
        <meshStandardMaterial color="#000" />
      </Sphere>
      
      {/* Mouth */}
      <Box args={[0.4, 0.1, 0.1]} position={[0, 1, 0.45]}>
        <meshStandardMaterial color="#000" />
      </Box>
    </group>
  )
}

export default function ProfessorScene({ currentGesture, currentEmotion, isPlaying }) {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0.5, 3], fov: 45 }}
        style={{ background: "transparent" }}
      >
        {/* Lighting */}
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={1.2} castShadow />
        <pointLight position={[-3, 3, 3]} intensity={0.4} color="#b3d9ff" />
        
        {/* The Fallback Professor */}
        <ProfessorFallback
          currentGesture={currentGesture}
          currentEmotion={currentEmotion}
        />
        
        {/* Camera controls */}
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  )
}
