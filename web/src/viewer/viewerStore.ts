import { create } from 'zustand'

type ViewerState = {
  autoRotate: boolean
  wireframe: boolean
  resetSignal: number
  toggleAutoRotate: () => void
  toggleWireframe: () => void
  requestReset: () => void
}

export const useViewerStore = create<ViewerState>((set) => ({
  autoRotate: true,
  wireframe: false,
  resetSignal: 0,
  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
  toggleWireframe: () => set((state) => ({ wireframe: !state.wireframe })),
  requestReset: () => set((state) => ({ resetSignal: state.resetSignal + 1 })),
}))
