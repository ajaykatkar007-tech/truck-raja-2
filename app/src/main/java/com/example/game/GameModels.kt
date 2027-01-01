package com.example.game

import androidx.compose.ui.graphics.Color

enum class TruckThemeId(
    val jsId: String,
    val displayName: String,
    val companyName: String,
    val routeBadge: String,
    val primaryColor: Color,
    val secondaryColor: Color,
    val accentColor: Color,
    val minLevel: Int = 1
) {
    RAJA_VERMILION(
        jsId = "vermilion",
        displayName = "Raja Vermilion",
        companyName = "SHREE GANESH ROADLINES",
        routeBadge = "MH 12 TR 4082",
        primaryColor = Color(0xFFC62828),
        secondaryColor = Color(0xFFFFC107),
        accentColor = Color(0xFF1B8A5A),
        minLevel = 1
    ),
    MAYUR_EMERALD(
        jsId = "emerald",
        displayName = "Mayur Emerald",
        companyName = "MAYUR EXPRESS LINES",
        routeBadge = "KA 01 AG 7749",
        primaryColor = Color(0xFF00695C),
        secondaryColor = Color(0xFFFFB300),
        accentColor = Color(0xFFD81B60),
        minLevel = 1
    ),
    SURYA_SAFFRON(
        jsId = "saffron",
        displayName = "Surya Saffron",
        companyName = "SURYA DECCAN CARRIERS",
        routeBadge = "RJ 14 GC 5591",
        primaryColor = Color(0xFFE65100),
        secondaryColor = Color(0xFF1565C0),
        accentColor = Color(0xFF2E7D32),
        minLevel = 1
    ),
    ROYAL_INDIGO(
        jsId = "royal_indigo",
        displayName = "Royal Indigo",
        companyName = "DECCAN ROYAL FLEET",
        routeBadge = "MH 14 RX 9001",
        primaryColor = Color(0xFF1A237E),
        secondaryColor = Color(0xFFFFD54F),
        accentColor = Color(0xFFE91E63),
        minLevel = 2
    ),
    MARIGOLD_GOLD(
        jsId = "marigold_gold",
        displayName = "Marigold Gold",
        companyName = "SHREE MARIGOLD CARGO",
        routeBadge = "GJ 01 MG 3312",
        primaryColor = Color(0xFFF9A825),
        secondaryColor = Color(0xFFB71C1C),
        accentColor = Color(0xFF00695C),
        minLevel = 3
    ),
    PEACOCK_VIOLET(
        jsId = "peacock_violet",
        displayName = "Peacock Violet",
        companyName = "MAHARAJA EXPRESS",
        routeBadge = "DL 01 MH 7777",
        primaryColor = Color(0xFF4A148C),
        secondaryColor = Color(0xFF00E5FF),
        accentColor = Color(0xFFFF6D00),
        minLevel = 4
    );

    companion object {
        fun fromJsId(id: String): TruckThemeId =
            entries.firstOrNull { it.jsId == id } ?: RAJA_VERMILION
    }
}

enum class UpgradeType(val title: String, val effectDesc: String) {
    ENGINE("Engine", "More torque & top speed"),
    TYRES("Tyres", "Stronger grip, better in rain"),
    FUEL_TANK("Fuel Tank", "Larger diesel capacity (+45 L/lv)"),
    SUSPENSION("Suspension", "Less cargo damage on bumps"),
    BRAKES("Brakes", "Shorter air-brake stopping");

    companion object {
        // Prices from Level 1->2 (Rs 2,000) up to Level 4->5 (Rs 40,000)
        fun priceForNextLevel(currentLevel: Int): Int? = when (currentLevel) {
            1 -> 2000
            2 -> 6000
            3 -> 16000
            4 -> 40000
            else -> null
        }

        fun tankCapacityForLevel(fuelTankLevel: Int): Float =
            220f + (fuelTankLevel.coerceIn(1, 5) - 1) * 45f
    }
}

