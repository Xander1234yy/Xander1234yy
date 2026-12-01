// Claude Touch Bar — laat live zien wat Claude Code doet, zet elk slash-commando
// één tik weg en toont context, tokens van vandaag en je 5-uursblok.
import AppKit
import ApplicationServices

// MARK: - Kleuren & formattering

enum Palette {
    static let claude = NSColor(srgbRed: 0.85, green: 0.47, blue: 0.34, alpha: 1)   // #D97757
    static let green = NSColor(srgbRed: 0.36, green: 0.78, blue: 0.47, alpha: 1)
    static let yellow = NSColor(srgbRed: 0.98, green: 0.78, blue: 0.25, alpha: 1)
    static let red = NSColor(srgbRed: 0.94, green: 0.33, blue: 0.31, alpha: 1)
    static let blue = NSColor(srgbRed: 0.42, green: 0.62, blue: 0.98, alpha: 1)
    static let idle = NSColor(white: 0.6, alpha: 1)
    static let tile = NSColor(white: 0.16, alpha: 1)

    static func level(_ f: Double) -> NSColor { f < 0.6 ? green : (f < 0.85 ? yellow : red) }
}

func compact(_ n: Int) -> String {
    let d = Double(n)
    if d >= 1_000_000 { return String(format: "%.1fM", d / 1_000_000) }
    if d >= 10_000 { return String(format: "%.0fK", d / 1_000) }
    if d >= 1_000 { return String(format: "%.1fK", d / 1_000) }
    return "\(n)"
}

func duration(_ minutes: Int) -> String {
    minutes >= 60 ? "\(minutes / 60)u\(String(format: "%02d", minutes % 60))" : "\(minutes)m"
}

// MARK: - Helper-script (ctb.py)

enum Helper {
    static let installed = URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent(".claude/touchbar/ctb.py")
    static let stateFile = URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent(".claude/touchbar/state.json")

    static var script: String {
        if FileManager.default.fileExists(atPath: installed.path) { return installed.path }
        return Bundle.main.path(forResource: "ctb", ofType: "py") ?? installed.path
    }

    /// Draait `python3 ctb.py <cmd>` op de achtergrond en geeft de JSON terug op de main thread.
    static func run(_ cmd: String, completion: @escaping (Any?) -> Void) {
        DispatchQueue.global(qos: .utility).async {
            let p = Process()
            p.executableURL = URL(fileURLWithPath: "/usr/bin/env")
            p.arguments = ["python3", script, cmd]
            let out = Pipe()
            p.standardOutput = out
            p.standardError = FileHandle.nullDevice
            var json: Any?
            do {
                try p.run()
                let data = out.fileHandleForReading.readDataToEndOfFile()
                p.waitUntilExit()
                json = try? JSONSerialization.jsonObject(with: data)
            } catch {}
            DispatchQueue.main.async { completion(json) }
        }
    }
}

// MARK: - Toetsenbord: commando's in de voorste app typen

enum Keyboard {
    static var trusted: Bool { AXIsProcessTrusted() }

    static func askPermission() {
        let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
        _ = AXIsProcessTrustedWithOptions([key: true] as CFDictionary)
    }

    static func press(_ keyCode: CGKeyCode) {
        let src = CGEventSource(stateID: .hidSystemState)
        for down in [true, false] {
            let e = CGEvent(keyboardEventSource: src, virtualKey: keyCode, keyDown: down)
            e?.flags = []
            e?.post(tap: .cghidEventTap)
        }
    }

    static func type(_ text: String, submit: Bool) {
        guard trusted else { askPermission(); return }
        let src = CGEventSource(stateID: .hidSystemState)
        let units = Array(text.utf16)
        var i = 0
        while i < units.count {
            var chunk = Array(units[i..<min(i + 16, units.count)])
            for down in [true, false] {
                let e = CGEvent(keyboardEventSource: src, virtualKey: 0, keyDown: down)
                e?.flags = []
                e?.keyboardSetUnicodeString(stringLength: chunk.count, unicodeString: &chunk)
                e?.post(tap: .cghidEventTap)
            }
            i += 16
            usleep(4_000)
        }
        if submit {
            // Even wachten zodat de autocomplete van Claude Code het commando gezien heeft.
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) { press(36) } // Return
        }
    }
}

