package com.example.game

import android.app.Application
import android.os.Handler
import android.os.Looper
import androidx.lifecycle.AndroidViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.roundToInt

class GameViewModel(application: Application) : AndroidViewModel(application) {

    private val prefs = GamePreferences(application)
    private val mainHandler = Handler(Looper.getMainLooper())

    private val initialXp = prefs.xp
    private val initialLevel = MissionCatalog.levelFromXp(initialXp)
    private val initialDailyClaimed = prefs.lastDailyBonusDate == MissionCatalog.todayKey()
    private val initialUpgrades = prefs.upgrades
    private val initialCosmetics = TruckCosmetics(
        owned = prefs.ownedCosmetics,
        equipped = prefs.equippedCosmetics
    )
    private val initialStats = PlayerStats(
        totalKmDriven = prefs.totalKmDriven,
        deliveriesCompleted = prefs.deliveriesCompleted,
        totalEarningsRs = prefs.totalEarningsRs,
        bestStarRating = prefs.bestStarRating
    )

    private val _uiState = MutableStateFlow(
        GameUiState(
            selectedTheme = prefs.selectedTheme,
            cameraMode = prefs.cameraMode,
            tiltEnabled = prefs.tiltEnabled,
            bestDistanceKm = prefs.bestDistanceKm,
            moneyRs = prefs.moneyRs,
            xp = initialXp,
            deliveriesCompleted = prefs.deliveriesCompleted,
            upgrades = initialUpgrades,
            cosmetics = initialCosmetics,
            stats = initialStats,
            graphicsTier = prefs.graphicsTier,
            graphicsAutoMode = prefs.graphicsAutoMode,
            dynamicResEnabled = prefs.dynamicResEnabled,
            ssaoEnabled = prefs.ssaoEnabled,
            motionBlurEnabled = prefs.motionBlurEnabled,
            debugOverlayEnabled = prefs.debugOverlayEnabled,
            availableJobs = MissionCatalog.generateAvailableJobs(initialLevel, initialDailyClaimed)
        )
    )
    val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

    private var jsExecutor: ((String) -> Unit)? = null
    private var wheelSteerOverride = 0f
    private var lastTelemetryTimeMs = 0L
    private var lastSpeedKmh = 0
    private var lastDistanceKm = 0f
    private var lastDamageCooldownMs = 0L
    private var missionStartFuelLiters = initialUpgrades.tankCapacityLiters
    private var lastPersistedFuelPct = -1
    private var lastHandledTollS = -1
    private var dismissedPumpS = -1

    val tiltController = TiltSteeringController(application) { tiltValue ->
        if (_uiState.value.tiltEnabled && _uiState.value.screenMode == GameScreenMode.DRIVING) {
            val combined = if (wheelSteerOverride != 0f) wheelSteerOverride else tiltValue
            _uiState.update { it.copy(steerInput = combined) }
            pushControlsToJs()
        }
    }

    fun attachJsExecutor(executor: (String) -> Unit) {
        jsExecutor = executor
    }

    fun detachJsExecutor() {
        jsExecutor = null
    }

    fun onWebReady() {
        mainHandler.post {
            val s = _uiState.value
            val tankCap = s.upgrades.tankCapacityLiters
            val savedLiters = (prefs.savedFuelPct / 100f) * tankCap
            _uiState.update { it.copy(isWebReady = true, webglError = null) }
            evalJs("window.TruckGame && window.TruckGame.setTheme('${s.selectedTheme.jsId}');")
            pushUpgradesToJs(s.upgrades)
            pushCosmeticsToJs(s.cosmetics.equipped)
            evalJs("window.TruckGame && window.TruckGame.setCameraMode('${s.cameraMode.jsId}');")
            evalJs("window.TruckGame && window.TruckGame.setFuelLiters($savedLiters);")
            evalJs("window.TruckGame && window.TruckGame.setQualityTier('${s.graphicsTier.jsId}', ${s.graphicsAutoMode});")
            evalJs("window.TruckGame && window.TruckGame.setDynamicResolution(${s.dynamicResEnabled});")
            evalJs("window.TruckGame && window.TruckGame.setSsaoEnabled(${s.ssaoEnabled});")
            evalJs("window.TruckGame && window.TruckGame.setMotionBlurEnabled(${s.motionBlurEnabled});")
            evalJs("window.TruckGame && window.TruckGame.setMode('${s.screenMode.jsId}');")
            pushControlsToJs()
        }
    }

    fun onGraphicsInfoJson(jsonStr: String) {
        mainHandler.post {
            runCatching {
                val obj = JSONObject(jsonStr)
                val parsed = parseGraphicsStats(obj)
                _uiState.update {
                    it.copy(
                        graphicsStats = parsed,
                        graphicsTier = if (it.graphicsAutoMode) parsed.tier else it.graphicsTier
                    )
                }
            }
        }
    }

    fun onContextStatus(lost: Boolean, message: String) {
        mainHandler.post {
            _uiState.update {
                it.copy(
                    webglContextLostMessage = if (lost) message.ifBlank { "WebGL context lost — waiting to restore…" } else null,
                    graphicsStats = it.graphicsStats.copy(contextLost = lost)
                )
            }
            if (!lost && message.isNotBlank()) {
                showBanner(message)
            }
        }
    }

