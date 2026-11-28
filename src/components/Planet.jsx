
import { useRef, useEffect } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'

const Planet = (props) => {
  const shapeContainer = useRef(null)
  const sphereContainer = useRef(null)
  const ringContainer = useRef(null)
  const mouseGroup = useRef(null)

  const mouse = useRef({ x: 0, y: 0 })

  const { nodes, materials } = useGLTF('/models/Planet.glb')

  // Inside Planet(props)
useEffect(() => {
  if (nodes && materials && props.onLoaded) {
    props.onLoaded()
  }
}, [nodes, materials, props.onLoaded])

  // Listen to mouse movement across the entire browser
  useEffect(() => {
    const handleMouseMove = (event) => {
      mouse.current.x =
        (event.clientX / window.innerWidth) * 2 - 1

      mouse.current.y =
        -(event.clientY / window.innerHeight) * 2 + 1
    }

    window.addEventListener('pointermove', handleMouseMove)

    return () => {
      window.removeEventListener('pointermove', handleMouseMove)
    }
  }, [])

  // Smooth mouse-follow animation
  useFrame((state, delta) => {
    if (!mouseGroup.current) return

    const targetX = mouse.current.y * 0.25
    const targetY = mouse.current.x * 0.35

    const smoothness = 1 - Math.exp(-3 * delta)

    mouseGroup.current.rotation.x +=
      (targetX - mouseGroup.current.rotation.x) * smoothness

    mouseGroup.current.rotation.y +=
      (targetY - mouseGroup.current.rotation.y) * smoothness
  })

  // Existing GSAP entrance animation
  useGSAP(() => {
    const tl = gsap.timeline()

    tl.from(shapeContainer.current.position, {
      y: 5,
      duration: 3,
      ease: 'circ.out'
    })

    tl.from(sphereContainer.current.rotation, {
      x: 0,
      y: Math.PI,
      z: -Math.PI,
      duration: 10,
      ease: 'power1.inOut'
    }, '-=25%')

    tl.from(ringContainer.current.position, {
      x: 0.8,
      y: 0,
      z: 0,
      duration: 10,
      ease: 'power1.inOut'
    }, '<')

  }, [])

  return (
    <group ref={shapeContainer} {...props} dispose={null}>

      {/* Mouse controlled parent group */}
      <group ref={mouseGroup}>

        <group ref={sphereContainer}>
          <mesh
            castShadow
            receiveShadow
            geometry={nodes.Sphere.geometry}
            material={materials['Material.002']}
            rotation={[0, 0, 0.741]}
          />

          <mesh
            castShadow
            receiveShadow
            geometry={nodes.Sphere2.geometry}
            material={materials['Material.001']}
            position={[0.647, 1.03, -0.724]}
            rotation={[0, 0, 0.741]}
            scale={0.223}
          />
        </group>

        <mesh
          ref={ringContainer}
          castShadow
          receiveShadow
          geometry={nodes.Ring.geometry}
          material={materials['Material.001']}
          rotation={[-0.124, 0.123, -0.778]}
          scale={2}
        />

      </group>
    </group>
  )
}

useGLTF.preload('/models/Planet.glb')

export default Planet