// MARK: - Views

/// Live status: gekleurde stip (pulseert tijdens werk) + label + detail.
final class StatusView: NSView {
    var color = Palette.idle { didSet { needsDisplay = true } }
    var label = "Claude" { didSet { needsDisplay = true } }
    var detail = "wacht op een sessie" { didSet { needsDisplay = true } }
    var pulsing = false
    var phase: CGFloat = 0 { didSet { needsDisplay = true } }
    var onTap: (() -> Void)?

    override var intrinsicContentSize: NSSize { NSSize(width: 210, height: 30) }

    override init(frame: NSRect) {
        super.init(frame: frame)
        let tap = NSClickGestureRecognizer(target: self, action: #selector(tapped))
        tap.allowedTouchTypes = .direct
        addGestureRecognizer(tap)
    }
    required init?(coder: NSCoder) { fatalError() }

    @objc private func tapped() { onTap?() }

    override func draw(_ dirtyRect: NSRect) {
        Palette.tile.setFill()
        NSBezierPath(roundedRect: bounds, xRadius: 6, yRadius: 6).fill()

        let alpha: CGFloat = pulsing ? 0.45 + 0.55 * (0.5 + 0.5 * sin(phase)) : 1
        let r: CGFloat = 4.5
        if pulsing {
            color.withAlphaComponent(0.25 * alpha).setFill()
            NSBezierPath(ovalIn: NSRect(x: 12 - r * 2, y: 15 - r * 2, width: r * 4, height: r * 4)).fill()
        }
        color.withAlphaComponent(alpha).setFill()
        NSBezierPath(ovalIn: NSRect(x: 12 - r, y: 15 - r, width: r * 2, height: r * 2)).fill()

        let labelAttr: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: 12, weight: .semibold), .foregroundColor: NSColor.white,
        ]
        let detailAttr: [NSAttributedString.Key: Any] = [
            .font: NSFont.monospacedSystemFont(ofSize: 10, weight: .regular),
            .foregroundColor: NSColor(white: 1, alpha: 0.6),
        ]
        let x: CGFloat = 24
        let maxW = bounds.width - x - 8
        NSAttributedString(string: label, attributes: labelAttr)
            .draw(with: NSRect(x: x, y: 15, width: maxW, height: 15), options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
        NSAttributedString(string: detail, attributes: detailAttr)
            .draw(with: NSRect(x: x, y: 2, width: maxW, height: 13), options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine])
    }
}

/// Tegel met titel, waarde en optioneel een voortgangsbalk.
final class MeterView: NSView {
    var title: String { didSet { needsDisplay = true } }
    var value = "—" { didSet { needsDisplay = true } }
    var fraction: Double? { didSet { needsDisplay = true } }
    var barColor: NSColor?
    let width: CGFloat
    var onTap: (() -> Void)?

    init(title: String, width: CGFloat) {
        self.title = title
        self.width = width
        super.init(frame: NSRect(x: 0, y: 0, width: width, height: 30))
        let tap = NSClickGestureRecognizer(target: self, action: #selector(tapped))
        tap.allowedTouchTypes = .direct
        addGestureRecognizer(tap)
    }
    required init?(coder: NSCoder) { fatalError() }

    @objc private func tapped() { onTap?() }

    override var intrinsicContentSize: NSSize { NSSize(width: width, height: 30) }

    override func draw(_ dirtyRect: NSRect) {
        Palette.tile.setFill()
        NSBezierPath(roundedRect: bounds, xRadius: 6, yRadius: 6).fill()

        let titleAttr: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: 8.5, weight: .semibold),
            .foregroundColor: NSColor(white: 1, alpha: 0.5), .kern: 0.4,
        ]
        (title.uppercased() as NSString).draw(at: NSPoint(x: 8, y: 17), withAttributes: titleAttr)

