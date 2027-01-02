package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.LocalGasStation
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.game.GameTelemetry
import com.example.ui.theme.CockpitSurface
import com.example.ui.theme.CockpitSurfaceHigh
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
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun SpeedRpmCluster(
    telemetry: GameTelemetry,
    compact: Boolean,
    modifier: Modifier = Modifier
) {
    val speedSize = if (compact) 78.dp else 94.dp
    val rpmFraction = (telemetry.rpm.toFloat() / telemetry.maxRpm.coerceAtLeast(1)).coerceIn(0f, 1f)
    val speedFraction = (telemetry.speedKmh.toFloat() / 100f).coerceIn(0f, 1f)

    Surface(
        modifier = modifier
            .border(1.dp, GlassStroke, RoundedCornerShape(18.dp)),
        shape = RoundedCornerShape(18.dp),
        color = GlassScrim
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            // Analog Speedometer + RPM dual-arc dial
            Box(
                modifier = Modifier.size(speedSize),
                contentAlignment = Alignment.Center
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val strokeW = size.minDimension * 0.085f
                    val inset = strokeW * 0.8f
                    val arcSize = Size(size.width - inset * 2, size.height - inset * 2)
                    val topLeft = Offset(inset, inset)

                    // Outer track
                    drawArc(
                        color = Color(0xFF2B313E),
                        startAngle = 135f,
                        sweepAngle = 270f,
                        useCenter = false,
                        topLeft = topLeft,
                        size = arcSize,
                        style = Stroke(width = strokeW, cap = StrokeCap.Round)
                    )
                    // Speed arc (marigold -> vermilion)
                    drawArc(
                        brush = Brush.sweepGradient(
                            colors = listOf(PeacockEmerald, MarigoldGold, VermilionPrimary)
                        ),
                        startAngle = 135f,
                        sweepAngle = 270f * speedFraction,
                        useCenter = false,
                        topLeft = topLeft,
                        size = arcSize,
                        style = Stroke(width = strokeW, cap = StrokeCap.Round)
                    )

                    // Inner RPM arc
                    val innerInset = inset + strokeW * 1.45f
                    val innerSize = Size(size.width - innerInset * 2, size.height - innerInset * 2)
                    drawArc(
                        color = Color(0xFF232833),
                        startAngle = 135f,
                        sweepAngle = 270f,
                        useCenter = false,
                        topLeft = Offset(innerInset, innerInset),
                        size = innerSize,
                        style = Stroke(width = strokeW * 0.55f, cap = StrokeCap.Round)
                    )
                    drawArc(
                        color = if (rpmFraction > 0.82f) RedlineAlert else GaugeGreen,
                        startAngle = 135f,
                        sweepAngle = 270f * rpmFraction,
                        useCenter = false,
                        topLeft = Offset(innerInset, innerInset),
                        size = innerSize,
                        style = Stroke(width = strokeW * 0.55f, cap = StrokeCap.Round)
                    )

                    // Crisp needle
                    val needleAngleDeg = 135f + 270f * speedFraction
                    val rad = Math.toRadians(needleAngleDeg.toDouble())
                    val center = Offset(size.width / 2f, size.height / 2f)
                    val tip = Offset(
                        center.x + (size.minDimension * 0.34f * cos(rad)).toFloat(),
                        center.y + (size.minDimension * 0.34f * sin(rad)).toFloat()
                    )
                    drawLine(
                        color = MarigoldBright,
                        start = center,
                        end = tip,
                        strokeWidth = 3f,
                        cap = StrokeCap.Round
                    )
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = telemetry.speedKmh.toString(),
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontSize = if (compact) 21.sp else 26.sp,
                            fontWeight = FontWeight.ExtraBold
                        ),
                        color = CreamText
                    )
                    Text(
                        text = stringResource(R.string.label_speed_unit),
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 8.sp),
                        color = MarigoldBright
                    )
                }
            }

            // Right readout column: RPM, Gear, Slope & Fuel
            Column(
                verticalArrangement = Arrangement.spacedBy(4.dp),
                modifier = Modifier.width(if (compact) 74.dp else 90.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${telemetry.rpm}",
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 13.sp),
                        color = if (rpmFraction > 0.82f) RedlineAlert else GaugeGreen
                    )
                    Text(
                        text = stringResource(R.string.label_rpm),
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 9.sp),
                        color = MutedText
                    )
                }
                if (telemetry.gear in 1..5 &&
                    telemetry.throttle >= 0.45f &&
                    telemetry.rpm >= telemetry.maxRpm * 0.94f
                ) {
                    Text(
                        text = "SHIFT UP  ↑",
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontSize = 9.sp,
                            fontWeight = FontWeight.ExtraBold
                        ),
                        color = MarigoldBright
                    )
                }

                // Fuel bar
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.LocalGasStation,
                        contentDescription = stringResource(R.string.label_fuel),
                        tint = if (telemetry.fuelPct < 20) RedlineAlert else MarigoldGold,
                        modifier = Modifier.size(14.dp)
                    )
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(7.dp)
                            .clip(RoundedCornerShape(4.dp))
                            .background(Color(0xFF2B313E))
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth((telemetry.fuelPct / 100f).coerceIn(0f, 1f))
                                .height(7.dp)
                                .background(
                                    when {
                                        telemetry.fuelPct < 20 -> RedlineAlert
                                        telemetry.fuelPct < 45 -> MarigoldGold
                                        else -> GaugeGreen
                                    }
                                )
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "%.1f KM".format(telemetry.distanceKm),
                        style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp),
                        color = CreamText
                    )
                    val slopeArrow = when {
                        telemetry.slopeDeg > 1 -> "▲${telemetry.slopeDeg}°"
                        telemetry.slopeDeg < -1 -> "▼${-telemetry.slopeDeg}°"
                        else -> "—"
                    }
                    Text(
                        text = slopeArrow,
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                        color = MarigoldBright
                    )
                }
            }
        }
    }
}

