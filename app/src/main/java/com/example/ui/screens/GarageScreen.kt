package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Swipe
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.game.GameUiState
import com.example.game.TruckThemeId
import com.example.ui.theme.AsphaltBg
import com.example.ui.theme.CreamText
import com.example.ui.theme.GlassScrim
import com.example.ui.theme.GlassStroke
import com.example.ui.theme.MarigoldBright
import com.example.ui.theme.MarigoldGold
import com.example.ui.theme.MutedText

@Composable
fun GarageScreen(
    uiState: GameUiState,
    onSelectTheme: (TruckThemeId) -> Unit,
    onOpenShop: () -> Unit,
    onOpenStats: () -> Unit,
    onOpenJobs: () -> Unit,
    onOpenGraphicsSettings: () -> Unit,
    onDriveClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(modifier = modifier.fillMaxSize()) {
        // Subtle top & bottom gradient scrims so live 3D rotating truck stays the hero!
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(148.dp)
                .background(
                    Brush.verticalGradient(
                        listOf(Color(0xCC0D1016), Color.Transparent)
                    )
                )
        )
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(260.dp)
                .align(Alignment.BottomCenter)
                .background(
                    Brush.verticalGradient(
                        listOf(Color.Transparent, Color(0xEE0D1016))
                    )
                )
        )

        // Top-right Graphics Settings icon button (48.dp touch target)
        Box(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 8.dp, vertical = 6.dp)
        ) {
            IconButton(
                onClick = onOpenGraphicsSettings,
                modifier = Modifier.testTag("garage_graphics_settings_button")
            ) {
                Icon(
                    imageVector = Icons.Rounded.Tune,
                    contentDescription = "Graphics settings",
                    tint = MarigoldBright
                )
            }
        }

        // Top ornate title + wallet + XP level pills
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 16.dp, vertical = 10.dp)
                .align(Alignment.TopCenter),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = "HIGHWAY RAJA",
                style = MaterialTheme.typography.displaySmall.copy(
                    fontSize = 32.sp,
                    letterSpacing = 2.sp
                ),
                color = MarigoldBright
            )
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = GlassScrim,
                    modifier = Modifier.border(1.dp, GlassStroke, RoundedCornerShape(20.dp))
                ) {
                    Text(
                        text = formatRs(uiState.moneyRs),
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 13.sp, fontWeight = FontWeight.ExtraBold),
                        color = MarigoldBright,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                }
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = GlassScrim,
                    modifier = Modifier.border(1.dp, GlassStroke, RoundedCornerShape(20.dp))
                ) {
                    Text(
                        text = "LV ${uiState.playerLevel} • ${uiState.xp} XP",
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                        color = CreamText,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                }
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = GlassScrim,
                    modifier = Modifier.border(1.dp, GlassStroke, RoundedCornerShape(20.dp))
                ) {
                    Text(
                        text = "FUEL ${uiState.telemetry.fuelPct}%",
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                        color = CreamText,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                }
            }
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = GlassScrim,
                modifier = Modifier.border(1.dp, GlassStroke, RoundedCornerShape(20.dp))
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Swipe,
                        contentDescription = "Drag to rotate truck",
                        tint = MarigoldGold,
                        modifier = Modifier.size(13.dp)
                    )
                    Text(
                        text = "Drag to spin 3D truck",
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                        color = CreamText
                    )
                }
            }
        }

        // Bottom Garage Theme Picker + JOBS & FREE DRIVE CTAs
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .widthIn(max = 600.dp)
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = stringResource(R.string.garage_subtitle),
                style = MaterialTheme.typography.labelSmall,
                color = MutedText
            )

            if (uiState.statusBanner != null) {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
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

            LazyRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(TruckThemeId.entries, key = { it.jsId }) { theme ->
                    val selected = uiState.selectedTheme == theme
                    val locked = uiState.playerLevel < theme.minLevel
                    PaintThemeCard(
                        theme = theme,
                        selected = selected,
                        locked = locked,
                        onClick = { onSelectTheme(theme) },
                        modifier = Modifier
                            .width(136.dp)
                            .testTag("theme_card_${theme.jsId}")
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .border(1.dp, MarigoldGold, RoundedCornerShape(14.dp))
                        .clickable(onClick = onOpenShop)
                        .testTag("shop_button"),
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0xE6222833)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Build,
                            contentDescription = "Open upgrade shop",
                            tint = MarigoldBright,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "SHOP",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 14.sp,
                                fontWeight = FontWeight.ExtraBold,
                                letterSpacing = 1.sp
                            ),
                            color = MarigoldBright
                        )
                    }
                }
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .border(1.dp, GlassStroke, RoundedCornerShape(14.dp))
                        .clickable(onClick = onOpenStats)
                        .testTag("stats_button"),
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0xE6181D26)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.BarChart,
                            contentDescription = "Open driver stats",
                            tint = CreamText,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "STATS",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 14.sp,
                                fontWeight = FontWeight.ExtraBold,
                                letterSpacing = 1.sp
                            ),
                            color = CreamText
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Button(
                    onClick = onOpenJobs,
                    modifier = Modifier
                        .weight(1.3f)
                        .height(54.dp)
                        .testTag("jobs_button"),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MarigoldGold,
                        contentColor = AsphaltBg
                    )
                ) {
                    Text(
                        text = "JOBS",
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontSize = 19.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 1.4.sp
                        )
                    )
                }
                Button(
                    onClick = onDriveClick,
                    modifier = Modifier
                        .weight(1f)
                        .height(54.dp)
                        .testTag("drive_button"),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF1B8A5A),
                        contentColor = CreamText
                    )
                ) {
                    Icon(
                        imageVector = Icons.Rounded.PlayArrow,
                        contentDescription = null,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = stringResource(R.string.btn_drive),
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontSize = 17.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 1.sp
                        )
                    )
                }
            }
        }
    }
}