    private fun parseGraphicsStats(obj: JSONObject): GraphicsStats {
        return GraphicsStats(
            fps = obj.optInt("fps", 0),
            frameMs = obj.optDouble("frameMs", 0.0).toFloat(),
            tier = GraphicsTier.fromJsId(obj.optString("tier", "ultra")),
            recommendedTier = GraphicsTier.fromJsId(obj.optString("recommendedTier", "ultra")),
            autoMode = obj.optBoolean("autoMode", true),
            renderScale = obj.optDouble("renderScale", 1.0).toFloat(),
            effectiveDpr = obj.optDouble("effectiveDpr", 1.0).toFloat(),
            drawCalls = obj.optInt("drawCalls", 0),
            triangles = obj.optInt("triangles", 0),
            textures = obj.optInt("textures", 0),
            geometries = obj.optInt("geometries", 0),
            contextLost = obj.optBoolean("contextLost", false),
            dynamicResEnabled = obj.optBoolean("dynamicResEnabled", true),
            gpuSummary = obj.optString("gpuSummary", "Unknown GPU"),
            webgl2 = obj.optBoolean("webgl2", false),
            maxTextureSize = obj.optInt("maxTextureSize", 0),
            maxAnisotropy = obj.optInt("maxAnisotropy", 1),
            envLabel = obj.optString("envLabel", "DAY"),
            gradingMode = obj.optString("gradingMode", "ACES"),
            clearcoat = obj.optDouble("clearcoat", 0.0).toFloat(),
            exposure = obj.optDouble("exposure", 1.0).toFloat(),
            ssaoEnabled = obj.optBoolean("ssaoEnabled", false),
            ssaoStatus = obj.optString("ssaoStatus", "ULTRA ONLY"),
            particles = obj.optInt("particles", 0),
            fogLabel = obj.optString("fogLabel", "MIST"),
            motionBlurEnabled = obj.optBoolean("motionBlurEnabled", false),
            motionBlurPct = obj.optInt("motionBlurPct", 0),
            planarStatus = obj.optString("planarStatus", "ULTRA"),
            terrainLod = obj.optString("terrainLod", "LOW")
        )
    }

    fun onWebError(message: String) {
        mainHandler.post {
            _uiState.update { it.copy(webglError = message) }
        }
    }