enum class CosmeticType(val title: String, val desc: String, val priceRs: Int) {
    EXTRA_TASSELS("Extra Tassels", "More hanging paranda tassels", 1200),
    BIG_CROWN("Bigger Crown", "Tall grand painted Taj crown", 2800),
    MORE_FAIRY_LIGHTS("More Fairy Lights", "Glowing outer cab bulb row", 2200),
    HORN_PACK("Horn Sound Pack", "Festive 5-note pressure horn", 1500)
}

data class TruckUpgrades(
    val engineLevel: Int = 1,
    val tyresLevel: Int = 1,
    val fuelTankLevel: Int = 1,
    val suspensionLevel: Int = 1,
    val brakesLevel: Int = 1
) {
    fun levelOf(type: UpgradeType): Int = when (type) {
        UpgradeType.ENGINE -> engineLevel
        UpgradeType.TYRES -> tyresLevel
        UpgradeType.FUEL_TANK -> fuelTankLevel
        UpgradeType.SUSPENSION -> suspensionLevel
        UpgradeType.BRAKES -> brakesLevel
    }

    val tankCapacityLiters: Float
        get() = UpgradeType.tankCapacityForLevel(fuelTankLevel)
}

data class TruckCosmetics(
    val owned: Set<CosmeticType> = emptySet(),
    val equipped: Set<CosmeticType> = emptySet()
)

data class PlayerStats(
    val totalKmDriven: Float = 0f,
    val deliveriesCompleted: Int = 0,
    val totalEarningsRs: Int = 0,
    val bestStarRating: Int = 0
)

enum class CameraMode(val jsId: String, val label: String) {
    THIRD_PERSON("third", "CHASE"),
    CABIN("cabin", "CABIN")
}

enum class GameScreenMode(val jsId: String) {
    GARAGE("garage"),
    SHOP("garage"),
    STATS("garage"),
    JOBS("garage"),
    DRIVING("driving"),
    RESULT("garage")
}

data class TollPopup(
    val amountRs: Int,
    val label: String,
    val isViolation: Boolean = false
)

data class GameTelemetry(
    val speedKmh: Int = 0,
    val rpm: Int = 720,
    val maxRpm: Int = 2650,
    val gear: Int = 1,
    val fuelPct: Int = 100,
    val fuelLiters: Float = MissionCatalog.TANK_CAPACITY_LITERS,
    val distanceKm: Float = 0f,
    val distanceMeters: Float = 0f,
    val timeOfDay: Float = 16.4f,
    val slopeDeg: Int = 0,
    val headlightMode: Int = 1, // 0 OFF, 1 LOW, 2 HIGH
    val isOutOfFuel: Boolean = false,
    val nightFactor: Float = 0f,
    val pitchDeg: Int = 0,
    val rollDeg: Int = 0,
    val throttle: Float = 0f,
    val brake: Float = 0f,
    val handbrake: Boolean = false,
    val signalState: String = "NONE", // NONE | GREEN | RED
    val signalDistM: Int = 999,
    val tollS: Int = -1,
    val tollDistM: Int = 999,
    val inTollZone: Boolean = false,
    val tollPaid: Boolean = false,
    val pumpS: Int = -1,
    val pumpDistM: Int = 999,
    val inPumpZone: Boolean = false,
    val weather: String = "CLEAR", // CLEAR | RAIN | FOG
    val rainIntensity: Float = 0f,
    val fogIntensity: Float = 0f,
    val destBearingDeg: Float = 0f,
    val miniMapPoints: List<Float> = emptyList()
) {
    val gearLabel: String
        get() = when (gear) {
            -1 -> "R"
            0 -> "N"
            else -> gear.toString()
        }

    val headlightLabel: String
        get() = when (headlightMode) {
            0 -> "OFF"
            1 -> "LOW"
            else -> "HIGH"
        }

    val formattedClock: String
        get() {
            val h = timeOfDay.toInt() % 24
            val m = ((timeOfDay - timeOfDay.toInt()) * 60).toInt().coerceIn(0, 59)
            return "%02d:%02d".format(h, m)
        }
}

