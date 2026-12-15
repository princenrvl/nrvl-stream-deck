import XCTest
@testable import AgentCore

final class AgentCoreTests: XCTestCase {
    func testPairingStringRoundTrip() throws {
        let fp = String(repeating: "ab", count: 32)
        let json = #"{"u":"https://my-mac.local:8443","c":"ABCDE-FGHJK","f":"\#(fp)"}"#
        let b64 = Data(json.utf8).base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
        let info = try PairingInfo("nrvl1." + b64)
        XCTAssertEqual(info.hubURL.absoluteString, "https://my-mac.local:8443")
        XCTAssertEqual(info.code, "ABCDE-FGHJK")
        XCTAssertEqual(info.caFingerprint, fp)
    }

    func testPairingStringRejectsGarbageAndPlainHTTP() {
        XCTAssertThrowsError(try PairingInfo("hello"))
        XCTAssertThrowsError(try PairingInfo("nrvl1.!!!"))
        let http = Data(#"{"u":"http://x:1","c":"A","f":"\#(String(repeating: "a", count: 64))"}"#.utf8).base64EncodedString()
        XCTAssertThrowsError(try PairingInfo("nrvl1." + http))
    }

    func testReplayGuard() {
        var g = ReplayGuard()
        XCTAssertTrue(g.accept(id: "a", ts: 1000, now: 1000))
        XCTAssertFalse(g.accept(id: "a", ts: 1000, now: 1500), "same id replayed")
        XCTAssertFalse(g.accept(id: "b", ts: 1000, now: 40000), "stale timestamp")
        XCTAssertFalse(g.accept(id: "c", ts: 90000, now: 1000), "timestamp from the future")
        XCTAssertTrue(g.accept(id: "d", ts: 40000, now: 40000))
    }

    func testShortcutParsing() throws {
        let s = try Actions.shortcut(["key": "4", "modifiers": ["cmd", "shift"]])
        XCTAssertEqual(s.code, 21)
        XCTAssertEqual(s.flags, [.maskCommand, .maskShift])
        XCTAssertThrowsError(try Actions.shortcut(["key": "nope", "modifiers": []]))
        XCTAssertThrowsError(try Actions.shortcut(["key": "a", "modifiers": ["hyper"]]))
        XCTAssertThrowsError(try Actions.shortcut(["key": "a"]))
    }

    func testParameterValidation() throws {
        XCTAssertEqual(try Actions.volumeLevel(["level": 35]), 35)
        XCTAssertThrowsError(try Actions.volumeLevel(["level": 101]))
        XCTAssertThrowsError(try Actions.volumeLevel(["level": 3.5]))
        XCTAssertThrowsError(try Actions.volumeLevel(["level": "50"]))
        XCTAssertNoThrow(try Actions.httpURL(["url": "https://example.com/x"]))
        XCTAssertThrowsError(try Actions.httpURL(["url": "file:///etc/passwd"]))
        XCTAssertThrowsError(try Actions.httpURL(["url": "javascript:alert(1)"]))
        XCTAssertEqual(try Actions.openArguments(["app": "Visual Studio Code"]), ["-a", "Visual Studio Code"])
        XCTAssertEqual(try Actions.openArguments(["app": "com.apple.Safari"]), ["-b", "com.apple.Safari"])
        XCTAssertEqual(try Actions.openArguments(["app": "Safari.app"]), ["-a", "Safari.app"])
        XCTAssertThrowsError(try Actions.openArguments(["app": "--args"]))
        XCTAssertThrowsError(try Actions.openArguments(["app": "a\nb"]))
        XCTAssertThrowsError(try Actions.perform(type: "shell.exec", params: ["cmd": "id"]))
    }

    func testMuteStateAndTypingPlan() throws {
        XCTAssertTrue(try Actions.wantedMute([:], current: false))
        XCTAssertFalse(try Actions.wantedMute(["state": "toggle"], current: true))
        XCTAssertTrue(try Actions.wantedMute(["state": "on"], current: true))
        XCTAssertFalse(try Actions.wantedMute(["state": "off"], current: true))
        XCTAssertThrowsError(try Actions.wantedMute(["state": "maybe"], current: true))
        XCTAssertEqual(try Actions.typingPlan(["text": "ab\ncd\t"]), ["ab", "\n", "cd", "\t"])
        XCTAssertThrowsError(try Actions.typingPlan(["text": ""]))
        XCTAssertThrowsError(try Actions.typingPlan(["text": "a\u{1B}b"]), "escape character")
        XCTAssertThrowsError(try Actions.typingPlan(["text": String(repeating: "x", count: 501)]))
    }

    func testStayAwakeHoldsAndReleasesTheAssertion() throws {
        XCTAssertFalse(Actions.status().stayAwake)
        try Actions.perform(type: "system.stayAwake", params: [:])
        XCTAssertTrue(Actions.status().stayAwake)
        try Actions.perform(type: "system.stayAwake", params: ["state": "on"])
        XCTAssertTrue(Actions.status().stayAwake, "on while on stays on")
        try Actions.perform(type: "system.stayAwake", params: [:])
        XCTAssertFalse(Actions.status().stayAwake)
        try Actions.perform(type: "system.stayAwake", params: ["state": "off"])
        XCTAssertFalse(Actions.status().stayAwake)
    }

    func testMonitorIdentityAndPackets() {
        XCTAssertEqual(MonitorAudio.identity(uid: "09D18C80-0000-0000-0000-000000000000"), .init(vendor: 0x09D1, model: 0x808C)) // BenQ PD2730S
        XCTAssertEqual(MonitorAudio.identity(uid: "10AC6D42-0000-0000-0000-000000000000"), .init(vendor: 0x10AC, model: 0x426D)) // Dell U2723QE
        XCTAssertNil(MonitorAudio.identity(uid: "BuiltInSpeakerDevice"))
        XCTAssertNil(MonitorAudio.identity(uid: ""))
        XCTAssertEqual(MonitorAudio.readPacket(0x10), [0x82, 0x01, 0x10, 0xAC])
        XCTAssertEqual(MonitorAudio.writePacket(0x62, 25), [0x84, 0x03, 0x62, 0x00, 0x19, 0xC3])
        let reply: [UInt8] = [0x6E, 0x88, 0x02, 0x00, 0x62, 0x00, 0x00, 0x64, 0x00, 0x19, 0, 0]
        XCTAssertEqual(MonitorAudio.parseReply(reply, code: 0x62)?.current, 25)
        XCTAssertEqual(MonitorAudio.parseReply(reply, code: 0x62)?.max, 100)
        XCTAssertNil(MonitorAudio.parseReply(reply, code: 0x8D), "reply to another question")
        XCTAssertNil(MonitorAudio.parseReply([0x6E, 0x80, 0xBE], code: 0x62), "busy")
    }

    func testAudioDevicesAreListedAndUnknownOnesRefused() {
        let s = Actions.status()
        for (list, current) in [(s.outputs, s.output), (s.inputs, s.input)] where !list.isEmpty {
            XCTAssertTrue(list.contains { $0["id"] == current }, "the current device is one of those offered")
            XCTAssertFalse(list.contains { $0["name"] == "" })
        }
        XCTAssertThrowsError(try Actions.perform(type: "audio.output", params: ["device": "no-such-device"]))
        XCTAssertThrowsError(try Actions.perform(type: "audio.input", params: [:]))
        XCTAssertEqual(Actions.status().output, s.output, "a refused switch changes nothing")
    }

    func testLoadAndMemoryAreReported() {
        _ = Actions.status()
        usleep(200_000)
        let s = Actions.status()
        XCTAssertNotNil(s.cpu)
        XCTAssertTrue((0...100).contains(s.cpu ?? -1))
        XCTAssertTrue(s.gpu.map { (0...100).contains($0) } ?? true, "nil on a Mac without a graphics driver, e.g. a virtual machine")
        XCTAssertGreaterThan(s.memTotal ?? 0, 1 << 30)
        XCTAssertGreaterThan(s.memUsed ?? 0, 0)
        XCTAssertLessThan(s.memUsed ?? .max, s.memTotal ?? 0)
    }

    func testScriptsMustBeAllowListedLocally() throws {
        let scripts = ["ok": "/bin/ls", "missing": "/no/such/file", "relative": "bin/ls"]
        XCTAssertEqual(try Actions.scriptPath(["name": "ok"], scripts: scripts), "/bin/ls")
        XCTAssertThrowsError(try Actions.scriptPath(["name": "/bin/ls"], scripts: scripts), "a path is not a name")
        XCTAssertThrowsError(try Actions.scriptPath(["name": "missing"], scripts: scripts))
        XCTAssertThrowsError(try Actions.scriptPath(["name": "relative"], scripts: scripts))
        XCTAssertThrowsError(try Actions.scriptPath(["name": "ok"], scripts: [:]))
        XCTAssertEqual(try Actions.run("/usr/bin/true", [], timeout: 5), 0)
        XCTAssertEqual(try Actions.run("/usr/bin/false", [], timeout: 5), 1)
        XCTAssertThrowsError(try Actions.run("/bin/sleep", ["5"], timeout: 0.3), "timeout stops the process")
    }

    func testEveryKeyInTheSharedContractHasAKeyCode() {
        // Mirrors KEYS in packages/shared/src/index.ts.
        let keys = "abcdefghijklmnopqrstuvwxyz0123456789".map(String.init) + (1...12).map { "f\($0)" }
            + ["space", "enter", "tab", "escape", "backspace", "delete", "up", "down", "left", "right", "home", "end", "pageup", "pagedown",
               "minus", "equal", "comma", "period", "slash", "semicolon", "quote", "leftbracket", "rightbracket", "backslash", "grave"]
        for k in keys { XCTAssertNotNil(Actions.keyCodes[k], "missing key code for \(k)") }
    }
}