@Composable
fun HighwayMiniMap(
    points: List<Float>,
    modifier: Modifier = Modifier,
    mapSize: Dp = 74.dp,
    hasDestination: Boolean = false,
    destProgress: Float = 0f,
    destBearingDeg: Float = 0f,
    isLowFuel: Boolean = false,
    pumpDistM: Int = 999,
    tollDistM: Int = 999
) {
    val ringColor = when {
        isLowFuel -> RedlineAlert
        hasDestination -> PeacockEmerald
        else -> GlassStroke
    }
    Surface(
        modifier = modifier
            .size(mapSize)
            .border(
                width = if (isLowFuel) 2.2.dp else 1.5.dp,
                color = ringColor,
                shape = CircleShape
            ),
        shape = CircleShape,
        color = GlassScrim
    ) {
        Canvas(modifier = Modifier.fillMaxSize().padding(8.dp)) {
            val w = size.width
            val h = size.height
            val cx = w / 2f
            val cy = h / 2f
            val baseY = h * 0.82f

            // Subtle radar rings
            drawCircle(
                color = if (isLowFuel) Color(0x55FF3B30) else Color(0x33FFD54F),
                radius = w * 0.34f,
                center = Offset(cx, cy),
                style = Stroke(width = 1f)
            )

            // Upcoming highway spline path
            var tipX = cx
            var tipY = h * 0.22f
            if (points.size >= 4) {
                val scale = w / 115f
                val path = Path()
                var started = false
                for (i in 0 until points.size - 1 step 2) {
                    val rx = points[i]
                    val rz = points[i + 1] // negative is forward
                    val px = cx + rx * scale
                    val py = baseY + rz * scale * 0.42f
                    if (!started) {
                        path.moveTo(px, py)
                        started = true
                    } else {
                        path.lineTo(px, py)
                    }
                    tipX = px
                    tipY = py
                }
                drawPath(
                    path = path,
                    color = Color(0xFF8A94A6),
                    style = Stroke(width = 7f, cap = StrokeCap.Round)
                )
                drawPath(
                    path = path,
                    color = MarigoldBright,
                    style = Stroke(width = 1.6f, cap = StrokeCap.Round)
                )

                // Helper to sample point along upcoming mini-map path (0..1 fraction of 224m window)
                fun sampleRoadPoint(frac: Float): Offset {
                    val count = points.size / 2
                    val idx = ((frac.coerceIn(0f, 1f)) * (count - 1)).toInt().coerceIn(0, count - 1)
                    val px = cx + points[idx * 2] * scale
                    val py = baseY + points[idx * 2 + 1] * scale * 0.42f
                    return Offset(px.coerceIn(w * 0.16f, w * 0.84f), py.coerceIn(h * 0.18f, baseY - 6f))
                }

                // Upcoming toll plaza bar marker (blue/gold gate)
                if (tollDistM in 1..224) {
                    val pt = sampleRoadPoint(tollDistM / 224f)
                    drawLine(
                        color = Color(0xFF42A5F5),
                        start = Offset(pt.x - 7f, pt.y),
                        end = Offset(pt.x + 7f, pt.y),
                        strokeWidth = 3.2f,
                        cap = StrokeCap.Round
                    )
                    drawCircle(color = MarigoldBright, radius = 2.2f, center = pt)
                }

                // Upcoming petrol pump marker (glowing amber/orange fuel dot on left shoulder)
                if (pumpDistM in 1..224) {
                    val pt = sampleRoadPoint(pumpDistM / 224f)
                    val pumpPt = Offset((pt.x - 7f).coerceAtLeast(w * 0.14f), pt.y)
                    drawCircle(color = Color(0xFFFF6F00), radius = 4.6f, center = pumpPt)
                    drawCircle(color = CreamText, radius = 4.6f, center = pumpPt, style = Stroke(width = 1.2f))
                }
            }

            // Destination flag & bearing arrow when on a delivery mission
            if (hasDestination) {
                val clampedProgress = destProgress.coerceIn(0f, 1f)
                val flagBaseX = (cx + (tipX - cx) * (1f - clampedProgress * 0.35f)).coerceIn(w * 0.2f, w * 0.8f)
                val flagBaseY = (baseY + (tipY - baseY) * (1f - clampedProgress * 0.68f)).coerceIn(h * 0.24f, baseY - 12f)

                // Flag pole
                drawLine(
                    color = CreamText,
                    start = Offset(flagBaseX, flagBaseY),
                    end = Offset(flagBaseX, flagBaseY - 14f),
                    strokeWidth = 2.2f,
                    cap = StrokeCap.Round
                )
                // Emerald/marigold checkered-style pennant
                val flagPath = Path().apply {
                    moveTo(flagBaseX, flagBaseY - 14f)
                    lineTo(flagBaseX + 10f, flagBaseY - 10f)
                    lineTo(flagBaseX, flagBaseY - 6f)
                    close()
                }
                drawPath(path = flagPath, color = PeacockEmerald)
                drawPath(path = flagPath, color = MarigoldBright, style = Stroke(width = 1.2f))

                // Rotating direction arrow along outer ring pointing toward destination
                rotate(degrees = destBearingDeg, pivot = Offset(cx, cy)) {
                    val arrow = Path().apply {
                        moveTo(cx, 1f)
                        lineTo(cx - 5f, 9f)
                        lineTo(cx, 7f)
                        lineTo(cx + 5f, 9f)
                        close()
                    }
                    drawPath(path = arrow, color = MarigoldBright)
                }
            }

            // Low-fuel alert indicator dot in bottom-right of mini-map
            if (isLowFuel) {
                drawCircle(color = RedlineAlert, radius = 5.2f, center = Offset(w * 0.82f, h * 0.78f))
                drawCircle(color = CreamText, radius = 5.2f, center = Offset(w * 0.82f, h * 0.78f), style = Stroke(width = 1.2f))
            }

            // Player truck chevron
            val chevron = Path().apply {
                moveTo(cx, baseY - 7f)
                lineTo(cx - 5.5f, baseY + 5f)
                lineTo(cx, baseY + 2f)
                lineTo(cx + 5.5f, baseY + 5f)
                close()
            }
            drawPath(path = chevron, color = VermilionPrimary)
            drawPath(path = chevron, color = CreamText, style = Stroke(width = 1.2f))
        }
    }
}