enum class GraphicsTier(
    val jsId: String,
    val label: String,
    val desc: String
) {
    BALANCED("balanced", "Balanced", "30 FPS target • lower DPR"),
    HIGH("high", "High", "45 FPS target • crisp DPR"),
    ULTRA("ultra", "Ultra", "60 FPS target • max clarity");

    companion object {
        fun fromJsId(id: String): GraphicsTier =
            entries.firstOrNull { it.jsId.equals(id, ignoreCase = true) } ?: ULTRA
    }
}

data class GraphicsStats(
    val fps: Int = 0,
    val frameMs: Float = 0f,
    val tier: GraphicsTier = GraphicsTier.ULTRA,
    val recommendedTier: GraphicsTier = GraphicsTier.ULTRA,
    val autoMode: Boolean = true,
    val renderScale: Float = 1f,
    val effectiveDpr: Float = 1f,
    val drawCalls: Int = 0,
    val triangles: Int = 0,
    val textures: Int = 0,
    val geometries: Int = 0,
    val contextLost: Boolean = false,
    val dynamicResEnabled: Boolean = true,
    val gpuSummary: String = "Detecting GPU…",
    val webgl2: Boolean = false,
    val maxTextureSize: Int = 0,
    val maxAnisotropy: Int = 1,
    val envLabel: String = "DAY",
    val gradingMode: String = "ACES",
    val clearcoat: Float = 0f,
    val exposure: Float = 1f,
    val ssaoEnabled: Boolean = false,
    val ssaoStatus: String = "ULTRA ONLY",
    val particles: Int = 0,
    val fogLabel: String = "MIST",
    val motionBlurEnabled: Boolean = false,
    val motionBlurPct: Int = 0,
    val planarStatus: String = "ULTRA",
    val terrainLod: String = "LOW"
)

data class GameUiState(
    val screenMode: GameScreenMode = GameScreenMode.GARAGE,
    val selectedTheme: TruckThemeId = TruckThemeId.RAJA_VERMILION,
    val cameraMode: CameraMode = CameraMode.THIRD_PERSON,
    val tiltEnabled: Boolean = false,
    val isWebReady: Boolean = false,
    val webglError: String? = null,
    val webglContextLostMessage: String? = null,
    val bestDistanceKm: Float = 0f,
    val throttle: Float = 0f,
    val brake: Float = 0f,
    val steerInput: Float = 0f,
    val hornActive: Boolean = false,
    val moneyRs: Int = MissionCatalog.STARTING_MONEY_RS,
    val xp: Int = 0,
    val deliveriesCompleted: Int = 0,
    val availableJobs: List<DeliveryJob> = emptyList(),
    val activeMission: ActiveMission? = null,
    val deliveryResult: DeliveryResult? = null,
    val statusBanner: String? = null,
    val tollPopup: TollPopup? = null,
    val refuelModalOpen: Boolean = false,
    val upgrades: TruckUpgrades = TruckUpgrades(),
    val cosmetics: TruckCosmetics = TruckCosmetics(),
    val stats: PlayerStats = PlayerStats(),
    val previewCosmetic: CosmeticType? = null,
    val graphicsTier: GraphicsTier = GraphicsTier.ULTRA,
    val graphicsAutoMode: Boolean = true,
    val dynamicResEnabled: Boolean = true,
    val ssaoEnabled: Boolean = false,
    val motionBlurEnabled: Boolean = false,
    val debugOverlayEnabled: Boolean = false,
    val graphicsSettingsOpen: Boolean = false,
    val graphicsStats: GraphicsStats = GraphicsStats(),
    val telemetry: GameTelemetry = GameTelemetry()
) {
    val playerLevel: Int
        get() = MissionCatalog.levelFromXp(xp)
}
