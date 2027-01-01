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
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DiscFull
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.LocalGasStation
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.Style
import androidx.compose.material.icons.rounded.Swipe
import androidx.compose.material.icons.rounded.TireRepair
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.game.CosmeticType
import com.example.game.GameUiState
import com.example.game.UpgradeType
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

@Composable
fun ShopScreen(
    uiState: GameUiState,
    onBack: () -> Unit,
    onBuyUpgrade: (UpgradeType) -> Unit,
    onPreviewCosmetic: (CosmeticType) -> Unit,
    onBuyOrToggleCosmetic: (CosmeticType) -> Unit,
    modifier: Modifier = Modifier
) {
    BackHandler { onBack() }
    var selectedTab by remember { mutableIntStateOf(0) } // 0 = Upgrades, 1 = Cosmetics

    Box(modifier = modifier.fillMaxSize()) {
        // Slim top scrim keeps the upper ~40% open so the live rotating 3D truck stays inspectable
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(120.dp)
                .background(
                    Brush.verticalGradient(
                        listOf(Color(0xD90D1016), Color.Transparent)
                    )
                )
        )

        // Header bar
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .align(Alignment.TopCenter),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 640.dp)
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("shop_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = "Back to garage",
                        tint = CreamText
                    )
                }
                Text(
                    text = "TRUCK SHOP",
                    style = MaterialTheme.typography.headlineSmall.copy(fontSize = 22.sp),
                    color = MarigoldBright
                )
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = GlassScrim,
                    modifier = Modifier
                        .padding(end = 6.dp)
                        .border(1.dp, GlassStroke, RoundedCornerShape(20.dp))
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AccountBalanceWallet,
                            contentDescription = "Wallet balance",
                            tint = MarigoldBright,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = formatRs(uiState.moneyRs),
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 13.sp,
                                fontWeight = FontWeight.ExtraBold
                            ),
                            color = MarigoldBright
                        )
                    }
                }
            }

            // Live 3D preview badge floating neatly below header over open 3D area
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = if (uiState.previewCosmetic != null) Color(0xCC3B2B07) else GlassScrim,
                modifier = Modifier.border(
                    1.dp,
                    if (uiState.previewCosmetic != null) MarigoldBright else GlassStroke,
                    RoundedCornerShape(20.dp)
                )
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Swipe,
                        contentDescription = null,
                        tint = MarigoldBright,
                        modifier = Modifier.size(13.dp)
                    )
                    Text(
                        text = if (uiState.previewCosmetic != null) {
                            "LIVE PREVIEW: ${uiState.previewCosmetic.title.uppercase()}"
                        } else {
                            "Drag above to inspect 3D truck"
                        },
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                        color = if (uiState.previewCosmetic != null) MarigoldBright else CreamText
                    )
                }
            }
        }

        // Bottom rounded cockpit sheet for Upgrades / Cosmetics
        Surface(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .widthIn(max = 640.dp)
                .fillMaxWidth()
                .fillMaxHeight(0.57f)
                .clip(RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp))
                .border(
                    1.dp,
                    GlassStroke,
                    RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp)
                ),
            shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
            color = Color(0xF010141C)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .navigationBarsPadding()
                    .padding(top = 10.dp)
            ) {
                // Sheet drag indicator
                Box(
                    modifier = Modifier
                        .align(Alignment.CenterHorizontally)
                        .width(42.dp)
                        .height(4.dp)
                        .clip(RoundedCornerShape(2.dp))
                        .background(Color(0x44FFFFFF))
                )

                Spacer(modifier = Modifier.height(10.dp))

                // Two tabs: UPGRADES | COSMETICS
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    ShopTabButton(
                        label = "UPGRADES",
                        selected = selectedTab == 0,
                        onClick = { selectedTab = 0 },
                        modifier = Modifier
                            .weight(1f)
                            .testTag("shop_tab_upgrades")
                    )
                    ShopTabButton(
                        label = "COSMETICS",
                        selected = selectedTab == 1,
                        onClick = { selectedTab = 1 },
                        modifier = Modifier
                            .weight(1f)
                            .testTag("shop_tab_cosmetics")
                    )
                }

                if (uiState.statusBanner != null) {
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 8.dp)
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
                } else {
                    Spacer(modifier = Modifier.height(8.dp))
                }

                if (selectedTab == 0) {
                    LazyColumn(
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 4.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        items(UpgradeType.entries, key = { it.name }) { type ->
                            val currentLevel = uiState.upgrades.levelOf(type)
                            val nextPrice = UpgradeType.priceForNextLevel(currentLevel)
                            val canAfford = nextPrice != null && uiState.moneyRs >= nextPrice
                            UpgradeCard(
                                type = type,
                                currentLevel = currentLevel,
                                nextPrice = nextPrice,
                                canAfford = canAfford,
                                onBuy = { onBuyUpgrade(type) }
                            )
                        }
                    }
                } else {
                    LazyColumn(
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 4.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        items(CosmeticType.entries, key = { it.name }) { type ->
                            val owned = uiState.cosmetics.owned.contains(type)
                            val equipped = uiState.cosmetics.equipped.contains(type)
                            val previewing = uiState.previewCosmetic == type
                            val canAfford = uiState.moneyRs >= type.priceRs
                            CosmeticCard(
                                type = type,
                                owned = owned,
                                equipped = equipped,
                                previewing = previewing,
                                canAfford = canAfford,
                                onPreview = { onPreviewCosmetic(type) },
                                onAction = { onBuyOrToggleCosmetic(type) }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ShopTabButton(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .height(48.dp)
            .clip(RoundedCornerShape(14.dp))
            .border(
                width = if (selected) 2.dp else 1.dp,
                color = if (selected) MarigoldBright else Color(0x33FFFFFF),
                shape = RoundedCornerShape(14.dp)
            )
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(14.dp),
        color = if (selected) MarigoldGold else CockpitSurface
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge.copy(
                    fontSize = 13.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 1.sp
                ),
                color = if (selected) AsphaltBg else CreamText
            )
        }
    }
}

@Composable
private fun UpgradeCard(
    type: UpgradeType,
    currentLevel: Int,
    nextPrice: Int?,
    canAfford: Boolean,
    onBuy: () -> Unit
) {
    val icon = upgradeIcon(type)
    val statNote = when (type) {
        UpgradeType.ENGINE -> "Torque +${(currentLevel - 1) * 11}% • Top ${95 + (currentLevel - 1) * 9} km/h"
        UpgradeType.TYRES -> "Rain grip +${(currentLevel - 1) * 20}%"
        UpgradeType.FUEL_TANK -> "Capacity ${UpgradeType.tankCapacityForLevel(currentLevel).toInt()} L"
        UpgradeType.SUSPENSION -> "Bump dmg -${(currentLevel - 1) * 16}%"
        UpgradeType.BRAKES -> "Braking +${(currentLevel - 1) * 13}%"
    }
    val isMax = nextPrice == null

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                1.dp,
                if (isMax) PeacockEmerald else GlassStroke,
                RoundedCornerShape(16.dp)
            ),
        shape = RoundedCornerShape(16.dp),
        color = CockpitSurface
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = Color(0xFF232B38),
                modifier = Modifier.size(44.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = icon,
                        contentDescription = type.title,
                        tint = if (isMax) GaugeGreen else MarigoldBright,
                        modifier = Modifier.size(24.dp)
                    )
                }
            }

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = type.title,
                        style = MaterialTheme.typography.titleMedium.copy(fontSize = 15.sp),
                        color = CreamText,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = "Lv $currentLevel / 5",
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                        color = if (isMax) GaugeGreen else MarigoldBright
                    )
                }

                // 5 Level pips
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    for (i in 1..5) {
                        Box(
                            modifier = Modifier
                                .width(20.dp)
                                .height(5.dp)
                                .clip(RoundedCornerShape(3.dp))
                                .background(
                                    when {
                                        i <= currentLevel && isMax -> GaugeGreen
                                        i <= currentLevel -> MarigoldGold
                                        else -> Color(0xFF2B3240)
                                    }
                                )
                        )
                    }
                }

                Text(
                    text = "$statNote",
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                    color = MutedText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Button(
                onClick = onBuy,
                enabled = !isMax && canAfford,
                shape = RoundedCornerShape(12.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 0.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = MarigoldGold,
                    contentColor = AsphaltBg,
                    disabledContainerColor = if (isMax) Color(0xFF173026) else Color(0xFF282D38),
                    disabledContentColor = if (isMax) GaugeGreen else MutedText
                ),
                modifier = Modifier
                    .height(48.dp)
                    .testTag("upgrade_buy_${type.name.lowercase()}")
            ) {
                Text(
                    text = if (nextPrice != null) formatRs(nextPrice) else "MAX",
                    style = MaterialTheme.typography.labelLarge.copy(
                        fontSize = 12.sp,
                        fontWeight = FontWeight.ExtraBold
                    ),
                    maxLines = 1
                )
            }
        }
    }
}