@Composable
private fun PaintThemeCard(
    theme: TruckThemeId,
    selected: Boolean,
    locked: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val borderColor = when {
        selected -> MarigoldBright
        locked -> Color(0x22FFFFFF)
        else -> Color(0x33FFFFFF)
    }
    Surface(
        modifier = modifier
            .alpha(if (locked) 0.72f else 1f)
            .clip(RoundedCornerShape(14.dp))
            .border(if (selected) 2.dp else 1.dp, borderColor, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(14.dp),
        color = if (selected) Color(0xE6222833) else Color(0xCC151921)
    ) {
        Column(
            modifier = Modifier.padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Hand-painted triple color swatch bar
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Box(modifier = Modifier.size(14.dp).clip(CircleShape).background(theme.primaryColor))
                    Box(modifier = Modifier.size(14.dp).clip(CircleShape).background(theme.secondaryColor))
                    Box(modifier = Modifier.size(14.dp).clip(CircleShape).background(theme.accentColor))
                }
                if (locked) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Lock,
                            contentDescription = "Requires level ${theme.minLevel}",
                            tint = MarigoldGold,
                            modifier = Modifier.size(13.dp)
                        )
                        Text(
                            text = "Lv ${theme.minLevel}",
                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold),
                            color = MarigoldGold
                        )
                    }
                } else if (selected) {
                    Icon(
                        imageVector = Icons.Rounded.CheckCircle,
                        contentDescription = "Selected theme",
                        tint = MarigoldBright,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            Text(
                text = theme.displayName,
                style = MaterialTheme.typography.labelLarge.copy(fontSize = 13.sp),
                color = if (locked) MutedText else CreamText,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = if (locked) "Unlock at Lv ${theme.minLevel}" else theme.routeBadge,
                style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                color = if (selected) MarigoldBright else MutedText,
                maxLines = 1
            )
        }
    }
}
