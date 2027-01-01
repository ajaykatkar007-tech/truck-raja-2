package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.StarBorder
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.game.DeliveryResult
import com.example.ui.theme.AsphaltBg
import com.example.ui.theme.CockpitSurface
import com.example.ui.theme.CreamText
import com.example.ui.theme.GaugeGreen
import com.example.ui.theme.GlassStroke
import com.example.ui.theme.MarigoldBright
import com.example.ui.theme.MarigoldGold
import com.example.ui.theme.MutedText
import com.example.ui.theme.PeacockEmerald
import com.example.ui.theme.RedlineAlert

@Composable
fun ResultScreen(
    result: DeliveryResult,
    onMoreJobs: () -> Unit,
    onGarage: () -> Unit,
    modifier: Modifier = Modifier
) {
    BackHandler { onMoreJobs() }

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
                .widthIn(max = 520.dp)
                .fillMaxSize()
                .align(Alignment.Center)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .navigationBarsPadding()
                .padding(horizontal = 18.dp, vertical = 14.dp)
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = if (result.outOfFuelFailed) "OUT OF FUEL — FAILED" else "DELIVERY COMPLETE",
                style = MaterialTheme.typography.headlineSmall.copy(fontSize = if (result.outOfFuelFailed) 22.sp else 26.sp),
                color = if (result.outOfFuelFailed) RedlineAlert else MarigoldBright
            )
            Text(
                text = "${result.job.route.pickupCity} → ${result.job.route.destinationCity} • ${result.job.cargo.displayName}",
                style = MaterialTheme.typography.labelSmall,
                color = MutedText
            )

            Spacer(modifier = Modifier.height(10.dp))

            // 1 to 5 Star Rating
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                for (i in 1..5) {
                    Icon(
                        imageVector = if (i <= result.stars) Icons.Rounded.Star else Icons.Rounded.StarBorder,
                        contentDescription = null,
                        tint = if (i <= result.stars) MarigoldBright else Color(0xFF454C5C),
                        modifier = Modifier.size(34.dp)
                    )
                }
            }

            if (result.leveledUp) {
                Spacer(modifier = Modifier.height(8.dp))
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xFF20332C),
                    modifier = Modifier.border(1.5.dp, GaugeGreen, RoundedCornerShape(16.dp))
                ) {
                    Text(
                        text = "LEVEL UP! NOW LV ${result.newLevel} • NEW ROUTES UNLOCKED",
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                        color = GaugeGreen,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Payment Breakdown Card
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, GlassStroke, RoundedCornerShape(18.dp)),
                shape = RoundedCornerShape(18.dp),
                color = CockpitSurface
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    BreakdownRow("Base Payment", formatRs(result.basePaymentRs), CreamText)
                    if (result.onTimeBonusRs > 0) {
                        BreakdownRow("On-Time Bonus", "+${formatRs(result.onTimeBonusRs)}", GaugeGreen)
                    }
                    if (result.dailyBonusRs > 0) {
                        BreakdownRow("Daily Bonus", "+${formatRs(result.dailyBonusRs)}", MarigoldBright)
                    }
                    if (result.latePenaltyRs > 0) {
                        BreakdownRow("Late Arrival Penalty", "-${formatRs(result.latePenaltyRs)}", RedlineAlert)
                    }
                    if (result.damagePenaltyRs > 0) {
                        BreakdownRow(
                            "Cargo Damage (${result.finalCargoPct}% intact)",
                            "-${formatRs(result.damagePenaltyRs)}",
                            RedlineAlert
                        )
                    }
                    if (result.violationPenaltyRs > 0) {
                        val violationParts = buildList {
                            if (result.redLightViolations > 0) add("${result.redLightViolations} signal")
                            if (result.tollViolations > 0) add("${result.tollViolations} toll")
                        }.joinToString(", ")
                        BreakdownRow(
                            "Traffic Violations ($violationParts)",
                            "-${formatRs(result.violationPenaltyRs)}",
                            RedlineAlert
                        )
                    }
                    if (result.tollCostRs > 0) {
                        BreakdownRow(
                            "Toll Plazas Paid (${result.tollPaidCount})",
                            "-${formatRs(result.tollCostRs)}",
                            MarigoldGold
                        )
                    }
                    if (result.outOfFuelPenaltyRs > 0) {
                        BreakdownRow(
                            "Out-of-Fuel Recovery Penalty",
                            "-${formatRs(result.outOfFuelPenaltyRs)}",
                            RedlineAlert
                        )
                    }
                    BreakdownRow(
                        "Fuel Cost (%.1f L)".format(result.fuelUsedLiters),
                        "-${formatRs(result.fuelCostRs)}",
                        MarigoldGold
                    )

                    HorizontalDivider(color = Color(0x33FFFFFF), modifier = Modifier.padding(vertical = 4.dp))

                    BreakdownRow(
                        "Net Profit",
                        formatRs(result.netProfitRs),
                        if (result.netProfitRs >= 0) GaugeGreen else RedlineAlert,
                        isBold = true
                    )
                    BreakdownRow("XP Earned", "+${result.xpGained} XP", MarigoldBright)
                    BreakdownRow("Total Wallet", formatRs(result.newWalletRs), CreamText, isBold = true)
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedButton(
                    onClick = onGarage,
                    modifier = Modifier
                        .weight(1f)
                        .height(52.dp)
                        .testTag("result_garage_button"),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text("GARAGE", color = CreamText, style = MaterialTheme.typography.labelLarge)
                }
                Button(
                    onClick = onMoreJobs,
                    modifier = Modifier
                        .weight(1f)
                        .height(52.dp)
                        .testTag("result_jobs_button"),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MarigoldGold,
                        contentColor = AsphaltBg
                    )
                ) {
                    Text("MORE JOBS", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.ExtraBold))
                }
            }
        }
    }
}

@Composable
private fun BreakdownRow(
    label: String,
    value: String,
    valueColor: Color,
    isBold: Boolean = false
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = if (isBold) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyMedium,
            color = if (isBold) CreamText else MutedText
        )
        Text(
            text = value,
            style = if (isBold) {
                MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
            } else {
                MaterialTheme.typography.labelLarge
            },
            color = valueColor
        )
    }
}
