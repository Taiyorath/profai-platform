import { useEffect, useRef } from 'react'

// ── Colour palette ───────────────────────────────────────────────────────────
const SKIN   = '#FBBF24'
const SKIN_D = '#F59E0B'
const SHIRT  = '#2563EB'
const SHIRT_D= '#1D4ED8'
const TIE    = '#EF4444'
const TIE_K  = '#DC2626'
const PANT   = '#1E3A5F'
const SHOE   = '#111827'
const WHITE  = '#FFFFFF'
const BLACK  = '#000000'

export default function MascotProfessor({ currentGesture, currentEmotion, isPlaying }) {
  const canvasRef = useRef(null)
  const rafRef    = useRef(null)
  const t         = useRef(0)
  const mouthOpen = useRef(0)   // 0–1 for lip-sync
  const gestureRef = useRef(currentGesture)
  const emotionRef = useRef(currentEmotion)
  const playRef    = useRef(isPlaying)

  // keep live refs so the RAF closure sees latest props without re-mount
  useEffect(() => { gestureRef.current  = currentGesture  }, [currentGesture])
  useEffect(() => { emotionRef.current  = currentEmotion  }, [currentEmotion])
  useEffect(() => { playRef.current     = isPlaying       }, [isPlaying])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const W = canvas.width
    const H = canvas.height

    // ── Helpers ───────────────────────────────────────────────────────────
    const lerp = (a, b, s) => a + (b - a) * s

    function pill(ctx, x, y, w, h, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(x - w / 2, y - h / 2, w, h, r)
      ctx.fill()
    }

    function circle(ctx, x, y, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }

    // ── Mouth lip-sync ─────────────────────────────────────────────────────
    function updateMouth() {
      if (playRef.current) {
        // oscillate between 0 and 1 at ~4 Hz; add noise via sin harmonics
        mouthOpen.current = Math.max(0,
          0.55 * Math.sin(t.current * 7.5) +
          0.25 * Math.sin(t.current * 11.3 + 1.2) +
          0.15 * Math.sin(t.current * 3.1)
        )
      } else {
        mouthOpen.current = lerp(mouthOpen.current, 0, 0.12) // close smoothly
      }
    }

    // ── Draw background glow ───────────────────────────────────────────────
    function drawBg() {
      const pulse = playRef.current
        ? 0.5 + 0.25 * Math.sin(t.current * 2)
        : 0.18
      const grad = ctx.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H * 0.45, 200)
      grad.addColorStop(0, `rgba(37,99,235,${pulse * 0.55})`)
      grad.addColorStop(0.5, `rgba(14,165,233,${pulse * 0.18})`)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)
    }

    // ── Draw particles ─────────────────────────────────────────────────────
    function drawParticles(gesture, emotion) {
      if (emotion === 'excited' || gesture === 'celebrate') {
        for (let i = 0; i < 5; i++) {
          const px = W / 2 + Math.sin(t.current * 1.8 + i * 1.26) * 90
          const py = H * 0.3 + Math.cos(t.current * 2.3 + i * 0.9) * 60 - (t.current * 15 % 80)
          const alpha = 0.6 + 0.4 * Math.sin(t.current * 3 + i)
          circle(ctx, px, py, 5 + 3 * Math.sin(t.current + i), `rgba(251,191,36,${alpha})`)
        }
      }
      if (gesture === 'confused') {
        for (let i = 0; i < 3; i++) {
          const px = W / 2 + 70 + Math.sin(t.current * 1.2 + i) * 20
          const py = H * 0.25 - ((t.current * 25 + i * 30) % 70)
          ctx.fillStyle = `rgba(148,163,184,${0.7 - (((t.current * 25 + i * 30) % 70) / 70) * 0.6})`
          ctx.font = 'bold 16px sans-serif'
          ctx.fillText('?', px, py)
        }
      }
      if (gesture === 'thinking') {
        for (let i = 0; i < 3; i++) {
          const r = 5 + i * 5
          const px = W / 2 + 58 + i * 18
          const py = H * 0.27 - i * 18
          circle(ctx, px, py, r, `rgba(148,163,184,${0.3 + 0.1 * i})`)
        }
      }
    }

    // ── Arm helper ─────────────────────────────────────────────────────────
    function drawArm(ctx, side, angle, foreAngle, cx, cy) {
      // side: 1=right, -1=left
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(angle * side)

      // upper arm
      ctx.fillStyle = SHIRT
      ctx.beginPath()
      ctx.roundRect(-7, 0, 14, 42, 6)
      ctx.fill()

      ctx.translate(0, 42)
      ctx.rotate(foreAngle * side)

      // forearm
      ctx.fillStyle = SKIN
      ctx.beginPath()
      ctx.roundRect(-6, 0, 12, 36, 5)
      ctx.fill()

      // hand
      circle(ctx, 0, 38, 10, SKIN)
      circle(ctx, 0, 38, 9, SKIN_D)

      ctx.restore()
    }

    // ── Main draw ──────────────────────────────────────────────────────────
    function draw() {
      ctx.clearRect(0, 0, W, H)
      t.current += 0.016
      updateMouth()

      const gesture = gestureRef.current || 'idle'
      const emotion = emotionRef.current || 'neutral'
      const playing = playRef.current

      drawBg()
      drawParticles(gesture, emotion)

      const bob    = Math.sin(t.current * (playing ? 2.2 : 1.0)) * (playing ? 6 : 3)
      const cx     = W / 2
      const baseY  = H * 0.52 + bob

      // ── Compute gesture params ───────────────────────────────────────────
      let lAngle = 0.15, lFore = 0.1,   // left arm upper / forearm rotation (from body)
          rAngle = -0.15, rFore = -0.1  // right arm (mirrored)

      switch (gesture) {
        case 'explaining':
          lAngle = -0.6 + 0.35 * Math.sin(t.current * 3.5)
          rAngle = 0.6 + 0.35 * Math.sin(t.current * 3.5 + Math.PI)
          lFore  = 0.3 + 0.15 * Math.sin(t.current * 3.5)
          rFore  = -0.3 - 0.15 * Math.sin(t.current * 3.5)
          break
        case 'pointing':
          rAngle = -0.9 - 0.05 * Math.sin(t.current * 2)
          rFore  = -0.5
          lAngle = 0.25
          break
        case 'thinking':
          rAngle = -0.6
          rFore  = -0.9    // hand up near chin
          lAngle = 0.2
          break
        case 'excited':
          lAngle = -0.9 + 0.1 * Math.sin(t.current * 5)
          rAngle =  0.9 - 0.1 * Math.sin(t.current * 5)
          lFore  =  0.2
          rFore  = -0.2
          break
        case 'celebrate':
          lAngle = -1.1 + 0.15 * Math.sin(t.current * 6)
          rAngle =  1.1 - 0.15 * Math.sin(t.current * 6)
          lFore  =  0.1
          rFore  = -0.1
          break
        case 'presenting':
          lAngle = -0.5
          lFore  =  0.2
          rAngle =  0.2
          break
        case 'confused':
          lAngle =  0.5 + 0.1 * Math.sin(t.current * 2)
          rAngle = -0.5 + 0.1 * Math.sin(t.current * 2)
          break
        case 'walking':
          lAngle = 0.3 * Math.sin(t.current * 3)
          rAngle = 0.3 * Math.sin(t.current * 3 + Math.PI)
          break
        case 'talking':
          lAngle = 0.1 + 0.08 * Math.sin(t.current * 4)
          rAngle = -0.1 - 0.08 * Math.sin(t.current * 4 + 1)
          break
        default: // idle
          lAngle = 0.12 + 0.04 * Math.sin(t.current)
          rAngle = -0.12 + 0.04 * Math.sin(t.current + 1)
      }

      // ── LEGS ─────────────────────────────────────────────────────────────
      const legSwing = gesture === 'walking' ? Math.sin(t.current * 3) * 0.18 : 0
      const legY = baseY + 68

      // Left leg
      ctx.save()
      ctx.translate(cx - 18, legY)
      ctx.rotate(legSwing)
      pill(ctx, 0, 28, 20, 60, 8, PANT)
      pill(ctx, 0, 64, 22, 18, 5, SHOE)
      ctx.restore()

      // Right leg
      ctx.save()
      ctx.translate(cx + 18, legY)
      ctx.rotate(-legSwing)
      pill(ctx, 0, 28, 20, 60, 8, PANT)
      pill(ctx, 0, 64, 22, 18, 5, SHOE)
      ctx.restore()

      // ── BODY / TORSO ──────────────────────────────────────────────────────
      // Shirt
      ctx.fillStyle = SHIRT
      ctx.beginPath()
      ctx.ellipse(cx, baseY + 28, 44, 58, 0, 0, Math.PI * 2)
      ctx.fill()

      // Shirt shadow
      ctx.fillStyle = SHIRT_D
      ctx.beginPath()
      ctx.ellipse(cx, baseY + 48, 44, 38, 0, 0, Math.PI * 2)
      ctx.fill()

      // Shirt collar / v-neck
      ctx.fillStyle = WHITE
      ctx.beginPath()
      ctx.moveTo(cx, baseY - 12)
      ctx.lineTo(cx - 14, baseY)
      ctx.lineTo(cx, baseY + 22)
      ctx.lineTo(cx + 14, baseY)
      ctx.closePath()
      ctx.fill()

      // Tie
      ctx.fillStyle = TIE
      ctx.beginPath()
      ctx.moveTo(cx - 6, baseY + 2)
      ctx.lineTo(cx + 6, baseY + 2)
      ctx.lineTo(cx + 9, baseY + 36)
      ctx.lineTo(cx, baseY + 44)
      ctx.lineTo(cx - 9, baseY + 36)
      ctx.closePath()
      ctx.fill()
      // Tie knot
      ctx.fillStyle = TIE_K
      ctx.beginPath()
      ctx.ellipse(cx, baseY + 4, 8, 6, 0, 0, Math.PI * 2)
      ctx.fill()

      // ── ARMS ──────────────────────────────────────────────────────────────
      drawArm(ctx, -1, lAngle, lFore, cx - 42, baseY - 16)
      drawArm(ctx,  1, rAngle, rFore, cx + 42, baseY - 16)

      // ── NECK ──────────────────────────────────────────────────────────────
      const headTilt = gesture === 'thinking' ? 0.1
                     : gesture === 'confused' ? 0.12 * Math.sin(t.current * 2)
                     : 0
      pill(ctx, cx, baseY - 26, 22, 24, 10, SKIN)

      // ── HEAD ──────────────────────────────────────────────────────────────
      ctx.save()
      ctx.translate(cx, baseY - 68)
      ctx.rotate(headTilt)

      // Head shape
      ctx.fillStyle = SKIN
      ctx.beginPath()
      ctx.ellipse(0, 0, 48, 54, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = SKIN_D
      ctx.lineWidth = 2
      ctx.stroke()

      // ── HAIR ────────────────────────────────────────────────────────────
      ctx.fillStyle = '#1E293B'
      ctx.beginPath()
      ctx.ellipse(0, -38, 46, 20, 0, Math.PI, 0)
      ctx.fill()
      // Side hair
      ctx.beginPath()
      ctx.ellipse(-42, -20, 10, 22, -0.3, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(42, -20, 10, 22, 0.3, 0, Math.PI * 2)
      ctx.fill()

      // ── GLASSES ─────────────────────────────────────────────────────────
      ctx.strokeStyle = '#374151'
      ctx.lineWidth = 2.5
      // Left lens
      ctx.strokeRect(-36, -18, 26, 18)
      // Right lens
      ctx.strokeRect(10, -18, 26, 18)
      // Bridge
      ctx.beginPath()
      ctx.moveTo(-10, -9)
      ctx.lineTo(10, -9)
      ctx.stroke()
      // Temples
      ctx.beginPath()
      ctx.moveTo(-44, -9)
      ctx.lineTo(-50, -12)
      ctx.moveTo(36, -9)
      ctx.lineTo(42, -12)
      ctx.stroke()

      // ── EYES ────────────────────────────────────────────────────────────
      const eyeShiftX = gesture === 'pointing' ? 5 : 0
      const eyeShiftY = gesture === 'thinking' ? -5
                      : emotion === 'excited'  ? -3 : 0

      // Whites
      circle(ctx, -23, -6 + eyeShiftY, 9, WHITE)
      circle(ctx, 23, -6 + eyeShiftY, 9, WHITE)

      // Pupils
      const pupilColor = emotion === 'excited' ? '#1D4ED8'
                       : emotion === 'curious' ? '#7C3AED' : BLACK
      circle(ctx, -23 + eyeShiftX, -6 + eyeShiftY, 5, pupilColor)
      circle(ctx, 23 + eyeShiftX, -6 + eyeShiftY, 5, pupilColor)
      // Shine
      circle(ctx, -20 + eyeShiftX, -9 + eyeShiftY, 2, WHITE)
      circle(ctx, 26 + eyeShiftX, -9 + eyeShiftY, 2, WHITE)

      // ── EYEBROWS ────────────────────────────────────────────────────────
      ctx.strokeStyle = '#1E293B'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'

      const browL_y  = emotion === 'excited'  ? -21
                     : emotion === 'serious'  ? -19
                     : emotion === 'curious'  ? -22 : -20
      const browR_y  = emotion === 'curious'  ? -18 : browL_y
      const browTilt = emotion === 'serious'  ? 0.15 : 0

      ctx.save()
      ctx.translate(-23, browL_y)
      ctx.rotate(-browTilt)
      ctx.beginPath()
      ctx.moveTo(-11, 0)
      ctx.lineTo(11, 0)
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.translate(23, browR_y)
      ctx.rotate(browTilt)
      ctx.beginPath()
      ctx.moveTo(-11, 0)
      ctx.lineTo(11, 0)
      ctx.stroke()
      ctx.restore()

      // ── MOUTH / LIP SYNC ────────────────────────────────────────────────
      const mOpen = mouthOpen.current
      const mY    = 18

      if (emotion === 'excited' && !playing) {
        // Big grin
        ctx.strokeStyle = BLACK
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(0, mY - 4, 20, 0.15, Math.PI - 0.15)
        ctx.stroke()
        // Teeth
        ctx.fillStyle = WHITE
        ctx.beginPath()
        ctx.arc(0, mY - 4, 16, 0.2, Math.PI - 0.2)
        ctx.fill()
      } else if (emotion === 'sad' && !playing) {
        ctx.strokeStyle = BLACK
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(0, mY + 12, 18, Math.PI + 0.3, -0.3)
        ctx.stroke()
      } else if (playing) {
        // Lip-sync: vertically animated oval
        const openAmt = mOpen * 18
        ctx.fillStyle = '#7C2D12'  // inside mouth
        ctx.beginPath()
        ctx.ellipse(0, mY + openAmt * 0.3, 14 + openAmt * 0.3, 4 + openAmt, 0, 0, Math.PI * 2)
        ctx.fill()
        // Upper lip
        ctx.fillStyle = SKIN_D
        ctx.beginPath()
        ctx.ellipse(0, mY - 1, 15, 4, 0, 0, Math.PI * 2)
        ctx.fill()
        // Teeth visible when open enough
        if (mOpen > 0.3) {
          ctx.fillStyle = WHITE
          ctx.beginPath()
          ctx.ellipse(0, mY + 2, 11, 3, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      } else {
        // Neutral small smile
        ctx.strokeStyle = BLACK
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(0, mY - 4, 10, 0.2, Math.PI - 0.2)
        ctx.stroke()
      }

      // ── MUSTACHE / BEARD (professor style) ──────────────────────────────
      ctx.fillStyle = '#374151'
      ctx.beginPath()
      ctx.ellipse(-8, 12, 9, 4, -0.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(8, 12, 9, 4, 0.1, 0, Math.PI * 2)
      ctx.fill()

      ctx.restore() // end head

      // ── GESTURE LABEL ───────────────────────────────────────────────────
      const gestureLabels = {
        idle: '😌 Idle', talking: '🗣️ Talking', thinking: '🤔 Thinking',
        excited: '🔥 Excited', explaining: '👐 Explaining', pointing: '👆 Pointing',
        confused: '❓ Confused', celebrate: '🎉 Celebrating', walking: '🚶 Walking',
        presenting: '📊 Presenting'
      }

      rafRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, []) // runs once; refs keep it live

  const gesture = currentGesture || 'idle'
  const emotion = currentEmotion || 'neutral'

  const gestureLabels = {
    idle: '😌 Idle', talking: '🗣️ Talking', thinking: '🤔 Thinking',
    excited: '🔥 Excited', explaining: '👐 Explaining', pointing: '👆 Pointing',
    confused: '❓ Confused', celebrate: '🎉 Celebrating', walking: '🚶 Walking',
    presenting: '📊 Presenting'
  }
  const emotionColors = {
    neutral: '#94A3B8', excited: '#F59E0B', curious: '#8B5CF6',
    serious: '#EF4444', amused: '#10B981', surprised: '#06B6D4'
  }

  return (
    <div className="w-full h-full flex items-center justify-center relative overflow-hidden">
      {/* Animated background rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {isPlaying && (
          <>
            <div style={{
              width: 300, height: 300,
              borderRadius: '50%',
              border: '1px solid rgba(37,99,235,0.25)',
              animation: 'ping 2s cubic-bezier(0,0,0.2,1) infinite',
              position: 'absolute'
            }} />
            <div style={{
              width: 240, height: 240,
              borderRadius: '50%',
              border: '1px solid rgba(14,165,233,0.2)',
              animation: 'ping 2s cubic-bezier(0,0,0.2,1) infinite',
              animationDelay: '0.5s',
              position: 'absolute'
            }} />
          </>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={480}
        height={620}
        style={{ maxWidth: '100%', maxHeight: '100%', filter: 'drop-shadow(0 8px 32px rgba(37,99,235,0.35))' }}
      />

      {/* HUD badges */}
      <div style={{
        position: 'absolute', top: 12, left: 12,
        background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)',
        borderRadius: 20, padding: '4px 12px',
        fontSize: 12, color: '#CBD5E1',
        border: '1px solid rgba(255,255,255,0.1)'
      }}>
        {gestureLabels[gesture] || gesture}
      </div>

      <div style={{
        position: 'absolute', top: 12, right: 12,
        background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)',
        borderRadius: 20, padding: '4px 12px',
        fontSize: 12, color: emotionColors[emotion] || '#CBD5E1',
        border: `1px solid ${emotionColors[emotion] || '#334155'}44`
      }}>
        💭 {emotion}
      </div>

      {isPlaying && (
        <div style={{
          position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
          display: 'flex', gap: 4, alignItems: 'flex-end', height: 20
        }}>
          {[0,1,2,3,4].map(i => (
            <div key={i} style={{
              width: 4,
              background: `hsl(${210 + i * 10}, 80%, 60%)`,
              borderRadius: 2,
              animation: `soundBar 0.6s ease-in-out infinite`,
              animationDelay: `${i * 0.1}s`,
              height: `${8 + i * 3}px`
            }} />
          ))}
        </div>
      )}

      <style>{`
        @keyframes ping {
          75%, 100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes soundBar {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(2.5); }
        }
      `}</style>
    </div>
  )
}
