package com.gabrwesaal.memorial.widget

// `R` is generated in the app's own namespace, not in this subpackage, so it has
// to be imported. The prebuild plugin rewrites this line from the real
// applicationId in app.json, so renaming the app's package does not break it.
import com.gabrwesaal.memorial.R

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import org.json.JSONObject
import java.io.File

/**
 * The home-screen widget.
 *
 * It draws and decides nothing: every string — the Arabic wording, the digits,
 * the Hijri and Gregorian dates — is finished by the app before it writes the
 * snapshot (see `src/utils/widgetSnapshot.ts`). This class reads that file,
 * lays it out, and opens the app when tapped. A phone that has never been given
 * a snapshot shows the same placeholder the iOS widget shows.
 */
class WesaalWidgetProvider : AppWidgetProvider() {

  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    val snapshot = readSnapshot(context)
    for (id in appWidgetIds) {
      appWidgetManager.updateAppWidget(id, buildViews(context, snapshot))
    }
  }

  /** A tap on the card opens the app; nothing else is wired to it. */
  private fun openApp(context: Context): PendingIntent {
    val intent = context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?: Intent(Intent.ACTION_MAIN).setPackage(context.packageName)
    intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    return PendingIntent.getActivity(
      context,
      0,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun buildViews(context: Context, snapshot: JSONObject?): RemoteViews {
    val views = RemoteViews(context.packageName, R.layout.wesaal_widget)
    val theme = snapshot?.optString("theme") ?: "light"
    val night = theme == "night"

    val surface = Color.parseColor(if (night) "#16211C" else "#FFFFFF")
    val border = Color.parseColor(if (night) "#2A3A32" else "#E7E1D6")
    val text = Color.parseColor(if (night) "#F2EFE7" else "#14251E")
    val secondary = Color.parseColor(if (night) "#B9C4BD" else "#4E5F57")
    val primary = Color.parseColor(if (night) "#8FBFA6" else "#2D5A4C")
    // The gold the app uses: a decorative hairline, and the wordmark's own
    // readable gold, exactly as the mockup and the iOS widget use them.
    val gold = Color.parseColor(if (night) "#0feca2" else "#C8A97E")
    val goldText = Color.parseColor(if (night) "#2cc18f" else "#866227")

    views.setInt(R.id.wesaal_widget_card, "setBackgroundColor", surface)
    views.setTextColor(R.id.wesaal_widget_name, text)
    views.setTextColor(R.id.wesaal_widget_days, primary)
    views.setTextColor(R.id.wesaal_widget_days_label, secondary)
    views.setTextColor(R.id.wesaal_widget_remembered, secondary)
    views.setTextColor(R.id.wesaal_widget_dates, secondary)
    views.setTextColor(R.id.wesaal_widget_wordmark, goldText)
    // 45% of the gold, the same opacity the iOS rule is drawn with.
    views.setInt(R.id.wesaal_widget_rule, "setBackgroundColor", withAlpha(gold, 0.45f))
    // RemoteViews cannot draw a rounded border in every launcher, so the card
    // carries its own inset and the border colour is applied where supported.
    views.setInt(R.id.wesaal_widget_root, "setBackgroundColor", border)

    if (snapshot == null) {
      views.setTextViewText(R.id.wesaal_widget_name, "وصال")
      views.setTextViewText(R.id.wesaal_widget_days, "—")
      views.setTextViewText(R.id.wesaal_widget_days_label, "افتح التطبيق لتعرض الذكرى")
      views.setTextViewText(R.id.wesaal_widget_remembered, "")
      views.setTextViewText(R.id.wesaal_widget_dates, "")
    } else {
      views.setTextViewText(R.id.wesaal_widget_name, snapshot.optString("name"))
      views.setTextViewText(R.id.wesaal_widget_days, snapshot.optString("daysSinceText"))
      views.setTextViewText(R.id.wesaal_widget_days_label, snapshot.optString("daysSinceLabel"))
      views.setTextViewText(R.id.wesaal_widget_remembered, snapshot.optString("rememberedText"))
      val hijri = snapshot.optString("hijriText")
      val gregorian = snapshot.optString("gregorianText")
      val dates = listOf(hijri, gregorian).filter { it.isNotEmpty() }.joinToString(" · ")
      views.setTextViewText(R.id.wesaal_widget_dates, dates)
    }

    views.setOnClickPendingIntent(R.id.wesaal_widget_root, openApp(context))
    return views
  }

  /** A colour at the given opacity, which RemoteViews needs as an ARGB int. */
  private fun withAlpha(color: Int, alpha: Float): Int =
    Color.argb(
      (alpha * 255).toInt().coerceIn(0, 255),
      Color.red(color),
      Color.green(color),
      Color.blue(color),
    )

  /**
   * The snapshot the app last wrote.
   *
   * `expo-file-system` writes into the app's files directory; the two candidate
   * names cover a standalone build and the older per-experience folder, so a
   * snapshot written either way is found.
   */
  private fun readSnapshot(context: Context): JSONObject? {
    val candidates = listOf(
      File(context.filesDir, "wesaal-widget.json"),
      File(File(context.filesDir, "ExperienceData"), "wesaal-widget.json"),
    )
    for (file in candidates) {
      if (!file.exists()) continue
      try {
        return JSONObject(file.readText())
      } catch (_: Exception) {
        // A half-written file is not worth a crash; the placeholder shows.
      }
    }
    return null
  }

  companion object {
    /** Called by the app after it writes a new snapshot. */
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, WesaalWidgetProvider::class.java))
      if (ids.isEmpty()) return
      val intent = Intent(context, WesaalWidgetProvider::class.java)
      intent.action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
      intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
      context.sendBroadcast(intent)
    }
  }
}
