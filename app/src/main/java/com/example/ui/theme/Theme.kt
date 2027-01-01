package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val HighwayDarkColorScheme = darkColorScheme(
    primary = MarigoldGold,
    onPrimary = AsphaltBg,
    primaryContainer = VermilionDark,
    onPrimaryContainer = CreamText,
    secondary = PeacockEmerald,
    onSecondary = CreamText,
    secondaryContainer = PeacockDeep,
    onSecondaryContainer = CreamText,
    tertiary = VermilionPrimary,
    onTertiary = CreamText,
    background = AsphaltBg,
    onBackground = CreamText,
    surface = CockpitSurface,
    onSurface = CreamText,
    surfaceVariant = CockpitSurfaceHigh,
    onSurfaceVariant = MutedText,
    error = RedlineAlert,
    onError = CreamText
)

private val HighwayShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(24.dp)
)

@Composable
fun HighwayRajaTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = HighwayDarkColorScheme,
        typography = AppTypography,
        shapes = HighwayShapes,
        content = content
    )
}
