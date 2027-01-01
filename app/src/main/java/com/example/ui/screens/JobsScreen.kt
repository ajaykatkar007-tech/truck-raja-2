package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.LocalGasStation
import androidx.compose.material.icons.rounded.LocalShipping
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.game.DeliveryJob
import com.example.game.GameUiState
import com.example.game.MissionCatalog
import com.example.game.TruckUpgrades
import com.example.ui.theme.AsphaltBg
import com.example.ui.theme.CockpitSurface
import com.example.ui.theme.CreamText
import com.example.ui.theme.GaugeGreen
import com.example.ui.theme.GlassScrim
import com.example.ui.theme.GlassStroke
import com.example.ui.theme.MarigoldBright
import com.example.ui.theme.MarigoldGold
import com.example.ui.theme.MutedText
import com.example.ui.theme.PeacockEmerald
import com.example.ui.theme.RedlineAlert
import com.example.ui.theme.VermilionPrimary
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.roundToInt

@Composable
fun JobsScreen(
    uiState: GameUiState,
    onBack: () -> Unit,
    onRefreshJobs: () -> Unit,
    onRefuel: () -> Unit,
    onAcceptJob: (DeliveryJob) -> Unit,
    modifier: Modifier = Modifier
) {
    BackHandler { onBack() }

    val nextXp = MissionCatalog.xpForNextLevel(uiState.playerLevel)
    val xpProgress = (uiState.xp.toFloat() / nextXp.coerceAtLeast(1)).coerceIn(0f, 1f)
    val missingLiters = (uiState.upgrades.tankCapacityLiters - uiState.telemetry.fuelLiters).coerceAtLeast(0f)
    val refuelCost = (missingLiters * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt()

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(Color(0xEB0E1218), Color(0xF511151D))
                )
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 640.dp)
                .align(Alignment.TopCenter)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .navigationBarsPadding()
        ) {
            // Header bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("jobs_back_button")) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = "Back to garage",
                        tint = CreamText
                    )
                }
                Text(
                    text = "DELIVERY JOBS",
                    style = MaterialTheme.typography.headlineSmall.copy(fontSize = 22.sp),
                    color = MarigoldBright
                )
                IconButton(onClick = onRefreshJobs, modifier = Modifier.testTag("jobs_refresh_button")) {
                    Icon(
                        imageVector = Icons.Rounded.Refresh,
                        contentDescription = "Refresh jobs",
                        tint = MarigoldGold
                    )
                }
            }

            // Wallet + XP Level + Paid Refuel Summary Card
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp)
                    .border(1.dp, GlassStroke, RoundedCornerShape(16.dp)),
                shape = RoundedCornerShape(16.dp),
                color = CockpitSurface
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.AccountBalanceWallet,
                                contentDescription = "Wallet",
                                tint = MarigoldBright,
                                modifier = Modifier.size(20.dp)
                            )
                            Text(
                                text = formatRs(uiState.moneyRs),
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontSize = 20.sp,
                                    fontWeight = FontWeight.ExtraBold
                                ),
                                color = CreamText
                            )
                        }

                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = Color(0xFF23302B),
                            modifier = Modifier.border(1.dp, PeacockEmerald, RoundedCornerShape(12.dp))
                        ) {
                            Text(
                                text = "LV ${uiState.playerLevel}  •  ${uiState.xp} XP",
                                style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                                color = GaugeGreen,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                    }

                    LinearProgressIndicator(
                        progress = { xpProgress },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(3.dp)),
                        color = MarigoldGold,
                        trackColor = Color(0xFF2B313E)
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.LocalGasStation,
                                contentDescription = "Fuel",
                                tint = if (uiState.telemetry.fuelPct < 25) RedlineAlert else MarigoldGold,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = "Fuel: ${uiState.telemetry.fuelPct}% (Rs ${MissionCatalog.FUEL_PRICE_PER_LITER}/L)",
                                style = MaterialTheme.typography.labelSmall,
                                color = CreamText
                            )
                        }
                        Surface(
                            modifier = Modifier
                                .height(48.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(
                                    1.dp,
                                    if (missingLiters >= 2f) MarigoldGold else Color(0x33FFFFFF),
                                    RoundedCornerShape(12.dp)
                                )
                                .clickable(enabled = missingLiters >= 1f, onClick = onRefuel)
                                .testTag("jobs_refuel_button"),
                            shape = RoundedCornerShape(12.dp),
                            color = if (missingLiters >= 2f) Color(0xFF2D250D) else GlassScrim
                        ) {
                            Box(
                                modifier = Modifier.padding(horizontal = 12.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = if (missingLiters < 1f) "FULL" else "REFUEL • ${formatRs(refuelCost)}",
                                    style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                                    color = if (missingLiters < 1f) GaugeGreen else MarigoldBright
                                )
                            }
                        }
                    }
                }
            }

            if (uiState.statusBanner != null) {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 6.dp)
                        .border(1.dp, MarigoldGold, RoundedCornerShape(10.dp)),
                    shape = RoundedCornerShape(10.dp),
                    color = Color(0xCC2C2109)
                ) {
                    Text(
                        text = uiState.statusBanner,
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                        color = MarigoldBright,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))

            // 5 Available Delivery Jobs
            LazyColumn(
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f)
            ) {
                items(uiState.availableJobs, key = { it.id }) { job ->
                    JobCard(
                        job = job,
                        upgrades = uiState.upgrades,
                        onAccept = { onAcceptJob(job) }
                    )
                }
            }
        }
    }
}

