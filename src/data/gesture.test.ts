import { describe, expect, it } from 'vitest'
import { defaultGate, examples, fingerCounts, gestureNames, passesGate, predictions, summarize } from './gesture'

describe('YOLO26s offline hand gesture evaluation', () => {
  it('shows one correctly classified photo and skeleton per gesture from the 57 held-out predictions', () => {
    expect(predictions).toHaveLength(57)
    expect(examples.map(e => e.prediction[0])).toEqual(gestureNames.map((_, i) => i))
    for (const { points, prediction } of examples) {
      expect(predictions).toContain(prediction)
      expect(prediction[1]).toBe(prediction[0])
      expect(passesGate(prediction, defaultGate)).toBe(true)
      expect(points).toHaveLength(21)
      expect(points.every(([x, y]) => x >= 0 && x <= 352 && y >= 0 && y <= 384)).toBe(true)
    }
    expect(new Set(examples.map(sample => sample.photo)).size).toBe(gestureNames.length)
    expect(fingerCounts[1]).toBe(fingerCounts[6])
  })

  it('keeps the two extended fingers of the V reference separate from the original prediction', () => {
    const victory = examples[2]!
    expect(victory.prediction).toBe(predictions[32])
    expect(victory.reference).toHaveLength(21)
    const tips = [4, 8, 12, 16, 20]
    // In this crop the two raised fingers end above the palm, at y < 150.
    expect(tips.filter(i => victory.reference![i]![1] < 150)).toEqual([8, 12])
    expect(tips.filter(i => victory.points[i]![1] < 150)).toEqual([8, 12, 16])
  })

  it('distinguishes finger counts from gesture labels and withheld answers', () => {
    expect(summarize(defaultGate)).toEqual({ accepted: 51, gestures: 49, fingers: 50, withheld: 6 })
    expect(summarize({ confidence: 60, margin: 15 })).toEqual({ accepted: 49, gestures: 48, fingers: 49, withheld: 8 })
    expect(summarize({ confidence: 0, margin: 0 })).toEqual({ accepted: 57, gestures: 53, fingers: 56, withheld: 0 })
    expect(summarize({ confidence: 100, margin: 100 })).toEqual({ accepted: 0, gestures: 0, fingers: 0, withheld: 57 })
  })

  it('requires both thresholds and accepts exact equality', () => {
    expect(passesGate([0, 0, 0.55, 0.15], defaultGate)).toBe(true)
    expect(passesGate([2, 3, 0.578228, 0.249378], { confidence: 60, margin: 15 })).toBe(false)
    expect(passesGate([6, 6, 0.46, 0.075], { confidence: 45, margin: 15 })).toBe(false)
    expect(passesGate([6, 6, 0.46, 0.075], { confidence: 45, margin: 7 })).toBe(true)
  })
})
