import SwiftUI
import Foundation

/**
 The one thing the app and the widget share.
 
 The app formats every string before it writes it — the Arabic wording, the
 digits (٠١٢٣ or 0123), the Hijri and Gregorian dates — so the widget has no
 Arabic of its own to get wrong and no locale to guess. These keys are the
 contract; `src/utils/widgetSnapshot.ts` writes exactly them.
 */
struct WidgetSnapshot: Codable {
  let version: Int
  let name: String
  let daysSinceText: String
  let daysSinceLabel: String
  let rememberedText: String
  let hijriText: String
  let gregorianText: String
  let theme: String
  let updatedAt: String

  static let appGroup = "group.com.gabrwesaal.memorial"
  static let storageKey = "wesaal.widget.snapshot"

  static let placeholder = WidgetSnapshot(
    version: 1,
    name: "فاطمة",
    daysSinceText: "٣٥٤",
    daysSinceLabel: "يوم من الرحيل",
    rememberedText: "٤ أيام تذكّر في ديسمبر",
    hijriText: "٩ رجب ١٤٤٧ هـ",
    gregorianText: "٣٠ ديسمبر ٢٠٢٥",
    theme: "light",
    updatedAt: ""
  )

  /// Reads what the app last wrote. A widget that has never been given a
  /// snapshot shows the placeholder rather than an empty card.
  static func read() -> WidgetSnapshot? {
    guard
      let defaults = UserDefaults(suiteName: appGroup),
      let json = defaults.string(forKey: storageKey),
      let data = json.data(using: .utf8)
    else { return nil }
    return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
  }
}

/// The app's own two palettes, so the widget and the app never disagree.
struct WidgetPalette {
  let surface: String
  let border: String
  let text: String
  let secondary: String
  let primary: String
  let gold: String
  let goldText: String

  static let light = WidgetPalette(
    surface: "#FFFFFF",
    border: "#EAE4D8",
    text: "#1E2926",
    secondary: "#59615E",
    primary: "#2D5A4C",
    gold: "#C8A97E",
    goldText: "#866227"
  )

  static let night = WidgetPalette(
    surface: "#1F2C3A",
    border: "#2B3B4B",
    text: "#F5F5F5",
    secondary: "#A8B5C2",
    primary: "#2cc18f",
    gold: "#0feca2",
    goldText: "#2cc18f"
  )

  static func named(_ name: String) -> WidgetPalette {
    name == "night" ? .night : .light
  }
}

extension String {
  /// `#RRGGBB` into a Color, with a sane fallback so a bad value is visible
  /// rather than invisible.
  var asColor: Color {
    var hex = self.trimmingCharacters(in: .whitespacesAndNewlines)
    if hex.hasPrefix("#") { hex.removeFirst() }
    guard hex.count == 6, let value = UInt64(hex, radix: 16) else { return Color.gray }
    return Color(
      red: Double((value >> 16) & 0xFF) / 255,
      green: Double((value >> 8) & 0xFF) / 255,
      blue: Double(value & 0xFF) / 255
    )
  }
}