        let valueAttr: [NSAttributedString.Key: Any] = [
            .font: NSFont.monospacedDigitSystemFont(ofSize: 12.5, weight: .semibold),
            .foregroundColor: NSColor.white,
        ]
        let v = value as NSString
        let size = v.size(withAttributes: valueAttr)
        v.draw(at: NSPoint(x: 8, y: 1.5), withAttributes: valueAttr)

        if let f = fraction {
            let x = 8 + size.width + 6
            let track = NSRect(x: x, y: 6, width: max(0, bounds.width - x - 8), height: 4)
            guard track.width > 6 else { return }
            NSColor(white: 1, alpha: 0.12).setFill()
            NSBezierPath(roundedRect: track, xRadius: 2, yRadius: 2).fill()
            var fill = track
            fill.size.width = track.width * CGFloat(min(1, max(0, f)))
            (barColor ?? Palette.level(f)).setFill()
            NSBezierPath(roundedRect: fill, xRadius: 2, yRadius: 2).fill()
        }
    }
}

// MARK: - Identifiers

extension NSTouchBarItem.Identifier {
    static let tray = NSTouchBarItem.Identifier("com.claudetouchbar.tray")
    static let status = NSTouchBarItem.Identifier("com.claudetouchbar.status")
    static let context = NSTouchBarItem.Identifier("com.claudetouchbar.context")
    static let today = NSTouchBarItem.Identifier("com.claudetouchbar.today")
    static let block = NSTouchBarItem.Identifier("com.claudetouchbar.block")
    static let commands = NSTouchBarItem.Identifier("com.claudetouchbar.commands")
    static let scrubber = NSTouchBarItem.Identifier("com.claudetouchbar.scrubber")
    static let esc = NSTouchBarItem.Identifier("com.claudetouchbar.esc")
}

// MARK: - App

struct Command { let name: String; let description: String }

