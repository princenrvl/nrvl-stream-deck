// Volume and mute of a monitor's own speakers. macOS offers neither for most DisplayPort/HDMI outputs, so this sends
// the monitor's DDC/CI commands over the video cable. DDC code adapted from NRVL Display Toggle (same author, MIT).
// Apple silicon only: Intel Macs reach the I2C bus differently, and there `current()` finds no service.
import CoreAudio
import Foundation
import IOKit

@_silgen_name("IOAVServiceCreateWithService")
private func IOAVServiceCreateWithService(_ allocator: CFAllocator?, _ service: io_service_t) -> Unmanaged<CFTypeRef>?
@_silgen_name("IOAVServiceReadI2C")
private func IOAVServiceReadI2C(_ service: CFTypeRef, _ chip: UInt32, _ offset: UInt32, _ buffer: UnsafeMutableRawPointer, _ length: UInt32) -> IOReturn
@_silgen_name("IOAVServiceWriteI2C")
private func IOAVServiceWriteI2C(_ service: CFTypeRef, _ chip: UInt32, _ offset: UInt32, _ buffer: UnsafeMutableRawPointer, _ length: UInt32) -> IOReturn

/// The monitor that is the current sound output. Use on the main thread only, like the rest of Actions.
struct MonitorAudio {
    struct Identity: Hashable { let vendor: Int, model: Int }
    struct State { var volume: Int, max: Int, muted: Bool, at: Date } // volume in percent

    private static let volumeCode: UInt8 = 0x62, muteCode: UInt8 = 0x8D // mute: 1 = muted, 2 = sound on
    private static var states: [Identity: State] = [:]
    private static var failures: [Identity: Date] = [:]
    private static var hasMute: [Identity: Bool] = [:]
    private static var levelBeforeMute: [Identity: Int] = [:] // only for monitors without a mute command

    let id: Identity

