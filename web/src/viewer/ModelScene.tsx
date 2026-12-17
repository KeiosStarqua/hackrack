import { Grid } from '@react-three/drei'
import { useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { DoubleSide, Plane, Vector3, type WebGLProgramParametersWithUniforms } from 'three'
import { CameraController } from './CameraController'
import { inspect, MeasurementTool } from './InspectionController'
import type { ModelMesh, Part, ViewportProps } from './types'

type Props = ViewportProps & { model: ModelMesh }

// A broad, soft reflection across the planar faces of the satin finish.
function satin(shader: WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    vec3 v = normalize(vViewPosition);
    vec3 r = reflect(-v, normal);
    float light = smoothstep(-0.26, 0.34, v.y * -1.0 + v.x * 0.6 + r.z * 0.08);
    outgoingLight *= mix(vec3(.52,.55,.61), vec3(1.24,1.25,1.26), light);
    outgoingLight += vec3(.056,.065,.078) * exp(-65. * pow(abs(v.y - 0.65*v.x + .21), 2.));
    outgoingLight += .105 * pow(1.0 - abs(dot(v, normal)), 3.0);
    if (diffuse.b - diffuse.r > 0.3) {
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(.10,.85,1.5), 0.85);
    }
    #include <opaque_fragment>
  `)
}

function Surface({ part, scene, hit, plane }: Pick<Props, 'scene'|'hit'> & { part: Part; plane?: Plane }) {
  const { id, geometry } = part
  const selected = scene.selection === id && !scene.present
  const ghost = scene.mode === 'Transparent'
  const wire = scene.mode === 'Wireframe'
  const clippingPlanes = plane ? [plane] : []
  const color = part.body ? (id === 'Frame' ? '#484f59' : id === 'DisplayPanel' ? '#343a42' : part.body.color)
    : id === 'panel' ? '#818e9e' : id.startsWith('rail') ? '#667487'
    : id.startsWith('hook') ? '#e1e8ef' : '#bdc7d3'
  return <mesh geometry={geometry} castShadow={!ghost && !wire} receiveShadow
    onClick={event => {
      if (scene.present) return
      const result = inspect(event, part, scene.measure ? scene.pick : 'Surface', plane)
      if (result) hit(result)
    }}>
    <meshStandardMaterial
      color={selected ? '#378cff' : wire ? '#94afd6' : color}
      metalness={0.34} roughness={0.64} side={DoubleSide}
      onBeforeCompile={satin} clipShadows clippingPlanes={clippingPlanes}
      transparent={ghost} opacity={ghost ? 0.34 : 1} depthWrite={!ghost}
      wireframe={wire} emissive={selected ? '#1042a0' : '#000000'} />
    {scene.mode === 'Solid' && !selected && <lineSegments raycast={() => null}>
      <edgesGeometry args={[geometry, 26]} />
      <lineBasicMaterial clippingPlanes={clippingPlanes} color="#e5f1ff" transparent opacity={0.19} depthWrite={false}/>
    </lineSegments>}
    {(scene.mode === 'Shaded + edges' || ghost || selected) &&
      <lineSegments raycast={() => null}>
        <edgesGeometry args={[geometry, 20]} />
        <lineBasicMaterial clippingPlanes={clippingPlanes} color={selected ? '#8bd5ff' : ghost ? '#acccff' : '#273445'} />
      </lineSegments>}
  </mesh>
}

export function ModelScene(props: Props) {
  const { model, scene, hit } = props
  const { section, hidden, selection, bounds, light, present } = scene
  const plane = useMemo(() => {
    if (!section) return
    const { axis, flip, ratio } = section
    const normal = new Vector3()
    normal[axis] = flip ? 1 : -1
    return new Plane(normal, -normal[axis] * (model.bounds.min[axis] +
      ratio * (model.bounds.max[axis] - model.bounds.min[axis])))
  }, [section, model])
  // Orbit, pan and zoom leave the object and studio lights stationary.
  const gl = useThree(state => state.gl)
  useLayoutEffect(() => {
    const previous = gl.shadowMap.autoUpdate
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => { gl.shadowMap.autoUpdate = previous }
  }, [gl, hidden, plane, scene.mode, model])

  const box = model.parts.find(p => p.id === selection)?.bounds ?? model.bounds
  const floor = model.bounds.min.y - 9
  return <>
    <CameraController {...props}/>
    <hemisphereLight args={['#eff5ff', '#71757c', 1.25]} />
    <directionalLight position={[-180, 245, 380]} intensity={3.25} castShadow
      shadow-mapSize={[2048, 2048]} shadow-radius={4.5} shadow-bias={-0.0009}
      shadow-normalBias={0.5} shadow-camera-left={-220} shadow-camera-right={220}
      shadow-camera-top={220} shadow-camera-bottom={-220} shadow-camera-far={900} />
    <directionalLight position={[300, 90, -180]} color="#c1daff" intensity={2.2} />
    <directionalLight position={[100, -60, 340]} color="#deebff" intensity={0.75} />
    <directionalLight position={[-50, 140, -300]} intensity={1.8} />
    {model.parts.filter(part => !hidden.includes(part.id)).map(part =>
      <Surface key={part.id} {...{ part, scene, hit, plane }} />)}
    {bounds && !present && <box3Helper key={selection ?? 'all'} args={[box, 0x438aff]} />}
    {!present && <MeasurementTool points={scene.points} />}
    {scene.grid && !present && <>
      <Grid position={[0, floor, 0]} args={[1800, 1800]} cellSize={24} sectionSize={120}
        cellThickness={0.52} sectionThickness={0.8} cellColor={light ? '#a6afbe' : '#414650'}
        sectionColor={light ? '#919aa8' : '#525b68'} fadeDistance={630} fadeStrength={1.7} fadeFrom={0} />
      <mesh position={[0, floor + 0.1, 0]} rotation={[-Math.PI/2, 0, 0]} receiveShadow>
        <planeGeometry args={[1200, 1200]} />
        <shadowMaterial opacity={0.13} transparent depthWrite={false}/>
      </mesh>
    </>}
  </>
}
