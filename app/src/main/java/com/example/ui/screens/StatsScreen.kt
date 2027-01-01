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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.LocalShipping
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Route
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.StarOutline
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.game.GameUiState
import com.example.game.MissionCatalog
import com.example.game.TruckThemeId
import com.example.game.UpgradeType
import com.example.ui.theme.CockpitSurface
import com.example.ui.theme.CreamText
import com.example.ui.theme.GaugeGreen
import com.example.ui.theme.GlassStroke
import com.example.ui.theme.MarigoldBright
import com.example.ui.theme.MarigoldGold
import com.example.ui.theme.MutedText
import com.example.ui.theme.PeacockEmerald

@Composable
fun StatsScreen(
    uiState: GameUiState,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    BackHandler { onBack() }

    val stats = uiState.stats
    val nextXp = MissionCatalog.xpForNextLevel(uiState.playerLevel)
    val xpProgress = (uiState.xp.toFloat() / nextXp.coerceAtLeast(1)).coerceIn(0f, 1f)
    val unlockedThemesCount = TruckThemeId.entries.count { uiState.playerLevel >= it.minLevel }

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
            // Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("stats_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = "Back to garage",
                        tint = CreamText
                    )
                }
                Text(
                    text = "DRIVER STATS",
                    style = MaterialTheme.typography.headlineSmall.copy(fontSize = 22.sp),
                    color = MarigoldBright
                )
                Spacer(modifier = Modifier.size(48.dp))
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 14.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // XP Level Progress Card
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, GlassStroke, RoundedCornerShape(16.dp)),
                    shape = RoundedCornerShape(16.dp),
                    color = CockpitSurface
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "DRIVER LEVEL ${uiState.playerLevel}",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontSize = 18.sp,
                                    fontWeight = FontWeight.ExtraBold
                                ),
                                color = MarigoldBright
                            )
                            Text(
                                text = "${uiState.xp} / $nextXp XP",
                                style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                                color = GaugeGreen
                            )
                        }
                        LinearProgressIndicator(
                            progress = { xpProgress },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(8.dp)
                                .clip(RoundedCornerShape(4.dp)),
                            color = MarigoldGold,
                            trackColor = Color(0xFF2B313E)
                        )
                        Text(
                            text = "Wallet: ${formatRs(uiState.moneyRs)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MutedText
                        )
                    }
                }

                // 2x2 Career Metrics Grid
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    StatMetricCard(
                        icon = Icons.Rounded.Route,
                        label = "Total Distance",
                        value = "%.1f KM".format(stats.totalKmDriven),
                        accentColor = MarigoldBright,
                        modifier = Modifier.weight(1f)
                    )
                    StatMetricCard(
                        icon = Icons.Rounded.LocalShipping,
                        label = "Deliveries",
                        value = "${stats.deliveriesCompleted}",
                        accentColor = GaugeGreen,
                        modifier = Modifier.weight(1f)
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    StatMetricCard(
                        icon = Icons.Rounded.AccountBalanceWallet,
                        label = "Total Earnings",
                        value = formatRs(stats.totalEarningsRs),
                        accentColor = MarigoldGold,
                        modifier = Modifier.weight(1f)
                    )
                    // Best Rating Card
                    Surface(
                        modifier = Modifier
                            .weight(1f)
                            .border(1.dp, GlassStroke, RoundedCornerShape(16.dp)),
                        shape = RoundedCornerShape(16.dp),
                        color = CockpitSurface
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Star,
                                contentDescription = "Best rating",
                                tint = MarigoldBright,
                                modifier = Modifier.size(24.dp)
                            )
                            Text(
                                text = "Best Rating",
                                style = MaterialTheme.typography.labelSmall,
                                color = MutedText
                            )
                            if (stats.bestStarRating > 0) {
                                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                                    for (i in 1..5) {
                                        Icon(
                                            imageVector = if (i <= stats.bestStarRating) {
                                                Icons.Rounded.Star
                                            } else {
                                                Icons.Rounded.StarOutline
                                            },
                                            contentDescription = null,
                                            tint = if (i <= stats.bestStarRating) MarigoldBright else Color(0xFF454C5C),
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }
                            } else {
                                Text(
                                    text = "No rating yet",
                                    style = MaterialTheme.typography.titleMedium.copy(fontSize = 15.sp),
                                    color = CreamText
                                )
                            }
                        }
                    }
                }

                // Truck Upgrades Summary
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, GlassStroke, RoundedCornerShape(16.dp)),
                    shape = RoundedCornerShape(16.dp),
                    color = CockpitSurface
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Build,
                                contentDescription = null,
                                tint = PeacockEmerald,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = "TRUCK UPGRADES",
                                style = MaterialTheme.typography.labelLarge.copy(fontSize = 13.sp),
                                color = CreamText
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            UpgradeBadge("ENG", uiState.upgrades.levelOf(UpgradeType.ENGINE))
                            UpgradeBadge("TYR", uiState.upgrades.levelOf(UpgradeType.TYRES))
                            UpgradeBadge("TNK", uiState.upgrades.levelOf(UpgradeType.FUEL_TANK))
                            UpgradeBadge("SUS", uiState.upgrades.levelOf(UpgradeType.SUSPENSION))
                            UpgradeBadge("BRK", uiState.upgrades.levelOf(UpgradeType.BRAKES))
                        }
                    }
                }

                // Paint Themes Unlocked Card
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, GlassStroke, RoundedCornerShape(16.dp)),
                    shape = RoundedCornerShape(16.dp),
                    color = CockpitSurface
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Palette,
                                contentDescription = null,
                                tint = MarigoldBright,
                                modifier = Modifier.size(22.dp)
                            )
                            Column {
                                Text(
                                    text = "Paint Themes Unlocked",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = CreamText
                                )
                                Text(
                                    text = "$unlockedThemesCount / ${TruckThemeId.entries.size} Themes",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MutedText
                                )
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                            TruckThemeId.entries.forEach { theme ->
                                val unlocked = uiState.playerLevel >= theme.minLevel
                                Box(
                                    modifier = Modifier
                                        .size(16.dp)
                                        .clip(CircleShape)
                                        .background(
                                            if (unlocked) theme.primaryColor else Color(0xFF2B313E)
                                        )
                                        .border(
                                            1.dp,
                                            if (unlocked) MarigoldBright else Color(0x33FFFFFF),
                                            CircleShape
                                        )
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatMetricCard(
    icon: ImageVector,
    label: String,
    value: String,
    accentColor: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier.border(1.dp, GlassStroke, RoundedCornerShape(16.dp)),
        shape = RoundedCornerShape(16.dp),
        color = CockpitSurface
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = accentColor,
                modifier = Modifier.size(24.dp)
            )
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MutedText
            )
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium.copy(
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold
                ),
                color = CreamText
            )
        }
    }
}

@Composable
private fun UpgradeBadge(code: String, level: Int) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = Color(0xFF232B38),
        modifier = Modifier.border(
            1.dp,
            if (level >= 5) GaugeGreen else Color(0x33FFFFFF),
            RoundedCornerShape(10.dp)
        )
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = code,
                style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                color = MutedText
            )
            Text(
                text = "Lv $level",
                style = MaterialTheme.typography.labelLarge.copy(
                    fontSize = 12.sp,
                    fontWeight = FontWeight.ExtraBold
                ),
                color = if (level >= 5) GaugeGreen else MarigoldBright
            )
        }
    }
}
