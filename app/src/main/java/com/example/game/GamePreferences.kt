package com.example.game

import android.content.Context

class GamePreferences(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    var selectedTheme: TruckThemeId
        get() = TruckThemeId.fromJsId(prefs.getString(KEY_THEME, TruckThemeId.RAJA_VERMILION.jsId) ?: "vermilion")
        set(value) = prefs.edit().putString(KEY_THEME, value.jsId).apply()

    var cameraMode: CameraMode
        get() {
            val raw = prefs.getString(KEY_CAMERA, CameraMode.THIRD_PERSON.jsId)
            return if (raw == CameraMode.CABIN.jsId) CameraMode.CABIN else CameraMode.THIRD_PERSON
        }
        set(value) = prefs.edit().putString(KEY_CAMERA, value.jsId).apply()

    var tiltEnabled: Boolean
        get() = prefs.getBoolean(KEY_TILT, false)
        set(value) = prefs.edit().putBoolean(KEY_TILT, value).apply()

    var bestDistanceKm: Float
        get() = prefs.getFloat(KEY_BEST_DIST, 0f)
        set(value) = prefs.edit().putFloat(KEY_BEST_DIST, value).apply()

    var moneyRs: Int
        get() = prefs.getInt(KEY_MONEY_RS, MissionCatalog.STARTING_MONEY_RS)
        set(value) = prefs.edit().putInt(KEY_MONEY_RS, value.coerceAtLeast(0)).apply()

    var xp: Int
        get() = prefs.getInt(KEY_XP, 0)
        set(value) = prefs.edit().putInt(KEY_XP, value.coerceAtLeast(0)).apply()

    var deliveriesCompleted: Int
        get() = prefs.getInt(KEY_DELIVERIES, 0)
        set(value) = prefs.edit().putInt(KEY_DELIVERIES, value.coerceAtLeast(0)).apply()

    var lastDailyBonusDate: String
        get() = prefs.getString(KEY_DAILY_DATE, "") ?: ""
        set(value) = prefs.edit().putString(KEY_DAILY_DATE, value).apply()

    var savedFuelPct: Int
        get() = prefs.getInt(KEY_FUEL_PCT, 100)
        set(value) = prefs.edit().putInt(KEY_FUEL_PCT, value.coerceIn(0, 100)).apply()

    var upgrades: TruckUpgrades
        get() = TruckUpgrades(
            engineLevel = prefs.getInt(KEY_UPG_ENGINE, 1).coerceIn(1, 5),
            tyresLevel = prefs.getInt(KEY_UPG_TYRES, 1).coerceIn(1, 5),
            fuelTankLevel = prefs.getInt(KEY_UPG_TANK, 1).coerceIn(1, 5),
            suspensionLevel = prefs.getInt(KEY_UPG_SUSP, 1).coerceIn(1, 5),
            brakesLevel = prefs.getInt(KEY_UPG_BRAKES, 1).coerceIn(1, 5)
        )
        set(value) = prefs.edit()
            .putInt(KEY_UPG_ENGINE, value.engineLevel.coerceIn(1, 5))
            .putInt(KEY_UPG_TYRES, value.tyresLevel.coerceIn(1, 5))
            .putInt(KEY_UPG_TANK, value.fuelTankLevel.coerceIn(1, 5))
            .putInt(KEY_UPG_SUSP, value.suspensionLevel.coerceIn(1, 5))
            .putInt(KEY_UPG_BRAKES, value.brakesLevel.coerceIn(1, 5))
            .apply()

    var ownedCosmetics: Set<CosmeticType>
        get() = (prefs.getStringSet(KEY_COSM_OWNED, emptySet()) ?: emptySet())
            .mapNotNull { runCatching { CosmeticType.valueOf(it) }.getOrNull() }
            .toSet()
        set(value) = prefs.edit().putStringSet(KEY_COSM_OWNED, value.map { it.name }.toSet()).apply()

    var equippedCosmetics: Set<CosmeticType>
        get() = (prefs.getStringSet(KEY_COSM_EQUIPPED, emptySet()) ?: emptySet())
            .mapNotNull { runCatching { CosmeticType.valueOf(it) }.getOrNull() }
            .toSet()
        set(value) = prefs.edit().putStringSet(KEY_COSM_EQUIPPED, value.map { it.name }.toSet()).apply()

    var totalKmDriven: Float
        get() = prefs.getFloat(KEY_TOTAL_KM, 0f)
        set(value) = prefs.edit().putFloat(KEY_TOTAL_KM, value.coerceAtLeast(0f)).apply()

    var totalEarningsRs: Int
        get() = prefs.getInt(KEY_TOTAL_EARNINGS, 0)
        set(value) = prefs.edit().putInt(KEY_TOTAL_EARNINGS, value.coerceAtLeast(0)).apply()

    var bestStarRating: Int
        get() = prefs.getInt(KEY_BEST_STARS, 0)
        set(value) = prefs.edit().putInt(KEY_BEST_STARS, value.coerceIn(0, 5)).apply()

    var graphicsTier: GraphicsTier
        get() = GraphicsTier.fromJsId(prefs.getString(KEY_GFX_TIER, GraphicsTier.ULTRA.jsId) ?: "ultra")
        set(value) = prefs.edit().putString(KEY_GFX_TIER, value.jsId).apply()

    var graphicsAutoMode: Boolean
        get() = prefs.getBoolean(KEY_GFX_AUTO, true)
        set(value) = prefs.edit().putBoolean(KEY_GFX_AUTO, value).apply()

    var dynamicResEnabled: Boolean
        get() = prefs.getBoolean(KEY_GFX_DYN_RES, true)
        set(value) = prefs.edit().putBoolean(KEY_GFX_DYN_RES, value).apply()

    var ssaoEnabled: Boolean
        get() = prefs.getBoolean(KEY_GFX_SSAO, false)
        set(value) = prefs.edit().putBoolean(KEY_GFX_SSAO, value).apply()

    var motionBlurEnabled: Boolean
        get() = prefs.getBoolean(KEY_GFX_MOTION_BLUR, false)
        set(value) = prefs.edit().putBoolean(KEY_GFX_MOTION_BLUR, value).apply()

    var debugOverlayEnabled: Boolean
        get() = prefs.getBoolean(KEY_GFX_DEBUG, false)
        set(value) = prefs.edit().putBoolean(KEY_GFX_DEBUG, value).apply()

    private companion object {
        const val PREFS_NAME = "highway_raja_prefs"
        const val KEY_THEME = "selected_theme"
        const val KEY_CAMERA = "camera_mode"
        const val KEY_TILT = "tilt_enabled"
        const val KEY_BEST_DIST = "best_distance_km"
        const val KEY_MONEY_RS = "money_rs"
        const val KEY_XP = "xp_points"
        const val KEY_DELIVERIES = "deliveries_completed"
        const val KEY_DAILY_DATE = "last_daily_bonus_date"
        const val KEY_FUEL_PCT = "saved_fuel_pct"
        const val KEY_UPG_ENGINE = "upg_engine"
        const val KEY_UPG_TYRES = "upg_tyres"
        const val KEY_UPG_TANK = "upg_fuel_tank"
        const val KEY_UPG_SUSP = "upg_suspension"
        const val KEY_UPG_BRAKES = "upg_brakes"
        const val KEY_COSM_OWNED = "cosm_owned"
        const val KEY_COSM_EQUIPPED = "cosm_equipped"
        const val KEY_TOTAL_KM = "stats_total_km"
        const val KEY_TOTAL_EARNINGS = "stats_total_earnings"
        const val KEY_BEST_STARS = "stats_best_stars"
        const val KEY_GFX_TIER = "gfx_tier"
        const val KEY_GFX_AUTO = "gfx_auto_mode"
        const val KEY_GFX_DYN_RES = "gfx_dynamic_res"
        const val KEY_GFX_SSAO = "gfx_ssao_enabled"
        const val KEY_GFX_MOTION_BLUR = "gfx_motion_blur_enabled"
        const val KEY_GFX_DEBUG = "gfx_debug_overlay"
    }
}