    fun onTelemetryJson(jsonStr: String) {
        mainHandler.post {
            runCatching {
                val nowMs = System.currentTimeMillis()
                val dtSec = if (lastTelemetryTimeMs == 0L) 0.055f else ((nowMs - lastTelemetryTimeMs) / 1000f).coerceIn(0.01f, 0.25f)
                lastTelemetryTimeMs = nowMs

                val obj = JSONObject(jsonStr)
                val mapArr = obj.optJSONArray("miniMap")
                val points = if (mapArr != null) {
                    List(mapArr.length()) { i -> mapArr.optDouble(i, 0.0).toFloat() }
                } else {
                    emptyList()
                }
                val distKm = obj.optDouble("distanceKm", 0.0).toFloat()
                val distM = obj.optDouble("distanceMeters", distKm * 1000.0).toFloat()
                val fuelPct = obj.optInt("fuelPct", 100)
                val fuelLiters = obj.optDouble("fuelLiters", MissionCatalog.TANK_CAPACITY_LITERS.toDouble()).toFloat()
                if (fuelPct != lastPersistedFuelPct) {
                    prefs.savedFuelPct = fuelPct
                    lastPersistedFuelPct = fuelPct
                }

                var best = _uiState.value.bestDistanceKm
                if (distKm > best) {
                    best = distKm
                    prefs.bestDistanceKm = best
                }

                // Accumulate lifetime distance driven
                var updatedStats = _uiState.value.stats
                val deltaKm = distKm - lastDistanceKm
                if (_uiState.value.screenMode == GameScreenMode.DRIVING && deltaKm > 0f && deltaKm < 0.5f) {
                    val newTotalKm = updatedStats.totalKmDriven + deltaKm
                    updatedStats = updatedStats.copy(totalKmDriven = newTotalKm)
                    prefs.totalKmDriven = newTotalKm
                }
                lastDistanceKm = distKm

                val telemetry = GameTelemetry(
                    speedKmh = obj.optInt("speedKmh", 0),
                    rpm = obj.optInt("rpm", 720),
                    maxRpm = obj.optInt("maxRpm", 2650),
                    gear = obj.optInt("gear", 1),
                    fuelPct = fuelPct,
                    fuelLiters = fuelLiters,
                    distanceKm = distKm,
                    distanceMeters = distM,
                    timeOfDay = obj.optDouble("timeOfDay", 16.4).toFloat(),
                    slopeDeg = obj.optInt("slopeDeg", 0),
                    headlightMode = obj.optInt("headlightMode", 1),
                    isOutOfFuel = obj.optBoolean("isOutOfFuel", false),
                    nightFactor = obj.optDouble("nightFactor", 0.0).toFloat(),
                    pitchDeg = obj.optInt("pitchDeg", 0),
                    rollDeg = obj.optInt("rollDeg", 0),
                    throttle = obj.optDouble("throttle", 0.0).toFloat(),
                    brake = obj.optDouble("brake", 0.0).toFloat(),
                    handbrake = obj.optBoolean("handbrake", false),
                    signalState = obj.optString("signalState", "NONE"),
                    signalDistM = obj.optInt("signalDistM", 999),
                    tollS = obj.optInt("tollS", -1),
                    tollDistM = obj.optInt("tollDistM", 999),
                    inTollZone = obj.optBoolean("inTollZone", false),
                    tollPaid = obj.optBoolean("tollPaid", false),
                    pumpS = obj.optInt("pumpS", -1),
                    pumpDistM = obj.optInt("pumpDistM", 999),
                    inPumpZone = obj.optBoolean("inPumpZone", false),
                    weather = obj.optString("weather", "CLEAR"),
                    rainIntensity = obj.optDouble("rainIntensity", 0.0).toFloat(),
                    fogIntensity = obj.optDouble("fogIntensity", 0.0).toFloat(),
                    destBearingDeg = obj.optDouble("destBearingDeg", 0.0).toFloat(),
                    miniMapPoints = points
                )
                val gfxObj = obj.optJSONObject("gfx")
                val parsedGfx = if (gfxObj != null) parseGraphicsStats(gfxObj) else null

                val currentState = _uiState.value
                var nextMission = currentState.activeMission
                var shouldComplete = false
                var shouldFailFuel = false
                var tollToPayS = -1
                var shouldOpenRefuelModal = false

                if (currentState.screenMode == GameScreenMode.DRIVING) {
                    // Auto-pay toll when stopping at booth inside toll plaza zone
                    if (
                        telemetry.tollS > 0 &&
                        telemetry.inTollZone &&
                        !telemetry.tollPaid &&
                        telemetry.speedKmh <= 4 &&
                        telemetry.tollS != lastHandledTollS
                    ) {
                        tollToPayS = telemetry.tollS
                    }

                    // Auto-open refuel screen when stopping inside a petrol pump bay
                    if (
                        telemetry.pumpS > 0 &&
                        telemetry.inPumpZone &&
                        telemetry.speedKmh <= 4 &&
                        !currentState.refuelModalOpen &&
                        telemetry.pumpS != dismissedPumpS
                    ) {
                        shouldOpenRefuelModal = true
                    } else if (!telemetry.inPumpZone && dismissedPumpS != -1 && telemetry.pumpS != dismissedPumpS) {
                        dismissedPumpS = -1
                    }
                }

                if (currentState.screenMode == GameScreenMode.DRIVING && nextMission != null) {
                    val frag = nextMission.job.cargo.fragilityMultiplier
                    var cond = nextMission.cargoConditionPct
                    var hardBrakes = nextMission.hardBrakeCount
                    var bumpHits = nextMission.bumpSpeedCount
                    var alert = nextMission.statusAlert

                    // Detect hard braking (sudden speed drop while braking hard)
                    val speedDrop = lastSpeedKmh - telemetry.speedKmh
                    if (nowMs - lastDamageCooldownMs > 1200L && telemetry.brake > 0.5f && speedDrop >= 5) {
                        val dmg = 3.2f * frag
                        cond = (cond - dmg).coerceAtLeast(0f)
                        hardBrakes += 1
                        lastDamageCooldownMs = nowMs
                        alert = "Hard Braking! Cargo -${dmg.roundToInt()}%"
                    } else if (nowMs - lastDamageCooldownMs > 1500L && telemetry.speedKmh > 62 && abs(telemetry.slopeDeg) >= 5 && abs(telemetry.pitchDeg) >= 2) {
                        // Speeding over steep highway bumps/crests (reduced by Suspension upgrade!)
                        val suspMult = 1f - (currentState.upgrades.suspensionLevel - 1) * 0.16f
                        val dmg = 2.6f * frag * suspMult
                        cond = (cond - dmg).coerceAtLeast(0f)
                        bumpHits += 1
                        lastDamageCooldownMs = nowMs
                        alert = "Speeding on Bumps! Cargo -${dmg.roundToInt()}%"
                    }

                    val targetM = nextMission.job.route.gameDistanceMeters
                    val inZone = telemetry.distanceMeters >= (targetM - 28f) && telemetry.distanceMeters <= (targetM + 65f)
                    val fuelUsed = (missionStartFuelLiters - fuelLiters).coerceAtLeast(0f)

                    nextMission = nextMission.copy(
                        remainingTimeSec = nextMission.remainingTimeSec - dtSec,
                        cargoConditionPct = cond,
                        hardBrakeCount = hardBrakes,
                        bumpSpeedCount = bumpHits,
                        fuelUsedLiters = fuelUsed,
                        inDestinationZone = inZone,
                        statusAlert = alert
                    )

                    if (telemetry.isOutOfFuel && telemetry.speedKmh <= 2) {
                        shouldFailFuel = true
                    } else if (inZone && telemetry.speedKmh <= 2) {
                        shouldComplete = true
                    }
                }
                lastSpeedKmh = telemetry.speedKmh

                _uiState.update {
                    it.copy(
                        telemetry = telemetry,
                        bestDistanceKm = best,
                        stats = updatedStats,
                        activeMission = nextMission,
                        graphicsStats = parsedGfx ?: it.graphicsStats,
                        graphicsTier = if (parsedGfx != null && it.graphicsAutoMode) parsedGfx.tier else it.graphicsTier,
                        refuelModalOpen = it.refuelModalOpen || shouldOpenRefuelModal
                    )
                }

                if (tollToPayS > 0) {
                    payTollAtBooth(tollToPayS)
                }

                if (shouldFailFuel) {
                    completeActiveMission(outOfFuelFailed = true)
                } else if (shouldComplete) {
                    completeActiveMission(outOfFuelFailed = false)
                }
            }
        }
    }

