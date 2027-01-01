package com.example.game

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt
import kotlin.random.Random

enum class CargoType(
    val displayName: String,
    val minTons: Int,
    val maxTons: Int,
    val fragilityLabel: String,
    val fragilityMultiplier: Float, // Damage multiplier
    val rateBonusPerKm: Int
) {
    CEMENT("Cement Bags", 10, 15, "Low", 0.55f, 3),
    STEEL("Steel Rods", 12, 15, "Low", 0.45f, 5),
    COTTON("Cotton Bales", 6, 9, "Medium", 1.0f, 4),
    FMCG("FMCG Boxes", 5, 10, "Medium", 1.25f, 6),
    MACHINERY("Machinery", 11, 15, "Medium", 1.15f, 8),
    VEGETABLES("Vegetables", 5, 8, "High", 2.15f, 7),
    FRUITS("Fruits", 5, 8, "High", 2.5f, 9)
}

data class IndianRoute(
    val id: String,
    val pickupCity: String,
    val destinationCity: String,
    val realDistanceKm: Int,
    val gameDistanceMeters: Float, // Generated highway run length (fun mobile duration)
    val baseTimeSec: Int,
    val baseRatePerKm: Int,
    val minLevel: Int,
    val minEngineLevel: Int = 1,
    val minSuspensionLevel: Int = 1
)

data class DeliveryJob(
    val id: String,
    val route: IndianRoute,
    val cargo: CargoType,
    val weightTons: Int,
    val timeLimitSec: Int,
    val basePaymentRs: Int,
    val onTimeBonusRs: Int,
    val isDailyBonus: Boolean = false,
    val isLocked: Boolean = false
) {
    val totalPotentialRs: Int
        get() = basePaymentRs + onTimeBonusRs
}

data class ActiveMission(
    val job: DeliveryJob,
    val startDistanceMeters: Float = 0f,
    val remainingTimeSec: Float,
    val cargoConditionPct: Float = 100f,
    val collisionCount: Int = 0,
    val hardBrakeCount: Int = 0,
    val bumpSpeedCount: Int = 0,
    val redLightViolations: Int = 0,
    val tollPaidCount: Int = 0,
    val tollCostRs: Int = 0,
    val tollViolations: Int = 0,
    val fuelUsedLiters: Float = 0f,
    val inDestinationZone: Boolean = false,
    val statusAlert: String? = null
) {
    val remainingRouteKm: Float
        get() = job.route.realDistanceKm.toFloat()

    val isLate: Boolean
        get() = remainingTimeSec <= 0f
}

data class DeliveryResult(
    val job: DeliveryJob,
    val stars: Int,
    val basePaymentRs: Int,
    val onTimeBonusRs: Int,
    val dailyBonusRs: Int,
    val latePenaltyRs: Int,
    val damagePenaltyRs: Int,
    val violationPenaltyRs: Int,
    val tollCostRs: Int = 0,
    val tollPaidCount: Int = 0,
    val tollViolations: Int = 0,
    val outOfFuelPenaltyRs: Int = 0,
    val outOfFuelFailed: Boolean = false,
    val fuelCostRs: Int,
    val fuelUsedLiters: Float,
    val finalCargoPct: Int,
    val redLightViolations: Int,
    val netProfitRs: Int,
    val xpGained: Int,
    val leveledUp: Boolean,
    val newLevel: Int,
    val newWalletRs: Int
)

object MissionCatalog {
    const val STARTING_MONEY_RS = 5000
    const val FUEL_PRICE_PER_LITER = 96
    const val TANK_CAPACITY_LITERS = 220f
    const val RED_LIGHT_FINE_RS = 500
    const val TOLL_VIOLATION_FINE_RS = 750
    const val OUT_OF_FUEL_PENALTY_RS = 1200

    fun calculateTollAmount(weightTons: Int, realDistanceKm: Int): Int {
        // Rs 150 to Rs 600 depending on truck load weight and route length
        val raw = 130f + (weightTons * 18f) + (realDistanceKm * 0.34f)
        val rounded = ((raw / 10f).roundToInt() * 10)
        return rounded.coerceIn(150, 600)
    }

