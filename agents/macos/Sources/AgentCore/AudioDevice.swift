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