    fun onCollisionBump() {
        val m = _uiState.value.activeMission ?: return
        if (_uiState.value.screenMode != GameScreenMode.DRIVING) return
        val dmg = (6.5f * m.job.cargo.fragilityMultiplier)
        val nextCond = (m.cargoConditionPct - dmg).coerceAtLeast(0f)
        _uiState.update {
            it.copy(
                activeMission = m.copy(
                    cargoConditionPct = nextCond,
                    collisionCount = m.collisionCount + 1
                )
            )
        }
        showBanner("Collision! Cargo damaged (-${dmg.roundToInt()}%)")
    }

    fun onRedLightViolation() {
        val m = _uiState.value.activeMission ?: return
        if (_uiState.value.screenMode != GameScreenMode.DRIVING) return
        _uiState.update {
            it.copy(
                activeMission = m.copy(
                    redLightViolations = m.redLightViolations + 1
                )
            )
        }
        showBanner("Red Signal Crossed! -Rs ${MissionCatalog.RED_LIGHT_FINE_RS}")
    }

    private fun payTollAtBooth(tollS: Int) {
        lastHandledTollS = tollS
        val state = _uiState.value
        val mission = state.activeMission
        val amount = if (mission != null) {
            MissionCatalog.calculateTollAmount(mission.job.weightTons, mission.job.route.realDistanceKm)
        } else {
            220
        }
        val newWallet = (state.moneyRs - amount).coerceAtLeast(0)
        prefs.moneyRs = newWallet
        val label = if (mission != null) {
            "${mission.job.route.pickupCity}–${mission.job.route.destinationCity} Plaza"
        } else {
            "NHAI Highway Plaza"
        }
        val popup = TollPopup(amountRs = amount, label = label, isViolation = false)
        _uiState.update {
            it.copy(
                moneyRs = newWallet,
                tollPopup = popup,
                activeMission = it.activeMission?.copy(
                    tollPaidCount = it.activeMission.tollPaidCount + 1,
                    tollCostRs = it.activeMission.tollCostRs + amount
                )
            )
        }
        evalJs("window.TruckGame && window.TruckGame.payToll($tollS);")
        mainHandler.postDelayed({
            if (_uiState.value.tollPopup == popup) {
                _uiState.update { it.copy(tollPopup = null) }
            }
        }, 3200L)
    }

    fun onTollViolation(tollS: Int) {
        val state = _uiState.value
        if (state.screenMode != GameScreenMode.DRIVING) return
        lastHandledTollS = tollS
        val fine = MissionCatalog.TOLL_VIOLATION_FINE_RS
        val popup = TollPopup(amountRs = fine, label = "Unpaid Toll Crossed!", isViolation = true)
        val m = state.activeMission
        if (m != null) {
            _uiState.update {
                it.copy(
                    tollPopup = popup,
                    activeMission = m.copy(tollViolations = m.tollViolations + 1)
                )
            }
        } else {
            val newWallet = (state.moneyRs - fine).coerceAtLeast(0)
            prefs.moneyRs = newWallet
            _uiState.update { it.copy(moneyRs = newWallet, tollPopup = popup) }
        }
        showBanner("Toll Skipped! Violation Fine -Rs $fine")
        mainHandler.postDelayed({
            if (_uiState.value.tollPopup == popup) {
                _uiState.update { it.copy(tollPopup = null) }
            }
        }, 3400L)
    }

    fun dismissTollPopup() {
        _uiState.update { it.copy(tollPopup = null) }
    }

