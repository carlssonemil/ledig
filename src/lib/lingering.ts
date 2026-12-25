/**
 * Passes values on at once, but waits before it passes on that there is none. The gap between two days, or a weekend
 * in the middle of a vacation, then doesn't make the highlight blink.
 */
export function lingering<T>(show: (value: T | null) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  const clear = () => {
    stop()
    show(null)
  }
  return {
    set(value: T | null) {
      if (value === null) {
        timer ??= setTimeout(clear, wait)
        return
      }
      stop()
      show(value)
    },
    /** Without waiting. */
    clear,
  }
}