@Composable
fun SteeringWheelControl(
    steerInput: Float,
    tiltEnabled: Boolean,
    onSteerChange: (Float) -> Unit,
    onHornTap: () -> Unit,
    modifier: Modifier = Modifier,
    wheelSize: Dp = 136.dp
) {
    var activeAngle by remember { mutableFloatStateOf(0f) }
    val displayDeg = if (tiltEnabled) steerInput * 75f else activeAngle

    Box(
        modifier = modifier
            .size(wheelSize)
            .testTag("steering_wheel")
            .semantics { contentDescription = "Steering wheel control" }
            .pointerInput(tiltEnabled) {
                if (tiltEnabled) return@pointerInput
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false)
                    val pointerId = down.id
                    val center = Offset(size.width / 2f, size.height / 2f)
                    var lastTouchAngle = Math.toDegrees(
                        atan2(down.position.y - center.y, down.position.x - center.x).toDouble()
                    ).toFloat()
                    try {
                        while (true) {
                            val event = awaitPointerEvent()
                            val ptr = event.changes.firstOrNull { it.id == pointerId } ?: break
                            if (!ptr.pressed) break
                            val cur = Math.toDegrees(
                                atan2(ptr.position.y - center.y, ptr.position.x - center.x).toDouble()
                            ).toFloat()
                            var delta = cur - lastTouchAngle
                            if (delta > 180f) delta -= 360f
                            if (delta < -180f) delta += 360f
                            lastTouchAngle = cur
                            activeAngle = (activeAngle + delta).coerceIn(-110f, 110f)
                            onSteerChange((activeAngle / 95f).coerceIn(-1f, 1f))
                            ptr.consume()
                        }
                    } finally {
                        activeAngle = 0f
                        onSteerChange(0f)
                    }
                }
            },
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val r = size.minDimension * 0.43f
            val center = Offset(size.width / 2f, size.height / 2f)
            rotate(degrees = displayDeg, pivot = center) {
                // Dark rubber rim
                drawCircle(
                    color = Color(0xCC181B22),
                    radius = r,
                    center = center,
                    style = Stroke(width = size.minDimension * 0.125f)
                )
                // Indian truck-art marigold & red ribbon wrap accents
                drawArc(
                    color = MarigoldGold,
                    startAngle = -115f,
                    sweepAngle = 50f,
                    useCenter = false,
                    topLeft = Offset(center.x - r, center.y - r),
                    size = Size(r * 2, r * 2),
                    style = Stroke(width = size.minDimension * 0.10f, cap = StrokeCap.Round)
                )
                drawArc(
                    color = VermilionPrimary,
                    startAngle = 155f,
                    sweepAngle = 35f,
                    useCenter = false,
                    topLeft = Offset(center.x - r, center.y - r),
                    size = Size(r * 2, r * 2),
                    style = Stroke(width = size.minDimension * 0.08f, cap = StrokeCap.Round)
                )
                drawArc(
                    color = VermilionPrimary,
                    startAngle = -10f,
                    sweepAngle = 35f,
                    useCenter = false,
                    topLeft = Offset(center.x - r, center.y - r),
                    size = Size(r * 2, r * 2),
                    style = Stroke(width = size.minDimension * 0.08f, cap = StrokeCap.Round)
                )
                // 3 spokes
                listOf(180f, 0f, 90f).forEach { ang ->
                    val rad = Math.toRadians(ang.toDouble())
                    drawLine(
                        color = Color(0xFF394150),
                        start = center,
                        end = Offset(
                            center.x + (r * cos(rad)).toFloat(),
                            center.y + (r * sin(rad)).toFloat()
                        ),
                        strokeWidth = size.minDimension * 0.08f,
                        cap = StrokeCap.Round
                    )
                }
            }
        }

        // Center Horn Pad (tappable!)
        Surface(
            modifier = Modifier
                .size(50.dp)
                .clip(CircleShape)
                .border(2.dp, MarigoldGold, CircleShape)
                .clickable(onClick = onHornTap)
                .testTag("horn_wheel_button"),
            shape = CircleShape,
            color = VermilionPrimary
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Rounded.VolumeUp,
                    contentDescription = stringResource(R.string.btn_horn),
                    tint = CreamText,
                    modifier = Modifier.size(22.dp)
                )
            }
        }
    }
}