    val routes = listOf(
        IndianRoute("mum_pun", "Mumbai", "Pune", 148, 520f, 95, 18, minLevel = 1),
        IndianRoute("mum_nas", "Mumbai", "Nashik", 166, 580f, 105, 19, minLevel = 1),
        IndianRoute("blr_mys", "Bengaluru", "Mysuru", 145, 500f, 92, 18, minLevel = 1),
        IndianRoute("ind_bho", "Indore", "Bhopal", 194, 660f, 115, 20, minLevel = 1),
        IndianRoute("del_jpr", "Delhi", "Jaipur", 278, 860f, 140, 22, minLevel = 2, minEngineLevel = 2, minSuspensionLevel = 1),
        IndianRoute("ahd_srt", "Ahmedabad", "Surat", 265, 820f, 135, 21, minLevel = 2, minEngineLevel = 2, minSuspensionLevel = 1),
        IndianRoute("jpr_agr", "Jaipur", "Agra", 240, 760f, 128, 21, minLevel = 2),
        IndianRoute("chn_hyd", "Chennai", "Hyderabad", 626, 1280f, 210, 24, minLevel = 3, minEngineLevel = 2, minSuspensionLevel = 2),
        IndianRoute("pun_blr", "Pune", "Bengaluru", 840, 1480f, 245, 25, minLevel = 3, minEngineLevel = 3, minSuspensionLevel = 2)
    )

    fun levelFromXp(xp: Int): Int {
        return when {
            xp >= 1400 -> 4
            xp >= 750 -> 3
            xp >= 300 -> 2
            else -> 1
        }
    }

    fun xpForNextLevel(level: Int): Int {
        return when (level) {
            1 -> 300
            2 -> 750
            3 -> 1400
            else -> 2400
        }
    }

    fun todayKey(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    fun generateAvailableJobs(playerLevel: Int, dailyClaimed: Boolean): List<DeliveryJob> {
        val rng = Random(System.currentTimeMillis() / 60000L)
        val jobs = mutableListOf<DeliveryJob>()

        // Slot 1: Short Daily Bonus Job (always unlocked for Level 1!)
        val bonusRoute = routes.first() // Mumbai -> Pune
        val bonusCargo = CargoType.FRUITS
        val bonusWeight = 6
        val bonusBase = ((bonusRoute.baseRatePerKm + bonusCargo.rateBonusPerKm + 14) * bonusRoute.realDistanceKm * 0.45f).roundToInt()
        jobs.add(
            DeliveryJob(
                id = "daily_${todayKey()}",
                route = bonusRoute,
                cargo = bonusCargo,
                weightTons = bonusWeight,
                timeLimitSec = bonusRoute.baseTimeSec + 10,
                basePaymentRs = if (dailyClaimed) (bonusBase * 0.65f).roundToInt() else bonusBase,
                onTimeBonusRs = if (dailyClaimed) 600 else 1600,
                isDailyBonus = !dailyClaimed,
                isLocked = false
            )
        )

        // Slots 2..5: Diverse mix of routes & cargo types including higher-level unlocks
        val remainingRoutes = routes.drop(1).shuffled(rng)
        val cargos = CargoType.entries.toList().shuffled(rng)
        for (i in 0 until 4) {
            val route = remainingRoutes[i % remainingRoutes.size]
            val cargo = cargos[i % cargos.size]
            val weight = rng.nextInt(cargo.minTons, cargo.maxTons + 1)
            val weightMultiplier = 1f + (weight - 5) * 0.045f
            val basePay = ((route.baseRatePerKm + cargo.rateBonusPerKm) * route.realDistanceKm * 0.42f * weightMultiplier).roundToInt()
            val onTime = (basePay * 0.22f).roundToInt()
            val timeLimit = (route.baseTimeSec + (weight - 5) * 3)
            jobs.add(
                DeliveryJob(
                    id = "job_${i}_${route.id}_${cargo.name}",
                    route = route,
                    cargo = cargo,
                    weightTons = weight,
                    timeLimitSec = timeLimit,
                    basePaymentRs = basePay,
                    onTimeBonusRs = onTime,
                    isDailyBonus = false,
                    isLocked = route.minLevel > playerLevel
                )
            )
        }
        return jobs
    }
}
