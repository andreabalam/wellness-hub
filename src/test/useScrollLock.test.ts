import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useScrollLock } from '../hooks/useScrollLock'

describe('useScrollLock', () => {
  it('locks page scroll while mounted and restores it after', () => {
    document.body.style.overflow = 'scroll'
    const { unmount } = renderHook(() => useScrollLock())
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.documentElement.style.overflow).toBe('')
    expect(document.body.style.overflow).toBe('scroll')
    document.body.style.overflow = ''
  })

  it('stays locked until the last overlay closes', () => {
    const a = renderHook(() => useScrollLock())
    const b = renderHook(() => useScrollLock())
    a.unmount()
    expect(document.body.style.overflow).toBe('hidden')
    b.unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('does nothing when inactive', () => {
    const { unmount } = renderHook(() => useScrollLock(false))
    expect(document.body.style.overflow).toBe('')
    unmount()
  })
})