final class AppDelegate: NSObject, NSApplicationDelegate, NSTouchBarDelegate,
    NSScrubberDataSource, NSScrubberDelegate, NSScrubberFlowLayoutDelegate
{
    private var touchBar: NSTouchBar!
    private var trayItem: NSCustomTouchBarItem!
    private var menuItem: NSStatusItem!

    private let statusView = StatusView(frame: NSRect(x: 0, y: 0, width: 210, height: 30))
    private let contextView = MeterView(title: "Context", width: 112)
    private let todayView = MeterView(title: "Vandaag", width: 86)
    private let blockView = MeterView(title: "5u-blok", width: 116)
    private var popoverItem: NSPopoverTouchBarItem!
    private var scrubber: NSScrubber!

    private var commands: [Command] = []
    private var lastStateDate: Date?
    private var lastStatus = ""
    private var pulseTimer: Timer?

    func applicationDidFinishLaunching(_ note: Notification) {
        touchBar = makeMainBar()
        setupTray()
        setupMenu()

        contextView.onTap = { Keyboard.type("/context", submit: true) }
        todayView.onTap = { Keyboard.type("/usage", submit: true) }
        blockView.onTap = { Keyboard.type("/usage", submit: true) }
        statusView.onTap = { [weak self] in self?.refreshStats() }

        if !Keyboard.trusted { Keyboard.askPermission() }

        refreshCommands()
        refreshStats()
        pollState()
        Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in self?.pollState() }
        Timer.scheduledTimer(withTimeInterval: 15, repeats: true) { [weak self] _ in self?.refreshStats() }
        Timer.scheduledTimer(withTimeInterval: 60, repeats: true) { [weak self] _ in self?.refreshCommands() }

        present()
    }

    // MARK: Control Strip & menubalk

    private func setupTray() {
        trayItem = NSCustomTouchBarItem(identifier: .tray)
        let button = NSButton(title: "✳︎ Claude", target: self, action: #selector(present))
        button.bezelColor = Palette.claude
        trayItem.view = button
        NSTouchBarItem.addSystemTrayItem(trayItem)
        DFRElementSetControlStripPresenceForIdentifier(.tray, true)
        DFRSystemModalShowsCloseBoxWhenFrontMost(true)
    }

    private func setupMenu() {
        menuItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        menuItem.button?.title = "✳︎"
        let menu = NSMenu()
        menu.addItem(withTitle: "Toon Touch Bar", action: #selector(present), keyEquivalent: "t").target = self
        menu.addItem(withTitle: "Ververs statistieken", action: #selector(refreshAll), keyEquivalent: "r").target = self
        menu.addItem(withTitle: "Toegankelijkheid toestaan…", action: #selector(askAccessibility), keyEquivalent: "").target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "Stop Claude Touch Bar", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        menuItem.menu = menu
    }

    @objc func present() {
        NSTouchBar.presentSystemModalTouchBar(touchBar, systemTrayItemIdentifier: .tray)
    }

    @objc func refreshAll() { refreshStats(); refreshCommands() }
    @objc func askAccessibility() { Keyboard.askPermission() }

    func applicationWillTerminate(_ note: Notification) {
        NSTouchBar.dismissSystemModalTouchBar(touchBar)
        NSTouchBarItem.removeSystemTrayItem(trayItem)
    }

    // MARK: Touch Bar

    private func makeMainBar() -> NSTouchBar {
        let bar = NSTouchBar()
        bar.delegate = self
        bar.defaultItemIdentifiers = [.status, .context, .block, .today, .flexibleSpace, .commands, .esc]
        return bar
    }

    func touchBar(_ touchBar: NSTouchBar, makeItemForIdentifier id: NSTouchBarItem.Identifier) -> NSTouchBarItem? {
        switch id {
        case .status: return custom(id, statusView, priority: .high)
        case .context: return custom(id, contextView, priority: .high)
        case .block: return custom(id, blockView, priority: .normal)
        case .today: return custom(id, todayView, priority: .low)
        case .esc:
            let item = NSCustomTouchBarItem(identifier: id)
            item.view = NSButton(title: "esc", target: self, action: #selector(escape))
            item.visibilityPriority = .high
            return item
        case .commands:
            popoverItem = NSPopoverTouchBarItem(identifier: id)
            popoverItem.collapsedRepresentationLabel = "/ Commando's"
            let bar = NSTouchBar()
            bar.delegate = self
            bar.defaultItemIdentifiers = [.scrubber]
            popoverItem.popoverTouchBar = bar
            popoverItem.visibilityPriority = .high
            return popoverItem
        case .scrubber:
            let item = NSCustomTouchBarItem(identifier: id)
            scrubber = NSScrubber()
            scrubber.register(NSScrubberTextItemView.self, forItemIdentifier: NSUserInterfaceItemIdentifier("cmd"))
            scrubber.mode = .free
            scrubber.selectionBackgroundStyle = .roundedBackground
            scrubber.showsAdditionalContentIndicators = true
            let layout = NSScrubberFlowLayout()
            layout.itemSpacing = 6
            scrubber.scrubberLayout = layout
            scrubber.dataSource = self
            scrubber.delegate = self
            item.view = scrubber
            return item
        default: return nil
        }
    }

    private func custom(_ id: NSTouchBarItem.Identifier, _ view: NSView, priority: NSTouchBarItem.Priority) -> NSTouchBarItem {
        let item = NSCustomTouchBarItem(identifier: id)
        item.view = view
        item.visibilityPriority = priority
        return item
    }

    @objc func escape() { Keyboard.press(53) }

    // MARK: Scrubber met slash-commando's

    func numberOfItems(for scrubber: NSScrubber) -> Int { commands.count }

    func scrubber(_ scrubber: NSScrubber, viewForItemAt index: Int) -> NSScrubberItemView {
        let view = scrubber.makeItem(withIdentifier: NSUserInterfaceItemIdentifier("cmd"), owner: nil) as! NSScrubberTextItemView
        view.title = commands[index].name
        return view
    }

    func scrubber(_ scrubber: NSScrubber, layout: NSScrubberFlowLayout, sizeForItemAt index: Int) -> NSSize {
        let font = NSFont.systemFont(ofSize: 14)
        let w = (commands[index].name as NSString).size(withAttributes: [.font: font]).width
        return NSSize(width: w + 24, height: 30)
    }

    func scrubber(_ scrubber: NSScrubber, didSelectItemAt index: Int) {
        guard commands.indices.contains(index) else { return }
        let cmd = commands[index].name
        scrubber.selectedIndex = -1
        popoverItem?.dismissPopover(nil)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { Keyboard.type(cmd, submit: true) }
    }

    // MARK: Data

    private func refreshCommands() {
        Helper.run("commands") { [weak self] json in
            guard let self, let list = json as? [[String: Any]] else { return }
            self.commands = list.compactMap {
                guard let name = $0["name"] as? String else { return nil }
                return Command(name: name, description: $0["description"] as? String ?? "")
            }
            self.scrubber?.reloadData()
        }
    }

    @objc private func refreshStats() {
        Helper.run("stats") { [weak self] json in
            guard let self, let s = json as? [String: Any] else {
                self?.blockView.value = "geen data"
                return
            }
            if let ctx = s["context"] as? [String: Any] {
                let pct = (ctx["percent"] as? Double) ?? 0
                self.contextView.value = String(format: "%.0f%%", pct)
                self.contextView.fraction = pct / 100
            }
            if let today = s["today"] as? [String: Any] {
                self.todayView.value = compact(today["total"] as? Int ?? 0)
                self.todayView.fraction = (today["percent"] as? Double).map { $0 / 100 }
            }
            if let block = s["block"] as? [String: Any] {
                let left = block["minutes_left"] as? Int ?? 0
                self.blockView.title = "5u · reset \(duration(left))"
                if let pct = block["percent"] as? Double {
                    self.blockView.value = String(format: "%.0f%%", pct)
                    self.blockView.barColor = nil
                    self.blockView.fraction = pct / 100
                } else {
                    self.blockView.value = compact(block["total"] as? Int ?? 0)
                    // Zonder limiet: toon hoeveel van het blok in tijd verstreken is.
                    self.blockView.fraction = 1 - Double(left) / 300
                    self.blockView.barColor = Palette.blue
                }
            } else {
                self.blockView.title = "5u-blok"
                self.blockView.value = "—"
                self.blockView.fraction = nil
            }
        }
    }

    private func pollState() {
        let url = Helper.stateFile
        guard let attrs = try? FileManager.default.attributesOfItem(atPath: url.path),
              let date = attrs[.modificationDate] as? Date
        else { return }
        if date == lastStateDate { return }
        lastStateDate = date
        guard let data = try? Data(contentsOf: url),
              let s = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else { return }

        let status = s["status"] as? String ?? "idle"
        statusView.label = s["label"] as? String ?? "Claude"
        statusView.detail = (s["detail"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? " "
        switch status {
        case "thinking", "tool": statusView.color = Palette.claude
        case "compacting": statusView.color = Palette.blue
        case "waiting": statusView.color = Palette.yellow
        case "done": statusView.color = Palette.green
        default: statusView.color = Palette.idle
        }
        setPulsing(["thinking", "tool", "compacting", "waiting"].contains(status))

        if status != lastStatus {
            // Na elke beurt context/tokens bijwerken; bij een vraag de balk naar voren halen.
            if status == "done" || status == "idle" { refreshStats() }
            if status == "waiting" { present() }
            if s["event"] as? String == "SessionStart" { refreshCommands() }
            lastStatus = status
        }
    }

    private func setPulsing(_ on: Bool) {
        statusView.pulsing = on
        if on, pulseTimer == nil {
            pulseTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 20, repeats: true) { [weak self] _ in
                self?.statusView.phase += 0.35
            }
        } else if !on {
            pulseTimer?.invalidate()
            pulseTimer = nil
            statusView.needsDisplay = true
        }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
