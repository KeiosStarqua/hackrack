import { Suspense, useEffect, useMemo } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { PerspectiveCamera, Vector3, type BufferGeometry } from 'three'
import { useViewerStore } from './viewerStore'

const CAMERA_DIRECTION = new Vector3(0.42, 0.3, 1).normalize()
const MODEL_RADIUS = 175
const FOV_PADDING = 1.1

function fitCamera(camera: PerspectiveCamera, width: number, height: number) {
  const aspect = width / Math.max(height, 1)
  const verticalFov = (camera.fov * Math.PI) / 180
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect)
  const fov = Math.min(verticalFov, horizontalFov)
  const distance = (MODEL_RADIUS / Math.sin(fov / 2)) * FOV_PADDING

  camera.position.copy(CAMERA_DIRECTION).multiplyScalar(distance)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
}

function CameraRig() {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const resetSignal = useViewerStore((state) => state.resetSignal)
  const autoRotate = useViewerStore((state) => state.autoRotate)

  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      fitCamera(camera, size.width, size.height)
    }
  }, [camera, size.width, size.height, resetSignal])

  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={1.4}
      minDistance={180}
      maxDistance={900}
      target={[0, 0, 0]}
    />
  )
}

function RackMesh({ url }: { url: string }) {
  const source = useLoader(STLLoader, url) as BufferGeometry
  const wireframe = useViewerStore((state) => state.wireframe)

  const geometry = useMemo(() => {
    const clone = source.clone()
    clone.center()
    clone.computeVertexNormals()
    return clone
  }, [source])

  useEffect(() => {
    return () => geometry.dispose()
  }, [geometry])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color="#2c3543"
        metalness={0.55}
        roughness={0.36}
        wireframe={wireframe}
      />
    </mesh>
  )
}

function LoaderFallback() {
  return (
    <Html center>
      <div className="viewer-status">Loading model…</div>
    </Html>
  )
}

export function ViewerScene({ url }: { url: string }) {
  return (
    <>
      <hemisphereLight args={['#dbeafe', '#0b1220', 0.9]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[220, 320, 420]}
        intensity={2.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-260, 80, 180]} color="#4f8fff" intensity={2.2} />
      <directionalLight position={[120, -180, -260]} color="#2563eb" intensity={1.4} />
      <Suspense fallback={<LoaderFallback />}>
        <RackMesh url={url} />
      </Suspense>
      <CameraRig />
    </>
  )
}
