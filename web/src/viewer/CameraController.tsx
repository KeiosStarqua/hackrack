import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  Box3, MathUtils, MOUSE, OrthographicCamera, PerspectiveCamera, Quaternion, TOUCH, Vector3,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Command, ModelMesh, Pose, View, ViewportProps } from './types'

const views: Record<View | 'Reset', number[]> = {
  Reset: [0.48, 0.38, 1], Isometric: [1, 1, 1],
  Front: [0, 0, 1], Back: [0, 0, -1], Left: [-1, 0, 0], Right: [1, 0, 0],
  Top: [0, 1, 0.0001], Bottom: [0, -1, 0.0001],
}
const tangent = Math.tan(MathUtils.degToRad(15))

// Project all eight bounds corners. Depth matters for a close perspective fit.
function fit(box: Box3, direction: Vector3, width: number, height: number, ortho: boolean) {
  const target = box.getCenter(new Vector3())
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), direction).normalize()
  const up = new Vector3().crossVectors(direction, right)
  const w = width * (width < 700 ? 0.86 : 0.76)
  const h = Math.min(height * (height < 560 ? 0.68 : 0.78),
    height - (width < 681 && height > 550 ? 244 : height > 550 ? 175 : 110))
  let distance = 1
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) {
    for (const z of [box.min.z, box.max.z]) {
      const p = new Vector3(x, y, z).sub(target)
      const extent = Math.max(Math.abs(p.dot(right)) / w, Math.abs(p.dot(up)) / h)
      distance = Math.max(distance, extent * height / tangent + (ortho ? 0 : p.dot(direction)))
    }
  }
  return { target, distance }
}

type Props = Pick<ViewportProps, 'scene' | 'camera' | 'orientation' | 'initial'> & { model: ModelMesh }