    /// nil when the default output is not a monitor.
    static func current() -> MonitorAudio? {
        var device = AudioObjectID(0), transport: UInt32 = 0, size = UInt32(MemoryLayout<UInt32>.size)
        var address = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultOutputDevice, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &address, 0, nil, &size, &device) == noErr else { return nil }
        address.mSelector = kAudioDevicePropertyTransportType
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &transport) == noErr,
              [kAudioDeviceTransportTypeDisplayPort, kAudioDeviceTransportTypeHDMI].contains(transport) else { return nil }
        address.mSelector = kAudioDevicePropertyDeviceUID
        var uid: Unmanaged<CFString>?
        size = UInt32(MemoryLayout<Unmanaged<CFString>?>.size)
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &uid) == noErr, let uid = uid?.takeRetainedValue() as String? else { return nil }
        return identity(uid: uid).map(MonitorAudio.init)
    }

    /// A monitor's audio UID starts with its EDID identity: "09D18C80-…" is vendor 0x09D1, model 0x808C (low byte first).
    static func identity(uid: String) -> Identity? {
        let head = uid.prefix(8)
        guard head.count == 8, uid.dropFirst(8).first == "-", let n = Int(head, radix: 16) else { return nil }
        return Identity(vendor: n >> 16, model: (n & 0xFF) << 8 | (n >> 8) & 0xFF)
    }

    /// Volume and mute, at most `maxAge` seconds old. Each question takes the monitor about 0.1 s, so polling reuses answers.
    func state(maxAge: TimeInterval = 15) -> State? {
        if let s = Self.states[id], Date().timeIntervalSince(s.at) < maxAge { return s }
        // A monitor that does not answer DDC costs half a second per try; do not let it stall every status poll.
        if let f = Self.failures[id], Date().timeIntervalSince(f) < min(maxAge, 15) { return nil }
        guard let av = service(), let v = Self.read(av, Self.volumeCode), v.max > 0 else {
            Self.states[id] = nil
            Self.failures[id] = Date()
            return nil
        }
        let volume = Int((Double(v.current) / Double(v.max) * 100).rounded())
        var muted = volume == 0
        if Self.hasMute[id] != false {
            if let m = Self.read(av, Self.muteCode) {
                Self.hasMute[id] = true
                muted = m.current == 1
            } else if Self.hasMute[id] == nil {
                Self.hasMute[id] = false
            } else {
                muted = Self.states[id]?.muted ?? muted // knows mute, just busy now
            }
        }
        let s = State(volume: volume, max: v.max, muted: muted, at: Date())
        Self.states[id] = s
        return s
    }

    func setVolume(_ level: Int) throws {
        if try fresh().muted, Self.hasMute[id] == true { try setMuted(false) }
        Self.levelBeforeMute[id] = nil
        try write(volume: level)
    }

    func step(_ delta: Int) throws {
        // While muted the monitor reports volume 0, so bring the sound back first and step from the real level.
        if try fresh().muted, Self.hasMute[id] == true || Self.levelBeforeMute[id] != nil { try setMuted(false) }
        try write(volume: min(100, max(0, try fresh().volume + delta)))
    }

    func setMuted(_ on: Bool) throws {
        let s = try fresh()
        guard Self.hasMute[id] == true else {
            // No mute command (Dell U2723QE): volume 0 is the equivalent.
            if on {
                if s.volume > 0 { Self.levelBeforeMute[id] = s.volume }
                return try write(volume: 0)
            }
            try write(volume: Self.levelBeforeMute[id] ?? 20)
            Self.levelBeforeMute[id] = nil
            return
        }
        try send(Self.muteCode, on ? 1 : 2)
        guard state(maxAge: 0)?.muted == on else { throw AgentError("The monitor did not change its mute") }
    }

    /// Recent enough for a button press; quick repeated presses do not ask the monitor again each time.
    private func fresh() throws -> State {
        guard let s = state(maxAge: 2) else { throw AgentError("This monitor does not answer volume commands over its cable") }
        return s
    }

    private func write(volume level: Int) throws {
        var s = try fresh()
        let raw = Int((Double(level) / 100 * Double(s.max)).rounded())
        try send(Self.volumeCode, raw)
        // Read back so a monitor that ignores the command is never reported as success.
        guard let av = service(), Self.read(av, Self.volumeCode, until: raw)?.current == raw else {
            Self.states[id] = nil
            throw AgentError("The monitor did not change its volume")
        }
        s.volume = level
        s.muted = Self.hasMute[id] == true ? s.muted : level == 0
        s.at = Date()
        Self.states[id] = s
    }

    private func send(_ code: UInt8, _ value: Int) throws {
        guard let av = service(), Self.request(av, Self.writePacket(code, value)) else { throw AgentError("Could not reach the monitor over its cable") }
        usleep(50_000) // monitors need 50 ms between commands
    }

    // ---------- DDC/CI ----------

    /// Looked up each time (about 1 ms): a kept service goes stale when the monitor is unplugged or detached.
    private func service() -> CFTypeRef? {
        // shortcut: two monitors of the same model match the first one found; tell them apart by serial if someone has that setup.
        Self.first(IOServiceMatching("AppleCLCD2")) { framebuffer in
            let attributes = IORegistryEntryCreateCFProperty(framebuffer, "DisplayAttributes" as CFString, nil, 0)?.takeRetainedValue() as? [String: Any]
            guard let product = attributes?["ProductAttributes"] as? [String: Any],
                  product["LegacyManufacturerID"] as? Int == id.vendor, product["ProductID"] as? Int == id.model else { return nil }
            var parent: io_registry_entry_t = 0
            guard IORegistryEntryGetParentEntry(framebuffer, kIOServicePlane, &parent) == KERN_SUCCESS else { return nil }
            defer { IOObjectRelease(parent) }
            var name = [CChar](repeating: 0, count: 128)
            IORegistryEntryGetName(parent, &name)
            // The framebuffer "dispextN" pairs with the controller "dcpextN", which holds the DDC service.
            let controllerName = String(cString: name).replacingOccurrences(of: "dispext", with: "dcpext")
            return Self.first(IOServiceNameMatching(controllerName)) { controller in
                var children = io_iterator_t()
                guard IORegistryEntryCreateIterator(controller, kIOServicePlane, IOOptionBits(kIORegistryIterateRecursively), &children) == KERN_SUCCESS else { return nil }
                return Self.first(in: children) { entry in
                    guard IOObjectConformsTo(entry, "DCPAVServiceProxy") != 0,
                          IORegistryEntryCreateCFProperty(entry, "Location" as CFString, nil, 0)?.takeRetainedValue() as? String == "External" else { return nil }
                    return IOAVServiceCreateWithService(kCFAllocatorDefault, entry)?.takeRetainedValue()
                }
            }
        }
    }

    private static func first(_ matching: CFMutableDictionary?, _ pick: (io_registry_entry_t) -> CFTypeRef?) -> CFTypeRef? {
        var iterator = io_iterator_t()
        guard IOServiceGetMatchingServices(kIOMainPortDefault, matching, &iterator) == KERN_SUCCESS else { return nil }
        return first(in: iterator, pick)
    }

    private static func first(in iterator: io_iterator_t, _ pick: (io_registry_entry_t) -> CFTypeRef?) -> CFTypeRef? {
        defer { IOObjectRelease(iterator) }
        while case let entry = IOIteratorNext(iterator), entry != 0 {
            defer { IOObjectRelease(entry) }
            if let found = pick(entry) { return found }
        }
        return nil
    }

    // The checksum XORs the destination address (0x6E), the sub-address (0x51) and every byte.
    private static func packet(_ body: [UInt8]) -> [UInt8] { body + [body.reduce(0x6E ^ 0x51, ^)] }
    static func readPacket(_ code: UInt8) -> [UInt8] { packet([0x82, 0x01, code]) }
    static func writePacket(_ code: UInt8, _ value: Int) -> [UInt8] { packet([0x84, 0x03, code, UInt8((value >> 8) & 0xFF), UInt8(value & 0xFF)]) }

    /// (current, maximum), or nil for a busy, empty or mismatched reply.
    static func parseReply(_ r: [UInt8], code: UInt8) -> (current: Int, max: Int)? {
        guard r.count >= 10, r[2] == 0x02, r[3] == 0x00, r[4] == code else { return nil }
        return (Int(r[8]) << 8 | Int(r[9]), Int(r[6]) << 8 | Int(r[7]))
    }

    /// Sent twice: a Dell U2723QE ignores single requests. Repeating a read or a set is harmless.
    private static func request(_ av: CFTypeRef, _ bytes: [UInt8]) -> Bool {
        var bytes = bytes
        let first = IOAVServiceWriteI2C(av, 0x37, 0x51, &bytes, UInt32(bytes.count))
        usleep(10_000)
        let second = IOAVServiceWriteI2C(av, 0x37, 0x51, &bytes, UInt32(bytes.count))
        return first == KERN_SUCCESS || second == KERN_SUCCESS
    }

    /// Monitors answer "busy" now and then, so a few tries are normal. With `until`, also waits for that value to show.
    private static func read(_ av: CFTypeRef, _ code: UInt8, until wanted: Int? = nil) -> (current: Int, max: Int)? {
        var last: (current: Int, max: Int)?
        for _ in 0..<4 {
            if request(av, readPacket(code)) {
                usleep(50_000)
                var reply = [UInt8](repeating: 0, count: 12)
                if IOAVServiceReadI2C(av, 0x37, 0x51, &reply, UInt32(reply.count)) == KERN_SUCCESS, let value = parseReply(reply, code: code) {
                    last = value
                    if wanted == nil || value.current == wanted { return value }
                }
            }
            usleep(60_000)
        }
        return last
    }
}
