import { useMemo, useRef } from "react";
import Planet from "../components/Planet";
import { Canvas } from "@react-three/fiber";
import { Environment, Float, Lightformer } from "@react-three/drei";
import { useMediaQuery } from "react-responsive";
import AnimatedHeaderSection from "../components/AnimatedHeaderSection";
import { usePaperTear } from "../hooks/usePaperTear";

const Hero = () => {
  const isSmallMobile = useMediaQuery({ maxWidth: 639 });
  const isTablet = useMediaQuery({ minWidth: 640, maxWidth: 1023 });

  const stageRef = useRef(null);
  const revealCanvasRef = useRef(null);

  const { handlePointerMove, handlePointerLeave, unlockAudio } = usePaperTear(
    stageRef,
    revealCanvasRef,
    "/images/pex2.mp4"
  );

  const planetScale = useMemo(() => {
    if (isSmallMobile) return 0.45;
    if (isTablet) return 0.72;
    return 1;
  }, [isSmallMobile, isTablet]);

  const cameraConfig = useMemo(
    () => ({
      position: [0, 0, isSmallMobile ? -12 : -10],
      fov: isSmallMobile ? 20 : 17.5,
      near: 1,
      far: 25,
    }),
    [isSmallMobile]
  );

  const text = "I make creative websites that feels real";

  return (
    <section
      id="home"
      onPointerDown={unlockAudio}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-dvh bg-[#E5E4E1] select-none"
    >
      <div
        ref={stageRef}
        className="relative flex flex-col justify-end h-full w-full overflow-hidden"
      >
        <canvas
          ref={revealCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 w-full h-full"
        />

        <div className="relative z-20 pointer-events-none">
          <AnimatedHeaderSection
            subTitle="404 No Bugs Found"
            title="Sujal Garg"
            text={text}
            textColor="text-black"
          />
        </div>

        <figure
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 w-full h-dvh"
          style={{
            transform: isSmallMobile
              ? "translateY(-12%)"
              : isTablet
                ? "translateY(-5%)"
                : "translateY(0)",
          }}
        >
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={cameraConfig}
            gl={{
              antialias: true,
              powerPreference: "high-performance",
            }}
          >
            <ambientLight intensity={0.5} />

            <Float speed={0.8}>
              <Planet scale={planetScale} />
            </Float>

            <Environment resolution={isSmallMobile ? 128 : 256}>
              <group rotation={[-Math.PI / 3, 4, 1]}>
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[0, 5, -9]}
                  scale={10}
                />
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[0, 3, 1]}
                  scale={10}
                />
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[-5, -1, -1]}
                  scale={10}
                />
                <Lightformer
                  form="circle"
                  intensity={2}
                  position={[10, 1, 0]}
                  scale={16}
                />
              </group>
            </Environment>
          </Canvas>
        </figure>
      </div>
    </section>
  );
};

export default Hero;