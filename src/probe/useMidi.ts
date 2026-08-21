import { computed, onUnmounted, ref } from 'vue'
import { hub } from '../midi/MidiHub'

/**
 * Bridges the framework-agnostic MidiHub into Vue reactivity with a version
 * counter, so the hub itself stays free of any Vue dependency.
 */
const version = ref(0)
hub.onChange(() => { version.value++ })

const bump = <T>(read: () => T) => computed(() => { void version.value; return read() })

/**
 * The hub holds a single message handler, so fan out to any number of panels
 * from one subscription installed here.
 */
type MessageSub = (data: Uint8Array, timeStamp: number) => void
const subscribers = new Set<MessageSub>()
hub.onMessage((data, timeStamp) => { subscribers.forEach((fn) => fn(data, timeStamp)) })

/** Subscribe to inbound MIDI. Returns an unsubscribe function. */
export function subscribeMidi(fn: MessageSub): () => void {
  subscribers.add(fn)
  return () => { subscribers.delete(fn) }
}

/** Subscribe to inbound MIDI for the lifetime of the calling component. */
export function onMidiMessage(fn: MessageSub) {
  const off = subscribeMidi(fn)
  onUnmounted(off)
}

export function useMidi() {
  return {
    hub,
    available: bump(() => hub.available),
    sysexEnabled: bump(() => hub.sysexEnabled),
    inputs: bump(() => hub.inputs),
    outputs: bump(() => hub.outputs),
    inputId: bump(() => hub.inputId),
    outputId: bump(() => hub.outputId),
    logs: bump(() => hub.logs),
    hasOutput: bump(() => hub.outputId !== null),
  }
}