@Composable
private fun JobCard(
    job: DeliveryJob,
    upgrades: TruckUpgrades,
    onAccept: () -> Unit
) {
    val meetsEngine = upgrades.engineLevel >= job.route.minEngineLevel
    val meetsSusp = upgrades.suspensionLevel >= job.route.minSuspensionLevel
    val meetsUpgrades = meetsEngine && meetsSusp
    val isDisabled = job.isLocked || !meetsUpgrades
    val fragColor = when (job.cargo.fragilityLabel) {
        "High" -> RedlineAlert
        "Medium" -> MarigoldBright
        else -> GaugeGreen
    }
    val borderColor = when {
        isDisabled -> Color(0x33FFFFFF)
        job.isDailyBonus -> MarigoldBright
        else -> GlassStroke
    }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .border(if (job.isDailyBonus) 2.dp else 1.dp, borderColor, RoundedCornerShape(16.dp))
            .testTag("job_card_${job.id}"),
        shape = RoundedCornerShape(16.dp),
        color = if (isDisabled) Color(0xCC161920) else CockpitSurface
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    if (job.isDailyBonus) {
                        Icon(
                            imageVector = Icons.Rounded.Star,
                            contentDescription = "Daily Bonus",
                            tint = MarigoldBright,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = "DAILY BONUS",
                            style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                            color = MarigoldBright
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Rounded.LocalShipping,
                            contentDescription = null,
                            tint = PeacockEmerald,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = job.cargo.displayName,
                            style = MaterialTheme.typography.titleMedium.copy(fontSize = 16.sp),
                            color = CreamText
                        )
                    }
                }

                // Payment badge
                Text(
                    text = formatRs(job.basePaymentRs),
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontSize = 18.sp,
                        fontWeight = FontWeight.ExtraBold
                    ),
                    color = if (job.isLocked) MutedText else GaugeGreen
                )
            }

            if (job.isDailyBonus) {
                Text(
                    text = "${job.cargo.displayName} • Bonus +${formatRs(job.onTimeBonusRs)} on time",
                    style = MaterialTheme.typography.labelSmall,
                    color = MarigoldBright
                )
            }

            // Route line: Pickup -> Destination
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = job.route.pickupCity,
                    style = MaterialTheme.typography.titleMedium.copy(fontSize = 15.sp),
                    color = CreamText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                    contentDescription = "to",
                    tint = MarigoldGold,
                    modifier = Modifier.size(15.dp)
                )
                Text(
                    text = job.route.destinationCity,
                    style = MaterialTheme.typography.titleMedium.copy(fontSize = 15.sp),
                    color = MarigoldBright,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.weight(1f))
                Text(
                    text = "${job.route.realDistanceKm} km",
                    style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                    color = MutedText
                )
            }

            // Upgrade requirement badge when route needs higher Engine or Suspension
            if (job.route.minEngineLevel > 1 || job.route.minSuspensionLevel > 1) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (job.route.minEngineLevel > 1) {
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = if (meetsEngine) Color(0xFF173026) else Color(0xFF341818),
                            modifier = Modifier.border(
                                1.dp,
                                if (meetsEngine) PeacockEmerald else RedlineAlert,
                                RoundedCornerShape(8.dp)
                            )
                        ) {
                            Text(
                                text = "ENG Lv ${job.route.minEngineLevel}",
                                style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold),
                                color = if (meetsEngine) GaugeGreen else RedlineAlert,
                                modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                            )
                        }
                    }
                    if (job.route.minSuspensionLevel > 1) {
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = if (meetsSusp) Color(0xFF173026) else Color(0xFF341818),
                            modifier = Modifier.border(
                                1.dp,
                                if (meetsSusp) PeacockEmerald else RedlineAlert,
                                RoundedCornerShape(8.dp)
                            )
                        ) {
                            Text(
                                text = "SUSP Lv ${job.route.minSuspensionLevel}",
                                style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold),
                                color = if (meetsSusp) GaugeGreen else RedlineAlert,
                                modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                            )
                        }
                    }
                }
            }

            // Stats row + Accept button
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${job.weightTons}T",
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                        color = CreamText
                    )
                    Text(
                        text = "Fragility: ${job.cargo.fragilityLabel}",
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                        color = fragColor
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(3.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Schedule,
                            contentDescription = "Time limit",
                            tint = MutedText,
                            modifier = Modifier.size(13.dp)
                        )
                        Text(
                            text = formatTimer(job.timeLimitSec),
                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                            color = MutedText
                        )
                    }
                }

                Button(
                    onClick = onAccept,
                    enabled = !isDisabled,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (job.isDailyBonus) MarigoldGold else PeacockEmerald,
                        contentColor = if (job.isDailyBonus) AsphaltBg else CreamText,
                        disabledContainerColor = Color(0xFF282D38),
                        disabledContentColor = MutedText
                    ),
                    modifier = Modifier.height(48.dp)
                ) {
                    if (job.isLocked) {
                        Icon(
                            imageVector = Icons.Rounded.Lock,
                            contentDescription = null,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(text = "Lv ${job.route.minLevel}", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp))
                    } else if (!meetsUpgrades) {
                        Icon(
                            imageVector = Icons.Rounded.Lock,
                            contentDescription = null,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(text = "UPGRADE", style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp))
                    } else {
                        Text(text = "ACCEPT", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp))
                    }
                }
            }
        }
    }
}

fun formatRs(amount: Int): String {
    val nf = NumberFormat.getIntegerInstance(Locale("en", "IN"))
    val sign = if (amount < 0) "-" else ""
    return "${sign}Rs ${nf.format(kotlin.math.abs(amount))}"
}

fun formatTimer(totalSec: Int): String {
    val s = totalSec.coerceAtLeast(0)
    return "%d:%02d".format(s / 60, s % 60)
}
