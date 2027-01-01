package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.ui.zIndex
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Cloud
import androidx.compose.material.icons.rounded.DirectionsCar
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Garage
import androidx.compose.material.icons.rounded.Grain
import androidx.compose.material.icons.rounded.Highlight
import androidx.compose.material.icons.rounded.Inventory2
import androidx.compose.material.icons.rounded.LocalGasStation
import androidx.compose.material.icons.rounded.NightsStay
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.ScreenRotation
import androidx.compose.material.icons.rounded.Traffic
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.Videocam
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.game.CameraMode
import com.example.game.GameUiState
import com.example.game.MissionCatalog
import kotlin.math.roundToInt
import com.example.ui.components.DrivePedal
import com.example.ui.components.GearShifterControl
import com.example.ui.components.HighwayMiniMap
import com.example.ui.components.SpeedRpmCluster
import com.example.ui.components.SteeringWheelControl
import com.example.ui.theme.AsphaltBg
import com.example.ui.theme.CreamText
import com.example.ui.theme.GlassScrim
import com.example.ui.theme.GlassStroke
import com.example.ui.theme.MarigoldBright
import com.example.ui.theme.MarigoldGold
import com.example.ui.theme.PeacockEmerald
import com.example.ui.theme.RedlineAlert
import com.example.ui.theme.VermilionPrimary