@Composable
fun DrivePedal(
    label: String,
    accentColor: Color,
    isBrake: Boolean,
    testTag: String,
    onPressChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier
) {
    var pressed by remember { mutableStateOf(false) }

    val baseBrush = if (pressed) {
        Brush.verticalGradient(
            listOf(
                accentColor.copy(alpha = 0.98f),
                accentColor.copy(alpha = 0.85f)
            )
        )
    } else {
        Brush.verticalGradient(
            listOf(
                accentColor.copy(alpha = 0.78f),
                Color(0xE6141922)
            )
        )
    }

    Box(
        modifier = modifier
            .testTag(testTag)
            .semantics { contentDescription = label }
            .clip(RoundedCornerShape(18.dp))
            .background(baseBrush)
            .border(
                width = if (pressed) 3.dp else 2.dp,
                color = if (pressed) MarigoldBright else CreamText.copy(alpha = 0.85f),
                shape = RoundedCornerShape(18.dp)
            )
            .pointerInput(Unit) {
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false)
                    val pointerId = down.id
                    down.consume()
                    pressed = true
                    onPressChange(true)
                    try {
                        while (true) {
                            val event = awaitPointerEvent()
                            val ptr = event.changes.firstOrNull { it.id == pointerId } ?: break
                            if (!ptr.pressed) {
                                ptr.consume()
                                break
                            }
                            ptr.consume()
                        }
                    } finally {
                        pressed = false
                        onPressChange(false)
                    }
                }
            },
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(if (isBrake) 4.dp else 5.dp),
            modifier = Modifier.padding(horizontal = 6.dp, vertical = 6.dp)
        ) {
            val gripBars = if (isBrake) 3 else 4
            repeat(gripBars) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(0.68f)
                        .height(4.dp)
                        .clip(RoundedCornerShape(3.dp))
                        .background(if (pressed) CreamText else CreamText.copy(alpha = 0.82f))
                )
            }
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = if (isBrake) label else "▲ $label",
                style = MaterialTheme.typography.titleMedium.copy(
                    fontSize = 15.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 0.8.sp
                ),
                color = CreamText,
                maxLines = 1
            )
            Text(
                text = if (pressed) "ON" else if (isBrake) "STOP" else "ACCEL",
                style = MaterialTheme.typography.labelSmall.copy(
                    fontSize = 9.sp,
                    fontWeight = FontWeight.Bold
                ),
                color = if (pressed) MarigoldBright else CreamText.copy(alpha = 0.9f),
                maxLines = 1
            )
        }
    }
}

