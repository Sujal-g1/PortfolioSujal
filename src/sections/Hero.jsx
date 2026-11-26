import { useMemo } from "react"
import Planet from "../components/Planet"
import { Canvas } from "@react-three/fiber"
import { Environment, Float, Lightformer } from "@react-three/drei"
import { useMediaQuery } from "react-responsive"
import AnimatedHeaderSection from "../components/AnimatedHeaderSection"

const Hero = () => {
  const isSmallMobile = useMediaQuery({ maxWidth: 639 })
  const isTablet = useMediaQuery({ minWidth: 640, maxWidth: 1023 })

  const planetScale = useMemo(() => {
    if (isSmallMobile) return 0.45
    if (isTablet) return 0.72
    return 1
  }, [isSmallMobile, isTablet])

  const cameraConfig = useMemo(
    () => ({
      position: [0, 0, isSmallMobile ? -12 : -10],
      fov: isSmallMobile ? 20 : 17.5,
      near: 1,
      far: 25,
    }),
    [isSmallMobile]
  )

  const text = `I make creative websites that feels real`

  return (
    <section
      id="home"
      className="relative flex flex-col justify-end min-h-dvh w-full overflow-x-clip"
    >
      {/* name + intro */}
      <AnimatedHeaderSection
        subTitle={"404 No Bugs Found"}
        title={"Sujal Garg"}
        text={text}
        textColor={"text-black"}
      />

      {/* 3dmodel */}

    <figure
      aria-hidden="true"
      className="
        pointer-events-none
        absolute
        inset-x-0
        top-0
        -z-50
        w-full
        h-dvh
        sm:top-0
      "
      style={{
        transform: isSmallMobile
          ? 'translateY(-12%)'
          : isTablet
            ? 'translateY(-5%)'
            : 'translateY(0)',
      }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={cameraConfig}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.5} />

        <Float speed={0.8}>
          <Planet scale={planetScale} />
        </Float>

        <Environment resolution={isSmallMobile ? 128 : 256}>
          <group rotation={[-Math.PI / 3, 4, 1]}>
            <Lightformer form="circle" intensity={2} position={[0, 5, -9]} scale={10} />
            <Lightformer form="circle" intensity={2} position={[0, 3, 1]} scale={10} />
            <Lightformer form="circle" intensity={2} position={[-5, -1, -1]} scale={10} />
            <Lightformer form="circle" intensity={2} position={[10, 1, 0]} scale={16} />
          </group>
        </Environment>
      </Canvas>
    </figure>


    </section>
  )
}

export default Hero