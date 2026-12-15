import CoreAudio
import Foundation

/// A speaker or microphone, as listed in System Settings → Sound.
struct AudioDevice: Equatable {
    enum Direction {
        case output, input
        var scope: AudioObjectPropertyScope { self == .output ? kAudioDevicePropertyScopeOutput : kAudioDevicePropertyScopeInput }
        var defaultSelector: AudioObjectPropertySelector { self == .output ? kAudioHardwarePropertyDefaultOutputDevice : kAudioHardwarePropertyDefaultInputDevice }
    }

    private static let system = AudioObjectID(kAudioObjectSystemObject)
    let id: AudioObjectID

    /// Devices the user may choose; leaves out helpers such as "Microsoft Teams Audio".
    static func all(_ direction: Direction) -> [AudioDevice] {
        var a = address(kAudioHardwarePropertyDevices), size: UInt32 = 0
        guard AudioObjectGetPropertyDataSize(system, &a, 0, nil, &size) == noErr else { return [] }
        var ids = [AudioObjectID](repeating: 0, count: Int(size) / MemoryLayout<AudioObjectID>.size)
        guard AudioObjectGetPropertyData(system, &a, 0, nil, &size, &ids) == noErr else { return [] }
        return ids.map(AudioDevice.init).filter { device in
            var streams = address(kAudioDevicePropertyStreams, direction.scope), bytes: UInt32 = 0
            return AudioObjectGetPropertyDataSize(device.id, &streams, 0, nil, &bytes) == noErr && bytes > 0
                && device.number(kAudioDevicePropertyDeviceCanBeDefaultDevice, direction.scope) == 1 && device.number(kAudioDevicePropertyIsHidden) != 1
        }
    }

    static func current(_ direction: Direction) -> AudioDevice? {
        AudioDevice(id: system).number(direction.defaultSelector).flatMap { $0 == kAudioObjectUnknown ? nil : AudioDevice(id: $0) }
    }

    static func select(uid: String, _ direction: Direction) throws {
        guard let device = all(direction).first(where: { $0.uid == uid }) else { throw AgentError("That device is not connected to this computer") }
        var a = address(direction.defaultSelector), id = device.id
        guard AudioObjectSetPropertyData(system, &a, 0, nil, UInt32(MemoryLayout<AudioObjectID>.size), &id) == noErr else { throw AgentError("macOS refused to switch to \(device.name)") }
        // Audio tools that hold a preferred device (seen with Vorssaint) switch it back within 0.3 s: look again after that.
        usleep(500_000)
        guard let now = current(direction), now == device else {
            throw AgentError("Another app on this Mac switched back to \(current(direction)?.name ?? "another device"). Turn off its preferred audio device.")
        }
    }

    var uid: String { string(kAudioDevicePropertyDeviceUID) ?? "" }
    var name: String { string(kAudioObjectPropertyName) ?? "Unknown" }
    var transport: UInt32? { number(kAudioDevicePropertyTransportType) }

    /// The device's own mute switch; nil when it has none that can be set.
    func muted(_ direction: Direction) -> Bool? {
        var a = Self.address(kAudioDevicePropertyMute, direction.scope), settable: DarwinBoolean = false
        guard AudioObjectHasProperty(id, &a), AudioObjectIsPropertySettable(id, &a, &settable) == noErr, settable.boolValue else { return nil }
        return number(kAudioDevicePropertyMute, direction.scope).map { $0 == 1 }
    }

    func setMuted(_ on: Bool, _ direction: Direction) {
        var a = Self.address(kAudioDevicePropertyMute, direction.scope), value: UInt32 = on ? 1 : 0
        AudioObjectSetPropertyData(id, &a, 0, nil, 4, &value)
        for _ in 0..<10 where muted(direction) != on { usleep(50_000) }
    }

    // ---------- monitors whose sound hangs ----------

    private static let repairQueue = DispatchQueue(label: "nrvl.audio-repair")

    /// macOS's audio link to a monitor can hang (seen with a BenQ over DisplayPort): no sound, and video players freeze
    /// waiting for it. Checks the current output in the background and restarts its link if so. Works on any switch,
    /// whether made on the deck or in the menu bar.
    static func repairOutputIfStuck() {
        guard let device = current(.output), [kAudioDeviceTransportTypeDisplayPort, kAudioDeviceTransportTypeHDMI].contains(device.transport ?? 0) else { return }
        repairQueue.async {
            guard !device.acceptsSound() else { return }
            device.restartLink()
            logEvent("warn", "audio.output_was_stuck", ["device": device.name, "repaired": device.acceptsSound()])
        }
    }

    /// Plays a moment of silence and sees whether the device asks for it. A hung one makes this take about 11 seconds.
    func acceptsSound() -> Bool {
        let asked = DispatchSemaphore(value: 0)
        var proc: AudioDeviceIOProcID?
        guard AudioDeviceCreateIOProcIDWithBlock(&proc, id, nil, { _, _, _, output, _ in
            for buffer in UnsafeMutableAudioBufferListPointer(output) { memset(buffer.mData, 0, Int(buffer.mDataByteSize)) }
            asked.signal()
        }) == noErr, let proc else { return false }
        defer { AudioDeviceDestroyIOProcID(id, proc) }
        guard AudioDeviceStart(id, proc) == noErr else { return false }
        defer { AudioDeviceStop(id, proc) }
        return asked.wait(timeout: .now() + 2) == .success
    }

    /// Changing the sample rate and back makes macOS set the link up again.
    func restartLink() {
        var a = Self.address(kAudioDevicePropertyNominalSampleRate), rate = Float64(0), size = UInt32(MemoryLayout<Float64>.size)
        guard AudioObjectGetPropertyData(id, &a, 0, nil, &size, &rate) == noErr else { return }
        for var next in [rate == 44100 ? 48000 : 44100, rate] {
            AudioObjectSetPropertyData(id, &a, 0, nil, size, &next)
            usleep(1_000_000)
        }
    }

    private static func address(_ selector: AudioObjectPropertySelector, _ scope: AudioObjectPropertyScope = kAudioObjectPropertyScopeGlobal) -> AudioObjectPropertyAddress {
        AudioObjectPropertyAddress(mSelector: selector, mScope: scope, mElement: kAudioObjectPropertyElementMain)
    }

    private func number(_ selector: AudioObjectPropertySelector, _ scope: AudioObjectPropertyScope = kAudioObjectPropertyScopeGlobal) -> UInt32? {
        var a = Self.address(selector, scope), value: UInt32 = 0, size: UInt32 = 4
        return AudioObjectGetPropertyData(id, &a, 0, nil, &size, &value) == noErr ? value : nil
    }

    private func string(_ selector: AudioObjectPropertySelector) -> String? {
        var a = Self.address(selector), value: Unmanaged<CFString>?, size = UInt32(MemoryLayout<Unmanaged<CFString>?>.size)
        return AudioObjectGetPropertyData(id, &a, 0, nil, &size, &value) == noErr ? value?.takeRetainedValue() as String? : nil
    }
}
