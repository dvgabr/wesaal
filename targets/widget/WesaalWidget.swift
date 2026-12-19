import SwiftUI
import WidgetKit

/**
 The Wesaal widget: the name, the days since the passing as the one big figure,
 and one line of context. Small carries the month's remembered days; medium adds
 the Hijri and Gregorian dates of the passing.

 The card follows the app's own light/night setting, which the app writes into
 the snapshot, rather than the phone's appearance: the widget should look like
 the app the user chose.
 */
struct WesaalEntry: TimelineEntry {
  let date: Date
  let snapshot: WidgetSnapshot
}

struct WesaalProvider: TimelineProvider {
  func placeholder(in context: Context) -> WesaalEntry {
    WesaalEntry(date: Date(), snapshot: .placeholder)
  }

  func getSnapshot(in context: Context, completion: @escaping (WesaalEntry) -> Void) {
    completion(WesaalEntry(date: Date(), snapshot: WidgetSnapshot.read() ?? .placeholder))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<WesaalEntry>) -> Void) {
    let snapshot = WidgetSnapshot.read() ?? .placeholder
    // The app pushes a new snapshot whenever the data changes, so a slow
    // refresh here is only a safety net; an hour keeps the day count honest
    // across midnight.
    let next = Calendar.current.date(byAdding: .hour, value: 1, to: Date()) ?? Date()
    completion(Timeline(entries: [WesaalEntry(date: Date(), snapshot: snapshot)], policy: .after(next)))
  }
}

/// The card uses the app's own font, Cairo, bundled with the extension and
/// named per weight — the same four cuts the app itself loads.
struct WesaalWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let snapshot: WidgetSnapshot

  private var palette: WidgetPalette { .named(snapshot.theme) }
  private var isMedium: Bool { family == .systemMedium }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .firstTextBaseline) {
        Text(snapshot.name)
          .font(.custom("Cairo-SemiBold", size: isMedium ? 17 : 15))
          .foregroundColor(palette.text.asColor)
        Spacer(minLength: 6)
        Text("وصال")
          .font(.custom("Cairo-SemiBold", size: 9.5))
          .foregroundColor(palette.goldText.asColor)
      }

      Spacer(minLength: 2)

      Text(snapshot.daysSinceText)
        .font(.custom("Cairo-Bold", size: isMedium ? 46 : 40))
        .foregroundColor(palette.primary.asColor)
        .minimumScaleFactor(0.7)
        .lineLimit(1)

      Text(snapshot.daysSinceLabel)
        .font(.custom("Cairo-Medium", size: isMedium ? 12 : 11.5))
        .foregroundColor(palette.secondary.asColor)
        .padding(.top, 2)

      Spacer(minLength: 4)

      Rectangle()
        .fill(palette.gold.asColor.opacity(0.45))
        .frame(height: 1)

      Text(snapshot.rememberedText)
        .font(.custom("Cairo-Medium", size: isMedium ? 12 : 10))
        .foregroundColor(palette.secondary.asColor)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
        .padding(.top, 6)

      if isMedium {
        Text("\(snapshot.hijriText) · \(snapshot.gregorianText)")
          .font(.custom("Cairo-Regular", size: 11))
          .foregroundColor(palette.secondary.asColor)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
          .padding(.top, 3)
      }
    }
    .padding(isMedium ? 16 : 15)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    .environment(\.layoutDirection, .rightToLeft)
    .background(palette.surface.asColor)
  }
}

struct WesaalWidget: Widget {
  let kind = "WesaalWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: WesaalProvider()) { entry in
      WesaalWidgetView(snapshot: entry.snapshot)
    }
    .configurationDisplayName("وصال")
    .description("عدد الأيام من الرحيل، وآخر ما تذكّرته هذا الشهر.")
    .supportedFamilies([.systemSmall, .systemMedium])
    .contentMarginsDisabled()
  }
}

@main
struct WesaalWidgetBundle: WidgetBundle {
  var body: some Widget {
    WesaalWidget()
  }
}
