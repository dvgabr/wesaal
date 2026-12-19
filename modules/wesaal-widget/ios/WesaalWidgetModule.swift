import ExpoModulesCore
import WidgetKit

// The one bridge the widget needs: the app writes a small JSON blob into the
// App Group, then asks WidgetKit to redraw. Nothing else crosses the boundary,
// which is why the widget has no logic of its own to keep in sync.
public class WesaalWidgetModule: Module {
  private let appGroup = "group.com.gabrwesaal.memorial"
  private let snapshotKey = "wesaal.widget.snapshot"

  public func definition() -> ModuleDefinition {
    Name("WesaalWidget")

    Function("setSnapshot") { (json: String) in
      guard let defaults = UserDefaults(suiteName: self.appGroup) else { return }
      defaults.set(json, forKey: self.snapshotKey)
      if #available(iOS 14.0, *) {
        WidgetCenter.shared.reloadAllTimelines()
      }
    }

    Function("clearSnapshot") {
      guard let defaults = UserDefaults(suiteName: self.appGroup) else { return }
      defaults.removeObject(forKey: self.snapshotKey)
      if #available(iOS 14.0, *) {
        WidgetCenter.shared.reloadAllTimelines()
      }
    }
  }
}
