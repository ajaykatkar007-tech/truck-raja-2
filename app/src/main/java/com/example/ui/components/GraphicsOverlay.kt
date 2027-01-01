package com.example.ui.components

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.game.GameUiState
import com.example.game.GraphicsStats
import com.example.game.GraphicsTier
import com.example.ui.theme.AsphaltBg
import com.example.ui.theme.CockpitSurface
import com.example.ui.theme.CreamText
import com.example.ui.theme.GaugeGreen
import com.example.ui.theme.GlassScrim
import com.example.ui.theme.GlassStroke
import com.example.ui.theme.MarigoldBright
import com.example.ui.theme.MarigoldGold
import com.example.ui.theme.MutedText
import com.example.ui.theme.RedlineAlert

@Composable
fun GraphicsDebugOverlay(
    stats: GraphicsStats,
    modifier: Modifier = Modifier
) {
    val fpsColor = when {
        stats.contextLost -> RedlineAlert
        stats.fps >= 50 -> GaugeGreen
        stats.fps >= 30 -> MarigoldBright
        else -> RedlineAlert
    }
    val modeTag = if (stats.autoMode) "AUTO" else "MAN"

    Surface(
        modifier = modifier
            .border(
                1.dp,
                if (stats.contextLost) RedlineAlert else GlassStroke,
                RoundedCornerShape(10.dp)
            )
            .testTag("graphics_debug_overlay"),
        shape = RoundedCornerShape(10.dp),
        color = Color(0xD80D1118)
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "${stats.fps} FPS",
                    color = fpsColor,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp
                )
                Text(
                    text = "%.1f ms".format(stats.frameMs),
                    color = CreamText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp
                )
                Text(
                    text = "${stats.tier.label.uppercase()} ($modeTag)",
                    color = MarigoldBright,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 10.sp
                )
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "DRAW ${stats.drawCalls}",
                    color = CreamText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp
                )
                Text(
                    text = "TRIS ${stats.triangles}",
                    color = CreamText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp
                )
                Text(
                    text = "TEX ${stats.textures}",
                    color = CreamText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp
                )
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "SCALE ${(stats.renderScale * 100).toInt()}%",
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp
                )
                Text(
                    text = "DPR %.2f".format(stats.effectiveDpr),
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 10.sp
                )
                if (stats.contextLost) {
                    Text(
                        text = "CTX LOST",
                        color = RedlineAlert,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp
                    )
                }
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "ENV ${stats.envLabel}",
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
                Text(
                    text = stats.gradingMode,
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
                Text(
                    text = "CC %.2f".format(stats.clearcoat),
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
                Text(
                    text = "EXP %.2f".format(stats.exposure),
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "PRT ${stats.particles}",
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
                Text(
                    text = "FOG ${stats.fogLabel}",
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
                Text(
                    text = "AO ${stats.ssaoStatus}",
                    color = if (stats.ssaoStatus == "AUTO-OFF") MarigoldBright else MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "REFL ${stats.planarStatus}",
                    color = if (stats.planarStatus == "AUTO-OFF") MarigoldBright else MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
                Text(
                    text = "MB ${stats.motionBlurPct}%",
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
                Text(
                    text = "TER ${stats.terrainLod}",
                    color = MutedText,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 9.sp
                )
            }
        }
    }
}

@Composable
fun GraphicsSettingsDialog(
    uiState: GameUiState,
    onDismiss: () -> Unit,
    onSetAutoMode: (Boolean) -> Unit,
    onSelectTier: (GraphicsTier) -> Unit,
    onToggleDynamicRes: (Boolean) -> Unit,
    onToggleSsao: (Boolean) -> Unit,
    onToggleMotionBlur: (Boolean) -> Unit,
    onToggleDebugOverlay: (Boolean) -> Unit
) {
    val stats = uiState.graphicsStats
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Color(0xF5141922),
        icon = {
            Icon(
                imageVector = Icons.Rounded.Tune,
                contentDescription = "Graphics settings",
                tint = MarigoldBright,
                modifier = Modifier.size(28.dp)
            )
        },
        title = {
            Text(
                text = "GRAPHICS SETTINGS",
                color = MarigoldBright,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold)
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                // Detected WebGL Capability Summary
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = CockpitSurface,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, GlassStroke, RoundedCornerShape(12.dp))
                ) {
                    Column(
                        modifier = Modifier.padding(10.dp),
                        verticalArrangement = Arrangement.spacedBy(3.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Speed,
                                contentDescription = null,
                                tint = GaugeGreen,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = if (stats.webgl2) "WebGL 2 • ${stats.gpuSummary}" else "WebGL 1 • ${stats.gpuSummary}",
                                color = CreamText,
                                style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                                maxLines = 1
                            )
                        }
                        Text(
                            text = "Recommended: ${stats.recommendedTier.label}  •  Max Tex ${stats.maxTextureSize}  •  Aniso ${stats.maxAnisotropy}x",
                            color = MutedText,
                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp)
                        )
                    }
                }

                // Auto Quality toggle (defaults ON -> picks Ultra on capable high-end phones)
                SettingsToggleRow(
                    title = "Auto Quality",
                    subtitle = "Starts on Ultra when supported; steps down if needed",
                    checked = uiState.graphicsAutoMode,
                    onCheckedChange = onSetAutoMode,
                    testTag = "gfx_auto_toggle"
                )

                // Manual Tier Override selector (Balanced / High / Ultra)
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = if (uiState.graphicsAutoMode) "QUALITY TIER (AUTO)" else "QUALITY TIER (MANUAL OVERRIDE)",
                        color = MarigoldGold,
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GraphicsTier.entries.forEach { tier ->
                            val active = stats.tier == tier
                            Surface(
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .border(
                                        width = if (active) 2.dp else 1.dp,
                                        color = if (active) MarigoldBright else Color(0x33FFFFFF),
                                        shape = RoundedCornerShape(12.dp)
                                    )
                                    .clickable { onSelectTier(tier) }
                                    .testTag("gfx_tier_${tier.jsId}"),
                                shape = RoundedCornerShape(12.dp),
                                color = if (active) MarigoldGold else GlassScrim
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Text(
                                        text = tier.label,
                                        style = MaterialTheme.typography.labelLarge.copy(
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.ExtraBold
                                        ),
                                        color = if (active) AsphaltBg else CreamText
                                    )
                                }
                            }
                        }
                    }
                    Text(
                        text = stats.tier.desc,
                        color = MutedText,
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp)
                    )
                }

                SettingsToggleRow(
                    title = "Dynamic Resolution",
                    subtitle = "Scale pixel ratio smoothly from live frame time",
                    checked = uiState.dynamicResEnabled,
                    onCheckedChange = onToggleDynamicRes,
                    testTag = "gfx_dynres_toggle"
                )

                SettingsToggleRow(
                    title = "SSAO (Ultra Only)",
                    subtitle = "Half-res ambient occlusion • ${stats.ssaoStatus}",
                    checked = uiState.ssaoEnabled && stats.tier == GraphicsTier.ULTRA,
                    onCheckedChange = onToggleSsao,
                    enabled = stats.tier == GraphicsTier.ULTRA,
                    testTag = "gfx_ssao_toggle"
                )

                SettingsToggleRow(
                    title = "Motion Blur",
                    subtitle = "Subtle speed blur • off by default on Balanced/High",
                    checked = uiState.motionBlurEnabled,
                    onCheckedChange = onToggleMotionBlur,
                    testTag = "gfx_motion_blur_toggle"
                )

                Text(
                    text = "Planar Reflection (Ultra Wet Road): ${stats.planarStatus}  •  Terrain LOD: ${stats.terrainLod}",
                    color = if (stats.planarStatus == "AUTO-OFF") MarigoldBright else MutedText,
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp)
                )

                SettingsToggleRow(
                    title = "Debug Overlay",
                    subtitle = "Show FPS, draw calls, triangles & texture count",
                    checked = uiState.debugOverlayEnabled,
                    onCheckedChange = onToggleDebugOverlay,
                    testTag = "gfx_debug_toggle"
                )
            }
        },
        confirmButton = {
            TextButton(
                onClick = onDismiss,
                modifier = Modifier.testTag("gfx_settings_close_button")
            ) {
                Text(
                    text = "DONE",
                    color = MarigoldBright,
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.ExtraBold)
                )
            }
        }
    )
}

@Composable
private fun SettingsToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    testTag: String,
    enabled: Boolean = true
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(enabled = enabled) { onCheckedChange(!checked) }
            .padding(vertical = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
            Text(
                text = title,
                color = if (enabled) CreamText else MutedText,
                style = MaterialTheme.typography.labelLarge.copy(fontSize = 13.sp)
            )
            Text(
                text = subtitle,
                color = MutedText,
                style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp)
            )
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            enabled = enabled,
            modifier = Modifier.testTag(testTag),
            colors = SwitchDefaults.colors(
                checkedThumbColor = AsphaltBg,
                checkedTrackColor = MarigoldGold,
                uncheckedThumbColor = MutedText,
                uncheckedTrackColor = Color(0xFF282D38)
            )
        )
    }
}
