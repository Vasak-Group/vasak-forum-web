import { h } from 'vue'

type StubState = {
  query?: Record<string, unknown>
  params?: Record<string, unknown>
  replaced: unknown[]
}

const state = () => (globalThis as { __qaState?: StubState }).__qaState!

export const RouterLink = {
  inheritAttrs: false,
  props: {
    to: Object,
    custom: Boolean,
  },
  setup(props: { to?: { name?: string; query?: Record<string, string> }; custom?: boolean }, { slots, attrs }: any) {
    return () => {
      const href = props.to?.name === 'admin' ? `/admin?tab=${props.to.query?.tab}` : '/hilo'
      if (props.custom) return slots.default?.({ href, navigate() {} })
      return h('a', { ...attrs, href }, slots.default?.())
    }
  },
}

export const useRoute = () => state()

export const useRouter = () => ({
  replace: (to: unknown) => state().replaced.push(to),
  push: (to: unknown) => state().replaced.push(to),
})