@Composable
fun GearShifterControl(
    gearLabel: String,
    onShiftDown: () -> Unit,
    onShiftUp: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .border(1.5.dp, GlassStroke, RoundedCornerShape(28.dp)),
        shape = RoundedCornerShape(28.dp),
        color = GlassScrim
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)
        ) {
            IconButton(
                onClick = onShiftDown,
                modifier = Modifier.testTag("gear_down_button")
            ) {
                Icon(
                    imageVector = Icons.Rounded.Remove,
                    contentDescription = stringResource(R.string.btn_gear_down),
                    tint = CreamText,
                    modifier = Modifier.size(22.dp)
                )
            }
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.padding(horizontal = 4.dp)
            ) {
                Text(
                    text = stringResource(R.string.label_gear),
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 8.sp),
                    color = MutedText
                )
                Text(
                    text = gearLabel,
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontSize = 20.sp,
                        fontWeight = FontWeight.ExtraBold
                    ),
                    color = MarigoldBright
                )
            }
            IconButton(
                onClick = onShiftUp,
                modifier = Modifier.testTag("gear_up_button")
            ) {
                Icon(
                    imageVector = Icons.Rounded.Add,
                    contentDescription = stringResource(R.string.btn_gear_up),
                    tint = MarigoldBright,
                    modifier = Modifier.size(22.dp)
                )
            }
        }
    }
}