    private fun completeActiveMission(outOfFuelFailed: Boolean = false) {
        val state = _uiState.value
        val mission = state.activeMission ?: return
        tiltController.stop()

        val job = mission.job
        val basePay = if (outOfFuelFailed) 0 else job.basePaymentRs
        val onTimeBonus = if (!outOfFuelFailed && !mission.isLate) job.onTimeBonusRs else 0
        val dailyBonus = if (!outOfFuelFailed && job.isDailyBonus) 800 else 0

        val lateSeconds = if (!outOfFuelFailed && mission.remainingTimeSec < 0f) abs(mission.remainingTimeSec).roundToInt() else 0
        val latePenalty = (lateSeconds * 18).coerceAtMost((job.basePaymentRs * 0.45f).roundToInt())

        val missingPct = (100f - mission.cargoConditionPct).coerceIn(0f, 100f)
        val damagePenalty = if (outOfFuelFailed) 0 else ((missingPct / 100f) * job.basePaymentRs * 0.55f).roundToInt()
        val violationPenalty =
            mission.redLightViolations * MissionCatalog.RED_LIGHT_FINE_RS +
            mission.tollViolations * MissionCatalog.TOLL_VIOLATION_FINE_RS
        val fuelCost = (mission.fuelUsedLiters * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt()
        val outOfFuelPenalty = if (outOfFuelFailed) MissionCatalog.OUT_OF_FUEL_PENALTY_RS else 0

        // Toll costs were already deducted live from wallet as paid; show them in cost breakdown
        val totalSettlement = basePay + onTimeBonus + dailyBonus - latePenalty - damagePenalty - violationPenalty - fuelCost - outOfFuelPenalty
        val netProfit = totalSettlement - mission.tollCostRs
        val newWallet = (state.moneyRs + totalSettlement).coerceAtLeast(0)

        // Star rating 1..5 based on completion, time, cargo condition, and violations
        var stars = if (outOfFuelFailed) 1 else 5
        if (!outOfFuelFailed) {
            if (mission.cargoConditionPct < 92f) stars--
            if (mission.cargoConditionPct < 75f) stars--
            if (mission.isLate) stars--
            if (mission.redLightViolations > 0 || mission.tollViolations > 0) stars--
            stars = stars.coerceIn(1, 5)
        }

        val xpEarned = if (outOfFuelFailed) 15 else (60 + job.route.realDistanceKm / 4 + stars * 22 + if (job.isDailyBonus) 75 else 0)
        val oldLevel = MissionCatalog.levelFromXp(state.xp)
        val newXp = state.xp + xpEarned
        val newLevel = MissionCatalog.levelFromXp(newXp)
        val newDeliveries = if (outOfFuelFailed) state.deliveriesCompleted else state.deliveriesCompleted + 1
        val newTotalEarnings = state.stats.totalEarningsRs + if (netProfit > 0) netProfit else 0
        val newBestStars = maxOf(state.stats.bestStarRating, stars)
        val updatedStats = state.stats.copy(
            deliveriesCompleted = newDeliveries,
            totalEarningsRs = newTotalEarnings,
            bestStarRating = newBestStars
        )

        prefs.moneyRs = newWallet
        prefs.xp = newXp
        prefs.deliveriesCompleted = newDeliveries
        prefs.totalEarningsRs = newTotalEarnings
        prefs.bestStarRating = newBestStars
        if (!outOfFuelFailed && job.isDailyBonus) {
            prefs.lastDailyBonusDate = MissionCatalog.todayKey()
        }

        val dailyClaimedNow = prefs.lastDailyBonusDate == MissionCatalog.todayKey()
        val result = DeliveryResult(
            job = job,
            stars = stars,
            basePaymentRs = basePay,
            onTimeBonusRs = onTimeBonus,
            dailyBonusRs = dailyBonus,
            latePenaltyRs = latePenalty,
            damagePenaltyRs = damagePenalty,
            violationPenaltyRs = violationPenalty,
            tollCostRs = mission.tollCostRs,
            tollPaidCount = mission.tollPaidCount,
            tollViolations = mission.tollViolations,
            outOfFuelPenaltyRs = outOfFuelPenalty,
            outOfFuelFailed = outOfFuelFailed,
            fuelCostRs = fuelCost,
            fuelUsedLiters = mission.fuelUsedLiters,
            finalCargoPct = mission.cargoConditionPct.roundToInt(),
            redLightViolations = mission.redLightViolations,
            netProfitRs = netProfit,
            xpGained = xpEarned,
            leveledUp = newLevel > oldLevel,
            newLevel = newLevel,
            newWalletRs = newWallet
        )

        evalJs("window.TruckGame && window.TruckGame.clearMission();")
        evalJs("window.TruckGame && window.TruckGame.setMode('garage');")
        wheelSteerOverride = 0f

        _uiState.update {
            it.copy(
                screenMode = GameScreenMode.RESULT,
                activeMission = null,
                deliveryResult = result,
                moneyRs = newWallet,
                xp = newXp,
                deliveriesCompleted = newDeliveries,
                stats = updatedStats,
                throttle = 0f,
                brake = 0f,
                steerInput = 0f,
                tollPopup = null,
                refuelModalOpen = false,
                availableJobs = MissionCatalog.generateAvailableJobs(newLevel, dailyClaimedNow)
            )
        }
    }

    private fun showBanner(message: String) {
        _uiState.update { it.copy(statusBanner = message) }
        mainHandler.postDelayed({
            if (_uiState.value.statusBanner == message) {
                _uiState.update { it.copy(statusBanner = null) }
            }
        }, 2600L)
    }

    fun selectTheme(theme: TruckThemeId) {
        val level = _uiState.value.playerLevel
        if (level < theme.minLevel) {
            // Live 3D preview still allowed momentarily, or inform user cleanly!
            showBanner("Reach Level ${theme.minLevel} to unlock ${theme.displayName}")
            return
        }
        prefs.selectedTheme = theme
        _uiState.update { it.copy(selectedTheme = theme) }
        evalJs("window.TruckGame && window.TruckGame.setTheme('${theme.jsId}');")
    }

    fun openShopScreen() {
        tiltController.stop()
        _uiState.update { it.copy(screenMode = GameScreenMode.SHOP, previewCosmetic = null) }
        evalJs("window.TruckGame && window.TruckGame.setMode('garage');")
    }

    fun openStatsScreen() {
        tiltController.stop()
        _uiState.update { it.copy(screenMode = GameScreenMode.STATS, previewCosmetic = null) }
        evalJs("window.TruckGame && window.TruckGame.setMode('garage');")
    }

    fun buyUpgrade(type: UpgradeType) {
        val state = _uiState.value
        val curLevel = state.upgrades.levelOf(type)
        val price = UpgradeType.priceForNextLevel(curLevel) ?: run {
            showBanner("${type.title} is already MAX level!")
            return
        }
        if (state.moneyRs < price) {
            showBanner("Need Rs $price to upgrade ${type.title}")
            return
        }
        val nextUpgrades = when (type) {
            UpgradeType.ENGINE -> state.upgrades.copy(engineLevel = curLevel + 1)
            UpgradeType.TYRES -> state.upgrades.copy(tyresLevel = curLevel + 1)
            UpgradeType.FUEL_TANK -> state.upgrades.copy(fuelTankLevel = curLevel + 1)
            UpgradeType.SUSPENSION -> state.upgrades.copy(suspensionLevel = curLevel + 1)
            UpgradeType.BRAKES -> state.upgrades.copy(brakesLevel = curLevel + 1)
        }
        val newWallet = state.moneyRs - price
        prefs.moneyRs = newWallet
        prefs.upgrades = nextUpgrades
        _uiState.update { it.copy(moneyRs = newWallet, upgrades = nextUpgrades) }
        pushUpgradesToJs(nextUpgrades)
        showBanner("${type.title} upgraded to Lv ${curLevel + 1}!")
    }

    fun previewCosmetic(type: CosmeticType) {
        val state = _uiState.value
        val nextPreview = if (state.previewCosmetic == type) null else type
        _uiState.update { it.copy(previewCosmetic = nextPreview) }
        val activeSet = state.cosmetics.equipped.toMutableSet()
        if (nextPreview != null) {
            activeSet.add(nextPreview)
        }
        pushCosmeticsToJs(activeSet)
        if (type == CosmeticType.HORN_PACK && nextPreview != null) {
            evalJs("window.TruckGame && window.TruckGame.triggerHorn();")
        }
    }

    fun buyOrToggleCosmetic(type: CosmeticType) {
        val state = _uiState.value
        if (state.cosmetics.owned.contains(type)) {
            val nextEquipped = state.cosmetics.equipped.toMutableSet()
            if (nextEquipped.contains(type)) nextEquipped.remove(type) else nextEquipped.add(type)
            val updated = state.cosmetics.copy(equipped = nextEquipped)
            prefs.equippedCosmetics = nextEquipped
            _uiState.update { it.copy(cosmetics = updated, previewCosmetic = null) }
            pushCosmeticsToJs(nextEquipped)
            if (type == CosmeticType.HORN_PACK && nextEquipped.contains(type)) {
                evalJs("window.TruckGame && window.TruckGame.triggerHorn();")
            }
            return
        }
        if (state.moneyRs < type.priceRs) {
            showBanner("Need Rs ${type.priceRs} for ${type.title}")
            return
        }
        val newWallet = state.moneyRs - type.priceRs
        val nextOwned = state.cosmetics.owned + type
        val nextEquipped = state.cosmetics.equipped + type
        val updated = TruckCosmetics(owned = nextOwned, equipped = nextEquipped)
        prefs.moneyRs = newWallet
        prefs.ownedCosmetics = nextOwned
        prefs.equippedCosmetics = nextEquipped
        _uiState.update { it.copy(moneyRs = newWallet, cosmetics = updated, previewCosmetic = null) }
        pushCosmeticsToJs(nextEquipped)
        if (type == CosmeticType.HORN_PACK) {
            evalJs("window.TruckGame && window.TruckGame.triggerHorn();")
        }
        showBanner("${type.title} unlocked & equipped!")
    }

    private fun pushUpgradesToJs(u: TruckUpgrades) {
        evalJs("window.TruckGame && window.TruckGame.setUpgrades(${u.engineLevel}, ${u.tyresLevel}, ${u.fuelTankLevel}, ${u.suspensionLevel}, ${u.brakesLevel});")
    }

    private fun pushCosmeticsToJs(equipped: Set<CosmeticType>) {
        val t = equipped.contains(CosmeticType.EXTRA_TASSELS)
        val c = equipped.contains(CosmeticType.BIG_CROWN)
        val f = equipped.contains(CosmeticType.MORE_FAIRY_LIGHTS)
        val h = equipped.contains(CosmeticType.HORN_PACK)
        evalJs("window.TruckGame && window.TruckGame.setCosmetics($t, $c, $f, $h);")
    }

    fun openJobsScreen() {
        tiltController.stop()
        // Restore equipped cosmetics in case player left shop mid-preview
        pushCosmeticsToJs(_uiState.value.cosmetics.equipped)
        val dailyClaimed = prefs.lastDailyBonusDate == MissionCatalog.todayKey()
        val level = _uiState.value.playerLevel
        _uiState.update {
            it.copy(
                screenMode = GameScreenMode.JOBS,
                previewCosmetic = null,
                availableJobs = MissionCatalog.generateAvailableJobs(level, dailyClaimed)
            )
        }
        evalJs("window.TruckGame && window.TruckGame.setMode('garage');")
    }

    fun refreshJobs() {
        val dailyClaimed = prefs.lastDailyBonusDate == MissionCatalog.todayKey()
        val level = _uiState.value.playerLevel
        _uiState.update {
            it.copy(availableJobs = MissionCatalog.generateAvailableJobs(level, dailyClaimed))
        }
    }

    fun acceptJob(job: DeliveryJob) {
        val upg = _uiState.value.upgrades
        if (job.isLocked) {
            showBanner("Reach Level ${job.route.minLevel} to unlock this route")
            return
        }
        if (upg.engineLevel < job.route.minEngineLevel || upg.suspensionLevel < job.route.minSuspensionLevel) {
            showBanner("Requires Engine Lv ${job.route.minEngineLevel} & Suspension Lv ${job.route.minSuspensionLevel}")
            return
        }
        // Keep player's real fuel level; warn softly if very low
        missionStartFuelLiters = _uiState.value.telemetry.fuelLiters
        lastSpeedKmh = 0
        lastDistanceKm = 0f
        lastTelemetryTimeMs = System.currentTimeMillis()
        lastDamageCooldownMs = 0L
        lastHandledTollS = -1
        dismissedPumpS = -1
        pushCosmeticsToJs(_uiState.value.cosmetics.equipped)

        val mission = ActiveMission(
            job = job,
            remainingTimeSec = job.timeLimitSec.toFloat(),
            cargoConditionPct = 100f
        )
        _uiState.update {
            it.copy(
                screenMode = GameScreenMode.DRIVING,
                activeMission = mission,
                deliveryResult = null,
                tollPopup = null,
                refuelModalOpen = false,
                throttle = 0f,
                brake = 0f
            )
        }
        evalJs("window.TruckGame && window.TruckGame.startMission(${job.route.gameDistanceMeters}, ${job.weightTons});")
        pushControlsToJs()
        if (_uiState.value.tiltEnabled) tiltController.start()
    }

    fun enterDriving() {
        // Free-drive highway mode (no mission timer/penalties)
        _uiState.update {
            it.copy(
                screenMode = GameScreenMode.DRIVING,
                activeMission = null,
                deliveryResult = null,
                throttle = 0f,
                brake = 0f
            )
        }
        evalJs("window.TruckGame && window.TruckGame.clearMission();")
        evalJs("window.TruckGame && window.TruckGame.setMode('driving');")
        pushControlsToJs()
        if (_uiState.value.tiltEnabled) tiltController.start()
    }

    fun enterGarage() {
        tiltController.stop()
        lastHandledTollS = -1
        dismissedPumpS = -1
        _uiState.update {
            it.copy(
                screenMode = GameScreenMode.GARAGE,
                activeMission = null,
                tollPopup = null,
                refuelModalOpen = false,
                throttle = 0f,
                brake = 0f,
                steerInput = 0f
            )
        }
        wheelSteerOverride = 0f
        pushCosmeticsToJs(_uiState.value.cosmetics.equipped)
        evalJs("window.TruckGame && window.TruckGame.clearMission();")
        evalJs("window.TruckGame && window.TruckGame.setMode('garage');")
    }

    fun refuelPaid(): Int {
        val state = _uiState.value
        val cap = state.upgrades.tankCapacityLiters
        val currentLiters = state.telemetry.fuelLiters
        val missing = (cap - currentLiters).coerceAtLeast(0f)
        if (missing < 1f) {
            showBanner("Tank is already full!")
            return 0
        }
        val fullCost = (missing * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt()
        val wallet = state.moneyRs
        val actualCost: Int
        val targetLiters: Float
        if (wallet >= fullCost) {
            actualCost = fullCost
            targetLiters = cap
        } else if (wallet >= MissionCatalog.FUEL_PRICE_PER_LITER) {
            val buyLiters = (wallet / MissionCatalog.FUEL_PRICE_PER_LITER).toFloat()
            actualCost = (buyLiters * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt()
            targetLiters = (currentLiters + buyLiters).coerceAtMost(cap)
        } else {
            // Emergency reserve diesel so player never gets permanently soft-locked
            actualCost = 0
            targetLiters = (currentLiters + 35f).coerceAtMost(cap)
            showBanner("Emergency 35L reserve added! Complete a delivery to earn cash.")
            prefs.savedFuelPct = ((targetLiters / cap) * 100f).roundToInt()
            evalJs("window.TruckGame && window.TruckGame.setFuelLiters($targetLiters);")
            return 0
        }

        val newWallet = (wallet - actualCost).coerceAtLeast(0)
        prefs.moneyRs = newWallet
        prefs.savedFuelPct = ((targetLiters / cap) * 100f).roundToInt()
        _uiState.update { it.copy(moneyRs = newWallet) }
        evalJs("window.TruckGame && window.TruckGame.setFuelLiters($targetLiters);")
        showBanner("Refueled! Paid Rs $actualCost")
        return actualCost
    }

    fun refuelLiters(requestedLiters: Float): Int {
        val state = _uiState.value
        val cap = state.upgrades.tankCapacityLiters
        val currentLiters = state.telemetry.fuelLiters
        val missing = (cap - currentLiters).coerceAtLeast(0f)
        if (missing < 1f) {
            showBanner("Tank is already full!")
            closeRefuelModal()
            return 0
        }
        val litersToBuy = requestedLiters.coerceIn(1f, missing)
        val wallet = state.moneyRs
        if (wallet < MissionCatalog.FUEL_PRICE_PER_LITER) {
            // Emergency reserve so player is never soft-locked at a pump with Rs 0
            val reserve = 35f.coerceAtMost(missing)
            val targetLiters = (currentLiters + reserve).coerceAtMost(cap)
            prefs.savedFuelPct = ((targetLiters / cap) * 100f).roundToInt()
            evalJs("window.TruckGame && window.TruckGame.setFuelLiters($targetLiters);")
            showBanner("Emergency 35L reserve added! Complete deliveries to earn cash.")
            closeRefuelModal()
            return 0
        }
        val affordableLiters = (wallet / MissionCatalog.FUEL_PRICE_PER_LITER).toFloat().coerceAtMost(litersToBuy)
        val actualCost = (affordableLiters * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt().coerceAtMost(wallet)
        val targetLiters = (currentLiters + affordableLiters).coerceAtMost(cap)
        val newWallet = (wallet - actualCost).coerceAtLeast(0)
        prefs.moneyRs = newWallet
        prefs.savedFuelPct = ((targetLiters / cap) * 100f).roundToInt()
        _uiState.update { it.copy(moneyRs = newWallet) }
        evalJs("window.TruckGame && window.TruckGame.setFuelLiters($targetLiters);")
        showBanner("Added %.0f L • Paid Rs %d".format(affordableLiters, actualCost))
        return actualCost
    }

    fun closeRefuelModal() {
        dismissedPumpS = _uiState.value.telemetry.pumpS
        _uiState.update { it.copy(refuelModalOpen = false) }
    }

    fun cycleWeather() {
        evalJs("window.TruckGame && window.TruckGame.cycleWeather();")
    }

    fun openGraphicsSettings() {
        _uiState.update { it.copy(graphicsSettingsOpen = true) }
    }

    fun closeGraphicsSettings() {
        _uiState.update { it.copy(graphicsSettingsOpen = false) }
    }

    fun setGraphicsAutoMode(auto: Boolean) {
        prefs.graphicsAutoMode = auto
        val tier = if (auto) _uiState.value.graphicsStats.recommendedTier else _uiState.value.graphicsTier
        prefs.graphicsTier = tier
        _uiState.update { it.copy(graphicsAutoMode = auto, graphicsTier = tier) }
        evalJs("window.TruckGame && window.TruckGame.setQualityTier('${tier.jsId}', $auto);")
    }

    fun selectGraphicsTier(tier: GraphicsTier) {
        // Selecting a tier explicitly applies a manual override (disables Auto mode)
        prefs.graphicsAutoMode = false
        prefs.graphicsTier = tier
        _uiState.update { it.copy(graphicsAutoMode = false, graphicsTier = tier) }
        evalJs("window.TruckGame && window.TruckGame.setQualityTier('${tier.jsId}', false);")
    }

    fun setDynamicResEnabled(enabled: Boolean) {
        prefs.dynamicResEnabled = enabled
        _uiState.update { it.copy(dynamicResEnabled = enabled) }
        evalJs("window.TruckGame && window.TruckGame.setDynamicResolution($enabled);")
    }

    fun setSsaoEnabled(enabled: Boolean) {
        prefs.ssaoEnabled = enabled
        _uiState.update { it.copy(ssaoEnabled = enabled) }
        evalJs("window.TruckGame && window.TruckGame.setSsaoEnabled($enabled);")
    }

    fun setMotionBlurEnabled(enabled: Boolean) {
        prefs.motionBlurEnabled = enabled
        _uiState.update { it.copy(motionBlurEnabled = enabled) }
        evalJs("window.TruckGame && window.TruckGame.setMotionBlurEnabled($enabled);")
    }

    fun setDebugOverlayEnabled(enabled: Boolean) {
        prefs.debugOverlayEnabled = enabled
        _uiState.update { it.copy(debugOverlayEnabled = enabled) }
    }

    fun toggleCameraMode() {
        val next = if (_uiState.value.cameraMode == CameraMode.THIRD_PERSON) {
            CameraMode.CABIN
        } else {
            CameraMode.THIRD_PERSON
        }
        prefs.cameraMode = next
        _uiState.update { it.copy(cameraMode = next) }
        evalJs("window.TruckGame && window.TruckGame.setCameraMode('${next.jsId}');")
    }

    fun toggleTiltSteering() {
        val next = !_uiState.value.tiltEnabled
        prefs.tiltEnabled = next
        _uiState.update { it.copy(tiltEnabled = next, steerInput = 0f) }
        if (next && _uiState.value.screenMode == GameScreenMode.DRIVING) {
            tiltController.start()
        } else {
            tiltController.stop()
        }
        pushControlsToJs()
    }

    fun setThrottle(value: Float) {
        val v = value.coerceIn(0f, 1f)
        if (v == _uiState.value.throttle) return
        _uiState.update { it.copy(throttle = v) }
        pushControlsToJs()
    }

    fun setBrake(value: Float) {
        val v = value.coerceIn(0f, 1f)
        if (v == _uiState.value.brake) return
        _uiState.update { it.copy(brake = v) }
        pushControlsToJs()
    }

    fun setWheelSteer(value: Float) {
        val v = value.coerceIn(-1f, 1f)
        wheelSteerOverride = v
        _uiState.update { it.copy(steerInput = v) }
        pushControlsToJs()
    }

    fun shiftGear(delta: Int) {
        evalJs("window.TruckGame && window.TruckGame.shiftGear($delta);")
    }

    fun setGear(gear: Int) {
        evalJs("window.TruckGame && window.TruckGame.setGear($gear);")
    }

    fun cycleHeadlights() {
        evalJs("window.TruckGame && window.TruckGame.cycleHeadlights();")
    }

    fun triggerHorn() {
        _uiState.update { it.copy(hornActive = true) }
        evalJs("window.TruckGame && window.TruckGame.triggerHorn();")
        mainHandler.postDelayed({
            _uiState.update { it.copy(hornActive = false) }
        }, 700L)
    }

    fun cycleTimeOfDay() {
        val current = _uiState.value.telemetry.timeOfDay
        val next = when {
            current < 9f -> 13f
            current < 16f -> 17.8f
            current < 20f -> 22.5f
            else -> 6.8f
        }
        evalJs("window.TruckGame && window.TruckGame.setTimeOfDay($next);")
    }

    fun refuel() {
        refuelPaid()
    }

    fun restartRun() {
        val active = _uiState.value.activeMission
        if (active != null) {
            acceptJob(active.job)
        } else {
            evalJs("window.TruckGame && window.TruckGame.restart();")
        }
    }

    private fun pushControlsToJs() {
        val s = _uiState.value
        evalJs("window.TruckGame && window.TruckGame.setControls(${s.throttle}, ${s.brake}, ${s.steerInput});")
    }

    private fun evalJs(script: String) {
        jsExecutor?.invoke(script)
    }

    override fun onCleared() {
        super.onCleared()
        tiltController.stop()
        mainHandler.removeCallbacksAndMessages(null)
    }
}