export function CameraController({ scene, camera: api, orientation, initial, model }: Props) {
  const { gl, size, set, invalidate } = useThree()
  const { width, height } = size
  const { ortho, rotate, nav, hidden, present } = scene
  const camera = useMemo(() => ortho
    ? new OrthographicCamera(-1, 1, 1, -1, 0.1, 20000)
    : new PerspectiveCamera(30, 1, 0.1, 20000), [ortho])
  const controls = useMemo(() => new OrbitControls(camera), [camera])
  const last = useRef<{ pose: Pose; ortho: boolean; height: number } | null>(null)
  const transition = useRef<((delta: number) => void) | null>(null)
  const visible = useMemo(() => {
    const box = new Box3()
    for (const part of model.parts) if (!hidden.includes(part.id)) box.union(part.bounds)
    return box.isEmpty() ? model.bounds : box
  }, [model, hidden])

  useLayoutEffect(() => {
    set({ camera })
    controls.connect(gl.domElement)
    controls.minDistance = 1
    controls.maxDistance = 8000
    controls.minZoom = 0.05
    controls.maxZoom = 250
    controls.enableDamping = true
    controls.dampingFactor = 0.16
    controls.autoRotateSpeed = 1.2
    const refresh = () => invalidate()
    controls.addEventListener('change', refresh)
    controls.addEventListener('start', () => { transition.current = null })
    return () => {
      controls.removeEventListener('change', refresh)
      controls.dispose()
    }
  }, [camera, controls, gl, invalidate, set])

  useLayoutEffect(() => {
    transition.current = null
    if (camera instanceof PerspectiveCamera) camera.aspect = width / height
    else Object.assign(camera, { left: -width/2, right: width/2, top: height/2, bottom: -height/2 })
    const old = last.current
    const pose = old?.pose ?? initial
    if (pose && (!old || old.ortho !== ortho)) {
      camera.position.fromArray(pose.position)
      controls.target.fromArray(pose.target)
      camera.zoom = pose.zoom
      if (old) {
        const offset = camera.position.clone().sub(controls.target)
        camera.zoom = ortho ? height / (2 * tangent * offset.length()) : 1
        if (!ortho) camera.position.copy(controls.target).add(offset.setLength(old.height / (2 * tangent * pose.zoom)))
      }
    } else {
      const dir = old ? new Vector3().fromArray(old.pose.position).sub(new Vector3().fromArray(old.pose.target)).normalize()
        : new Vector3().fromArray(views.Reset).normalize()
      const { distance, target } = fit(model.bounds, dir, width, height, ortho)
      controls.target.copy(target)
      camera.position.copy(target).addScaledVector(dir, ortho ? 650 : distance)
      camera.zoom = ortho ? height / (2 * tangent * distance) : 1
    }
    camera.updateProjectionMatrix()
    controls.update()
    invalidate()
    return () => {
      last.current = { ortho, height, pose: {
        position: camera.position.toArray(), target: controls.target.toArray(), zoom: camera.zoom,
      } }
    }
  }, [width, height, camera, controls, model, initial, invalidate, ortho])

  useLayoutEffect(() => {
    controls.mouseButtons.LEFT = nav === 'Pan' ? MOUSE.PAN : nav === 'Zoom' ? MOUSE.DOLLY : MOUSE.ROTATE
    controls.touches.ONE = nav === 'Pan' ? TOUCH.PAN : TOUCH.ROTATE
    controls.autoRotate = rotate
    invalidate()
    function go(command: Command) {
      const offset = camera.position.clone().sub(controls.target)
      const dir = command === 'Fit' ? offset.clone().normalize() : new Vector3().fromArray(views[command]).normalize()
      const { distance, target } = fit(command === 'Reset' ? model.bounds : visible, dir, width, height, ortho)
      const zoom = ortho ? height / (2 * tangent * distance) : 1
      const startZoom = camera.zoom
      const start = controls.target.clone()
      const length = offset.length()
      offset.normalize()
      const rotation = new Quaternion().setFromUnitVectors(offset, dir)
      let t = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0
      transition.current = delta => {
        t = Math.min(1, t + Math.min(delta, 0.05) * 3.5)
        const amount = 1 - (1 - t) ** 3
        controls.target.lerpVectors(start, target, amount)
        camera.position.copy(offset).applyQuaternion(new Quaternion().slerp(rotation, amount))
          .multiplyScalar(MathUtils.lerp(length, ortho ? 650 : distance, amount)).add(controls.target)
        camera.zoom = MathUtils.lerp(startZoom, zoom, amount)
        camera.updateProjectionMatrix()
        if (t === 1) transition.current = null
        invalidate()
      }
      invalidate()
    }
    api.current = {
      go,
      pose: () => ({ position: camera.position.toArray(), target: controls.target.toArray(), zoom: camera.zoom }),
      zoom: factor => {
        transition.current = null
        if (ortho) {
          camera.zoom = MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom)
          camera.updateProjectionMatrix()
        } else camera.position.sub(controls.target).divideScalar(factor).add(controls.target)
        controls.update()
        invalidate()
      },
    }
    return () => { api.current = null }
  }, [api, camera, controls, height, width, model, nav, rotate, visible, invalidate, ortho])

  useFrame((_, delta) => {
    transition.current?.(delta)
    controls.update(Math.min(delta, 0.05))
    const root = orientation.current
    if (!root || present) return
    camera.updateMatrixWorld()
    const e = camera.matrixWorldInverse.elements
    // CSS uses a downwards Y axis. Reflect both the input and output basis.
    root.style.setProperty('--rotation', 'matrix3d(' + [
      e[0], -e[1], e[2], 0, -e[4], e[5], -e[6], 0, e[8], -e[9], e[10], 0, 0, 0, 0, 1,
    ].join(',') + ')')
    const px = ortho ? camera.zoom : height / (2 * tangent * camera.position.distanceTo(controls.target))
    root.querySelectorAll('line[data-axis]').forEach((line, i) => {
      const x = e[i*4], y = -e[i*4+1]
      line.setAttribute('x2', String(x*27))
      line.setAttribute('y2', String(y*27))
      const text = line.nextElementSibling!
      text.setAttribute('x', String(x*37))
      text.setAttribute('y', String(y*37))
      text.setAttribute('opacity', x*x + y*y < 0.16 ? '0' : '1')
    })
    const unit = 10 ** Math.floor(Math.log10(100 / px))
    const mm = [10, 5, 2, 1].map(n => n * unit).find(n => n * px <= 100) ?? unit
    root.style.setProperty('--scale', mm * px + 'px')
    const label = root.querySelector('[data-scale]')
    if (label) label.textContent = +mm.toPrecision(3) + ' mm'
  })
  return null
}