@Composable
fun DrivingScreen(
    uiState: GameUiState,
    onBackToGarage: () -> Unit,
    onToggleCamera: () -> Unit,
    onToggleTilt: () -> Unit,
    onCycleHeadlights: () -> Unit,
    onCycleTimeOfDay: () -> Unit,
    onHorn: () -> Unit,
    onSteerChange: (Float) -> Unit,
    onThrottleChange: (Float) -> Unit,
    onBrakeChange: (Float) -> Unit,
    onShiftDown: () -> Unit,
    onShiftUp: () -> Unit,
    onRefuel: () -> Unit,
    onRefuelLiters: (Float) -> Unit,
    onCloseRefuelModal: () -> Unit,
    onCycleWeather: () -> Unit,
    onDismissTollPopup: () -> Unit,
    onOpenGraphicsSettings: () -> Unit,
    onRestart: () -> Unit,
    modifier: Modifier = Modifier
) {
    BackHandler { onBackToGarage() }

    val telemetry = uiState.telemetry
    val mission = uiState.activeMission
    val missionProgress = if (mission != null) {
        (telemetry.distanceMeters / mission.job.route.gameDistanceMeters.coerceAtLeast(1f)).coerceIn(0f, 1f)
    } else {
        0f
    }
    val remainingRouteKm = if (mission != null) {
        (mission.job.route.realDistanceKm * (1f - missionProgress)).coerceAtLeast(0f)
    } else {
        0f
    }

    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val isCompactWidth = maxWidth < 520.dp
        val wheelSize = if (isCompactWidth) 122.dp else 148.dp
        val pedalWidth = if (isCompactWidth) 78.dp else 92.dp
        val pedalHeight = if (isCompactWidth) 118.dp else 138.dp

        // --- TOP HUD: Speed/RPM/Fuel + Mini-Map + Action Controls ---
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 12.dp, vertical = 8.dp)
                .align(Alignment.TopCenter)
                .zIndex(8f),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                SpeedRpmCluster(
                    telemetry = telemetry,
                    compact = isCompactWidth,
                    modifier = Modifier.testTag("speed_rpm_cluster")
                )

                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(
                        horizontalAlignment = Alignment.End,
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        // Time-of-day quick toggle pill (Dawn -> Noon -> Sunset -> Night)
                        Box(
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .clickable(onClick = onCycleTimeOfDay)
                                .testTag("time_cycle_button"),
                            contentAlignment = Alignment.CenterEnd
                        ) {
                            Surface(
                                shape = RoundedCornerShape(18.dp),
                                color = GlassScrim,
                                modifier = Modifier
                                    .height(34.dp)
                                    .border(1.dp, GlassStroke, RoundedCornerShape(18.dp))
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Icon(
                                        imageVector = if (telemetry.nightFactor > 0.4f) Icons.Rounded.NightsStay else Icons.Rounded.WbSunny,
                                        contentDescription = "Toggle day or night",
                                        tint = MarigoldBright,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Text(
                                        text = telemetry.formattedClock,
                                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                                        color = CreamText
                                    )
                                }
                            }
                        }

                        // Small Weather Indicator pill (tappable to cycle CLEAR / RAIN / FOG)
                        val weatherIcon = when (telemetry.weather) {
                            "RAIN" -> Icons.Rounded.Grain
                            "FOG" -> Icons.Rounded.Cloud
                            else -> Icons.Rounded.WbSunny
                        }
                        val weatherTint = when (telemetry.weather) {
                            "RAIN" -> Color(0xFF64B5F6)
                            "FOG" -> Color(0xFFCFD8DC)
                            else -> MarigoldBright
                        }
                        Box(
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .clickable(onClick = onCycleWeather)
                                .testTag("weather_indicator_pill"),
                            contentAlignment = Alignment.CenterEnd
                        ) {
                            Surface(
                                shape = RoundedCornerShape(18.dp),
                                color = GlassScrim,
                                modifier = Modifier
                                    .height(32.dp)
                                    .border(1.dp, GlassStroke, RoundedCornerShape(18.dp))
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Icon(
                                        imageVector = weatherIcon,
                                        contentDescription = "Weather ${telemetry.weather}",
                                        tint = weatherTint,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Text(
                                        text = telemetry.weather,
                                        style = MaterialTheme.typography.labelSmall.copy(
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold
                                        ),
                                        color = CreamText
                                    )
                                }
                            }
                        }
                    }

                    HighwayMiniMap(
                        points = telemetry.miniMapPoints,
                        mapSize = if (isCompactWidth) 68.dp else 78.dp,
                        hasDestination = mission != null,
                        destProgress = missionProgress,
                        destBearingDeg = telemetry.destBearingDeg,
                        isLowFuel = telemetry.fuelPct < 20,
                        pumpDistM = telemetry.pumpDistM,
                        tollDistM = telemetry.tollDistM,
                        modifier = Modifier.testTag("highway_minimap")
                    )
                }
            }

            // Secondary utility bar (Garage, Camera, Headlight Dipper, Tilt)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                HudIconChip(
                    icon = Icons.Rounded.Garage,
                    label = "GARAGE",
                    active = false,
                    testTag = "garage_button",
                    onClick = onBackToGarage
                )
                HudIconChip(
                    icon = if (uiState.cameraMode == CameraMode.CABIN) Icons.Rounded.DirectionsCar else Icons.Rounded.Videocam,
                    label = uiState.cameraMode.label,
                    active = uiState.cameraMode == CameraMode.CABIN,
                    testTag = "camera_toggle_button",
                    onClick = onToggleCamera
                )
                HudIconChip(
                    icon = Icons.Rounded.Highlight,
                    label = telemetry.headlightLabel,
                    active = telemetry.headlightMode > 0,
                    testTag = "dipper_button",
                    onClick = onCycleHeadlights
                )
                HudIconChip(
                    icon = Icons.Rounded.ScreenRotation,
                    label = if (uiState.tiltEnabled) "TILT ON" else "TILT",
                    active = uiState.tiltEnabled,
                    testTag = "tilt_toggle_button",
                    onClick = onToggleTilt
                )
                HudIconChip(
                    icon = Icons.Rounded.Tune,
                    label = "GFX",
                    active = uiState.graphicsSettingsOpen || uiState.debugOverlayEnabled,
                    testTag = "driving_graphics_settings_button",
                    onClick = onOpenGraphicsSettings
                )
            }

            // Live throttle/brake debug readout (reflects actual Three.js physics inputs)
            val activeThr = maxOf(uiState.throttle, telemetry.throttle)
            val activeBrk = maxOf(uiState.brake, telemetry.brake)
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = GlassScrim,
                modifier = Modifier
                    .border(1.dp, GlassStroke, RoundedCornerShape(10.dp))
                    .testTag("pedal_debug_hud")
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "THR: %.2f".format(activeThr),
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                        color = if (activeThr > 0f) Color(0xFF00E676) else CreamText
                    )
                    Text(
                        text = "BRK: %.2f".format(activeBrk),
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 11.sp),
                        color = if (activeBrk > 0f) RedlineAlert else CreamText
                    )
                    Text(
                        text = if (telemetry.handbrake) "HB: ON" else "HB: OFF",
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                        color = MarigoldBright
                    )
                }
            }

            // Active Delivery Mission HUD Pill
            if (mission != null) {
                val cargoPct = mission.cargoConditionPct.toInt().coerceIn(0, 100)
                val cargoColor = when {
                    cargoPct >= 80 -> Color(0xFF00E676)
                    cargoPct >= 50 -> MarigoldBright
                    else -> RedlineAlert
                }
                val timeColor = when {
                    mission.isLate -> RedlineAlert
                    mission.remainingTimeSec < 15f -> MarigoldBright
                    else -> CreamText
                }
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = GlassScrim,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, if (mission.inDestinationZone) PeacockEmerald else GlassStroke, RoundedCornerShape(14.dp))
                        .testTag("mission_hud_card")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Flag,
                                contentDescription = "Destination",
                                tint = PeacockEmerald,
                                modifier = Modifier.size(16.dp)
                            )
                            Column {
                                Text(
                                    text = "→ ${mission.job.route.destinationCity}",
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.ExtraBold
                                    ),
                                    color = CreamText,
                                    maxLines = 1
                                )
                                Text(
                                    text = "%.1f km • %s".format(remainingRouteKm, mission.job.cargo.displayName),
                                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp),
                                    color = MarigoldBright,
                                    maxLines = 1
                                )
                            }
                        }
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(3.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Schedule,
                                    contentDescription = "Time left",
                                    tint = timeColor,
                                    modifier = Modifier.size(14.dp)
                                )
                                Text(
                                    text = if (mission.isLate) "LATE" else formatTimer(mission.remainingTimeSec.toInt()),
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold
                                    ),
                                    color = timeColor
                                )
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(3.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Inventory2,
                                    contentDescription = "Cargo condition",
                                    tint = cargoColor,
                                    modifier = Modifier.size(14.dp)
                                )
                                Text(
                                    text = "$cargoPct%",
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold
                                    ),
                                    color = cargoColor
                                )
                            }
                        }
                    }
                }
            }

            // Red traffic signal warning pill
            if (telemetry.signalState == "RED" && telemetry.signalDistM in 1..140) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color(0xE6B71C1C),
                    modifier = Modifier
                        .border(1.5.dp, MarigoldBright, RoundedCornerShape(12.dp))
                        .testTag("red_signal_alert")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Traffic,
                            contentDescription = "Red signal ahead",
                            tint = MarigoldBright,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = "RED SIGNAL • ${telemetry.signalDistM}m — STOP",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold
                            ),
                            color = CreamText
                        )
                    }
                }
            }

            // Destination arrival stop prompt
            if (mission != null && mission.inDestinationZone) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0xE600695C),
                    modifier = Modifier
                        .border(2.dp, MarigoldBright, RoundedCornerShape(14.dp))
                        .testTag("destination_stop_banner")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Flag,
                            contentDescription = "Arrived at destination",
                            tint = MarigoldBright,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = "ARRIVED! BRAKE TO STOP & DELIVER",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 12.sp,
                                fontWeight = FontWeight.ExtraBold
                            ),
                            color = CreamText
                        )
                    }
                }
            }

            // Low-fuel HUD warning when tank drops below 20%
            if (telemetry.fuelPct < 20 && !telemetry.isOutOfFuel) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color(0xE6B71C1C),
                    modifier = Modifier
                        .border(1.5.dp, MarigoldBright, RoundedCornerShape(12.dp))
                        .testTag("low_fuel_warning")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.LocalGasStation,
                            contentDescription = "Low fuel warning",
                            tint = MarigoldBright,
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = "LOW FUEL (${telemetry.fuelPct}%) — FIND PETROL PUMP",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold
                            ),
                            color = CreamText
                        )
                    }
                }
            }

            // Approaching Toll Plaza alert
            if (!telemetry.tollPaid && telemetry.tollDistM in -8..165) {
                val stoppedLabel = if (telemetry.inTollZone) {
                    "TOLL BOOTH — BRAKE & STOP TO PAY"
                } else {
                    "TOLL PLAZA • ${telemetry.tollDistM}m — SLOW DOWN"
                }
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color(0xE60D47A1),
                    modifier = Modifier
                        .border(1.5.dp, MarigoldBright, RoundedCornerShape(12.dp))
                        .testTag("toll_approach_banner")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.ReceiptLong,
                            contentDescription = "Toll plaza ahead",
                            tint = MarigoldBright,
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = stoppedLabel,
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold
                            ),
                            color = CreamText
                        )
                    }
                }
            }

            // Approaching Petrol Pump alert
            if (telemetry.pumpDistM in -8..155 && !uiState.refuelModalOpen) {
                val pumpLabel = if (telemetry.inPumpZone) {
                    "AT PETROL PUMP — STOP TO REFUEL"
                } else {
                    "PETROL PUMP • ${telemetry.pumpDistM}m — PULL LEFT"
                }
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color(0xE6E65100),
                    modifier = Modifier
                        .border(1.5.dp, CreamText, RoundedCornerShape(12.dp))
                        .testTag("pump_approach_banner")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.LocalGasStation,
                            contentDescription = "Petrol pump ahead",
                            tint = CreamText,
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = pumpLabel,
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold
                            ),
                            color = CreamText
                        )
                    }
                }
            }

            // Status / violation / damage alert toast
            uiState.statusBanner?.let { banner ->
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color(0xE6261414),
                    modifier = Modifier
                        .border(1.5.dp, RedlineAlert, RoundedCornerShape(12.dp))
                        .testTag("mission_status_banner")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Warning,
                            contentDescription = null,
                            tint = MarigoldBright,
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = banner,
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            ),
                            color = CreamText
                        )
                    }
                }
            }
        }

        // Toll Paid / Toll Violation Popup Card
        uiState.tollPopup?.let { popup ->
            Surface(
                modifier = Modifier
                    .align(Alignment.Center)
                    .zIndex(12f)
                    .clickable(onClick = onDismissTollPopup)
                    .border(
                        width = 2.dp,
                        color = if (popup.isViolation) RedlineAlert else MarigoldBright,
                        shape = RoundedCornerShape(18.dp)
                    )
                    .testTag("toll_receipt_popup"),
                shape = RoundedCornerShape(18.dp),
                color = if (popup.isViolation) Color(0xF0B71C1C) else Color(0xF00D47A1)
            ) {
                Column(
                    modifier = Modifier.padding(horizontal = 22.dp, vertical = 14.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = if (popup.isViolation) "TOLL VIOLATION FINE" else "TOLL PAID • BARRIER OPEN",
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold
                        ),
                        color = MarigoldBright
                    )
                    Text(
                        text = "-Rs ${popup.amountRs}",
                        style = MaterialTheme.typography.headlineSmall.copy(
                            fontSize = 28.sp,
                            fontWeight = FontWeight.ExtraBold
                        ),
                        color = CreamText
                    )
                    Text(
                        text = popup.label,
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                        color = CreamText.copy(alpha = 0.9f)
                    )
                }
            }
        }

        // Horn Banner toast when blowing the Indian air horn!
        if (uiState.hornActive) {
            Surface(
                modifier = Modifier
                    .align(Alignment.Center)
                    .zIndex(9f)
                    .border(2.dp, MarigoldBright, RoundedCornerShape(24.dp)),
                shape = RoundedCornerShape(24.dp),
                color = Color(0xD9C62828)
            ) {
                Text(
                    text = "HORN OK PLEASE!",
                    style = MaterialTheme.typography.headlineSmall.copy(fontSize = 18.sp),
                    color = MarigoldBright,
                    modifier = Modifier.padding(horizontal = 18.dp, vertical = 8.dp)
                )
            }
        }

        // --- BOTTOM TOUCH CONTROLS: Steering Wheel (Left) | Gear + Brake + Gas (Right) ---
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.BottomCenter)
                .zIndex(10f)
                .windowInsetsPadding(
                    WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom + WindowInsetsSides.Horizontal)
                )
                .padding(horizontal = 14.dp, vertical = 14.dp)
        ) {
            Column(
                modifier = Modifier.align(Alignment.BottomStart),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (uiState.tiltEnabled) {
                    Text(
                        text = "TILT PHONE TO STEER",
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp),
                        color = MarigoldBright
                    )
                }
                SteeringWheelControl(
                    steerInput = uiState.steerInput,
                    tiltEnabled = uiState.tiltEnabled,
                    onSteerChange = onSteerChange,
                    onHornTap = onHorn,
                    wheelSize = wheelSize
                )
            }

            Column(
                modifier = Modifier.align(Alignment.BottomEnd),
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                GearShifterControl(
                    gearLabel = telemetry.gearLabel,
                    onShiftDown = onShiftDown,
                    onShiftUp = onShiftUp
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.Bottom
                ) {
                    DrivePedal(
                        label = stringResource(R.string.label_brake),
                        accentColor = Color(0xFFD62828),
                        isBrake = true,
                        testTag = "brake_pedal",
                        onPressChange = { pressed -> onBrakeChange(if (pressed) 1f else 0f) },
                        modifier = Modifier
                            .width(pedalWidth)
                            .height(pedalHeight * 0.84f)
                    )
                    DrivePedal(
                        label = stringResource(R.string.label_accel),
                        accentColor = Color(0xFF1B9E5A),
                        isBrake = false,
                        testTag = "accel_pedal",
                        onPressChange = { pressed -> onThrottleChange(if (pressed) 1f else 0f) },
                        modifier = Modifier
                            .width(pedalWidth)
                            .height(pedalHeight)
                    )
                }
            }
        }

        // Petrol Pump Refuel Screen Dialog (auto-opens when stopped inside pump bay)
        if (uiState.refuelModalOpen) {
            val tankCapacity = uiState.upgrades.tankCapacityLiters
            val missingLiters = (tankCapacity - telemetry.fuelLiters).coerceAtLeast(0f)
            val cost25 = (25f.coerceAtMost(missingLiters) * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt()
            val cost60 = (60f.coerceAtMost(missingLiters) * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt()
            val costFull = (missingLiters * MissionCatalog.FUEL_PRICE_PER_LITER).roundToInt()
            AlertDialog(
                onDismissRequest = onCloseRefuelModal,
                containerColor = Color(0xF5141922),
                icon = {
                    Icon(
                        imageVector = Icons.Rounded.LocalGasStation,
                        contentDescription = "Petrol Pump",
                        tint = MarigoldBright,
                        modifier = Modifier.size(34.dp)
                    )
                },
                title = {
                    Text(
                        text = "PETROL & DIESEL PUMP",
                        color = MarigoldBright,
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold)
                    )
                },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = "Tank: ${telemetry.fuelPct}% (%.0f / %.0f L)".format(
                                telemetry.fuelLiters,
                                tankCapacity
                            ),
                            color = CreamText,
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Text(
                            text = "Rate: Rs ${MissionCatalog.FUEL_PRICE_PER_LITER}/L  •  Wallet: ${formatRs(uiState.moneyRs)}",
                            color = MarigoldGold,
                            style = MaterialTheme.typography.labelLarge
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = { onRefuelLiters(25f) },
                                enabled = missingLiters >= 1f,
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("pump_refuel_25"),
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1565C0))
                            ) {
                                Text("+25L\nRs $cost25", fontSize = 11.sp, color = CreamText)
                            }
                            Button(
                                onClick = { onRefuelLiters(60f) },
                                enabled = missingLiters >= 1f,
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("pump_refuel_60"),
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFE65100))
                            ) {
                                Text("+60L\nRs $cost60", fontSize = 11.sp, color = CreamText)
                            }
                        }
                        Button(
                            onClick = { onRefuelLiters(missingLiters) },
                            enabled = missingLiters >= 1f,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp)
                                .testTag("pump_refuel_full"),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MarigoldGold,
                                contentColor = AsphaltBg
                            )
                        ) {
                            Text(
                                text = if (missingLiters < 1f) "TANK FULL" else "FILL FULL TANK (Rs $costFull)",
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }
                },
                confirmButton = {
                    TextButton(
                        onClick = onCloseRefuelModal,
                        modifier = Modifier.testTag("pump_close_button")
                    ) {
                        Text("DRIVE ON", color = MarigoldBright, fontWeight = FontWeight.Bold)
                    }
                }
            )
        }

        // Out of fuel modal (only for free drive; active deliveries fail to ResultScreen with penalty)
        if (telemetry.isOutOfFuel && mission == null) {
            AlertDialog(
                onDismissRequest = {},
                icon = {
                    Icon(
                        imageVector = Icons.Rounded.LocalGasStation,
                        contentDescription = null,
                        tint = RedlineAlert,
                        modifier = Modifier.size(32.dp)
                    )
                },
                title = { Text(text = stringResource(R.string.out_of_fuel_title)) },
                text = { Text(text = stringResource(R.string.out_of_fuel_desc)) },
                confirmButton = {
                    Button(
                        onClick = onRefuel,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MarigoldGold,
                            contentColor = AsphaltBg
                        )
                    ) {
                        Text(text = stringResource(R.string.btn_refuel))
                    }
                },
                dismissButton = {
                    TextButton(onClick = onRestart) {
                        Text(text = stringResource(R.string.btn_restart), color = CreamText)
                    }
                }
            )
        }
    }
}

@Composable
private fun HudIconChip(
    icon: ImageVector,
    label: String,
    active: Boolean,
    testTag: String,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .height(48.dp)
            .border(
                width = if (active) 1.5.dp else 1.dp,
                color = if (active) MarigoldBright else GlassStroke,
                shape = RoundedCornerShape(14.dp)
            )
            .clickable(onClick = onClick)
            .testTag(testTag),
        shape = RoundedCornerShape(14.dp),
        color = if (active) Color(0xD9332608) else GlassScrim
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = if (active) MarigoldBright else CreamText,
                modifier = Modifier.size(18.dp)
            )
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge.copy(
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                ),
                color = if (active) MarigoldBright else CreamText
            )
        }
    }
}