@Composable
private fun CosmeticCard(
    type: CosmeticType,
    owned: Boolean,
    equipped: Boolean,
    previewing: Boolean,
    canAfford: Boolean,
    onPreview: () -> Unit,
    onAction: () -> Unit
) {
    val icon = cosmeticIcon(type)
    val borderColor = when {
        previewing -> MarigoldBright
        equipped -> PeacockEmerald
        else -> GlassStroke
    }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .border(if (previewing || equipped) 2.dp else 1.dp, borderColor, RoundedCornerShape(16.dp)),
        shape = RoundedCornerShape(16.dp),
        color = CockpitSurface
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color(0xFF232B38),
                    modifier = Modifier.size(42.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = icon,
                            contentDescription = type.title,
                            tint = if (previewing || equipped) MarigoldBright else PeacockEmerald,
                            modifier = Modifier.size(22.dp)
                        )
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            text = type.title,
                            style = MaterialTheme.typography.titleMedium.copy(fontSize = 15.sp),
                            color = CreamText
                        )
                        if (previewing) {
                            Surface(
                                shape = RoundedCornerShape(6.dp),
                                color = Color(0xFF3E2D09)
                            ) {
                                Text(
                                    text = "LIVE 3D",
                                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp, fontWeight = FontWeight.Bold),
                                    color = MarigoldBright,
                                    modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp)
                                )
                            }
                        } else if (equipped) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = "Equipped",
                                tint = GaugeGreen,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                    Text(
                        text = type.desc,
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                        color = MutedText
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .border(
                            1.dp,
                            if (previewing) MarigoldBright else Color(0x44FFFFFF),
                            RoundedCornerShape(12.dp)
                        )
                        .clickable(onClick = onPreview)
                        .testTag("cosmetic_preview_${type.name.lowercase()}"),
                    shape = RoundedCornerShape(12.dp),
                    color = if (previewing) Color(0xFF36280A) else GlassScrim
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Visibility,
                            contentDescription = "Preview ${type.title}",
                            tint = if (previewing) MarigoldBright else CreamText,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (previewing) "STOP PREVIEW" else "PREVIEW",
                            style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                            color = if (previewing) MarigoldBright else CreamText
                        )
                    }
                }

                Button(
                    onClick = onAction,
                    enabled = owned || canAfford,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = when {
                            equipped -> Color(0xFF1A3A2E)
                            owned -> PeacockEmerald
                            else -> MarigoldGold
                        },
                        contentColor = when {
                            equipped -> GaugeGreen
                            owned -> CreamText
                            else -> AsphaltBg
                        },
                        disabledContainerColor = Color(0xFF282D38),
                        disabledContentColor = MutedText
                    ),
                    modifier = Modifier
                        .weight(1.1f)
                        .height(48.dp)
                        .testTag("cosmetic_action_${type.name.lowercase()}")
                ) {
                    Text(
                        text = when {
                            equipped -> "ON"
                            owned -> "EQUIP"
                            else -> "BUY ${formatRs(type.priceRs)}"
                        },
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold
                        ),
                        maxLines = 1
                    )
                }
            }
        }
    }
}

private fun upgradeIcon(type: UpgradeType): ImageVector = when (type) {
    UpgradeType.ENGINE -> Icons.Rounded.Speed
    UpgradeType.TYRES -> Icons.Rounded.TireRepair
    UpgradeType.FUEL_TANK -> Icons.Rounded.LocalGasStation
    UpgradeType.SUSPENSION -> Icons.Rounded.Shield
    UpgradeType.BRAKES -> Icons.Rounded.DiscFull
}

private fun cosmeticIcon(type: CosmeticType): ImageVector = when (type) {
    CosmeticType.EXTRA_TASSELS -> Icons.Rounded.Style
    CosmeticType.BIG_CROWN -> Icons.Rounded.WorkspacePremium
    CosmeticType.MORE_FAIRY_LIGHTS -> Icons.Rounded.AutoAwesome
    CosmeticType.HORN_PACK -> Icons.Rounded.GraphicEq
}
