package com.example

import android.os.Bundle
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.R
import com.example.game.GameScreenMode
import com.example.game.GameViewModel
import com.example.game.TruckGameWebView
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import com.example.ui.components.GraphicsDebugOverlay
import com.example.ui.components.GraphicsSettingsDialog
import com.example.ui.screens.DrivingScreen
import com.example.ui.screens.GarageScreen
import com.example.ui.screens.JobsScreen
import com.example.ui.screens.ResultScreen
import com.example.ui.screens.ShopScreen
import com.example.ui.screens.StatsScreen
import com.example.ui.theme.AsphaltBg
import com.example.ui.theme.CreamText
import com.example.ui.theme.HighwayRajaTheme
import com.example.ui.theme.MarigoldGold
import com.example.ui.theme.RedlineAlert

class MainActivity : ComponentActivity() {
    private val gameViewModel: GameViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            HighwayRajaTheme {
                HighwayRajaApp(viewModel = gameViewModel)
            }
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (gameViewModel.uiState.value.screenMode == GameScreenMode.DRIVING) {
            when (keyCode) {
                KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_W -> {
                    gameViewModel.setThrottle(1f)
                    return true
                }
                KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_S -> {
                    gameViewModel.setBrake(1f)
                    return true
                }
                KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_A -> {
                    gameViewModel.setWheelSteer(-1f)
                    return true
                }
                KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_D -> {
                    gameViewModel.setWheelSteer(1f)
                    return true
                }
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onKeyUp(keyCode: Int, event: KeyEvent?): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_W -> {
                gameViewModel.setThrottle(0f)
                return true
            }
            KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_S -> {
                gameViewModel.setBrake(0f)
                return true
            }
            KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_A,
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_D -> {
                gameViewModel.setWheelSteer(0f)
                return true
            }
        }
        return super.onKeyUp(keyCode, event)
    }
}

@Composable
fun HighwayRajaApp(
    viewModel: GameViewModel = viewModel()
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val haptic = LocalHapticFeedback.current

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(AsphaltBg)
    ) {
        // Persistent hardware-accelerated Three.js 3D viewport underneath both screens
        TruckGameWebView(
            viewModel = viewModel,
            onBumpHaptic = { haptic.performHapticFeedback(HapticFeedbackType.LongPress) },
            modifier = Modifier.fillMaxSize()
        )

        if (uiState.webglError != null) {
            Column(
                modifier = Modifier
                    .align(Alignment.Center)
                    .padding(32.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = stringResource(R.string.webgl_error_title),
                    style = MaterialTheme.typography.headlineSmall,
                    color = MarigoldGold
                )
                Text(
                    text = uiState.webglError ?: stringResource(R.string.webgl_error_desc),
                    style = MaterialTheme.typography.bodyMedium,
                    color = CreamText,
                    textAlign = TextAlign.Center
                )
            }
        } else {
            if (!uiState.isWebReady) {
                CircularProgressIndicator(
                    color = MarigoldGold,
                    modifier = Modifier.align(Alignment.Center)
                )
            }

            when (uiState.screenMode) {
                GameScreenMode.GARAGE -> GarageScreen(
                    uiState = uiState,
                    onSelectTheme = { theme ->
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.selectTheme(theme)
                    },
                    onOpenShop = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.openShopScreen()
                    },
                    onOpenStats = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.openStatsScreen()
                    },
                    onOpenJobs = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.openJobsScreen()
                    },
                    onOpenGraphicsSettings = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.openGraphicsSettings()
                    },
                    onDriveClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        viewModel.enterDriving()
                    }
                )

                GameScreenMode.SHOP -> ShopScreen(
                    uiState = uiState,
                    onBack = { viewModel.enterGarage() },
                    onBuyUpgrade = { type ->
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        viewModel.buyUpgrade(type)
                    },
                    onPreviewCosmetic = { type ->
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.previewCosmetic(type)
                    },
                    onBuyOrToggleCosmetic = { type ->
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        viewModel.buyOrToggleCosmetic(type)
                    }
                )

                GameScreenMode.STATS -> StatsScreen(
                    uiState = uiState,
                    onBack = { viewModel.enterGarage() }
                )

                GameScreenMode.JOBS -> JobsScreen(
                    uiState = uiState,
                    onBack = { viewModel.enterGarage() },
                    onRefreshJobs = { viewModel.refreshJobs() },
                    onRefuel = { viewModel.refuelPaid() },
                    onAcceptJob = { job ->
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        viewModel.acceptJob(job)
                    }
                )

                GameScreenMode.RESULT -> uiState.deliveryResult?.let { result ->
                    ResultScreen(
                        result = result,
                        onMoreJobs = { viewModel.openJobsScreen() },
                        onGarage = { viewModel.enterGarage() }
                    )
                }

                GameScreenMode.DRIVING -> DrivingScreen(
                    uiState = uiState,
                    onBackToGarage = { viewModel.enterGarage() },
                    onToggleCamera = { viewModel.toggleCameraMode() },
                    onToggleTilt = { viewModel.toggleTiltSteering() },
                    onCycleHeadlights = { viewModel.cycleHeadlights() },
                    onCycleTimeOfDay = { viewModel.cycleTimeOfDay() },
                    onHorn = {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        viewModel.triggerHorn()
                    },
                    onSteerChange = { viewModel.setWheelSteer(it) },
                    onThrottleChange = { viewModel.setThrottle(it) },
                    onBrakeChange = { viewModel.setBrake(it) },
                    onShiftDown = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.shiftGear(-1)
                    },
                    onShiftUp = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        viewModel.shiftGear(1)
                    },
                    onRefuel = { viewModel.refuel() },
                    onRefuelLiters = { liters -> viewModel.refuelLiters(liters) },
                    onCloseRefuelModal = { viewModel.closeRefuelModal() },
                    onCycleWeather = { viewModel.cycleWeather() },
                    onDismissTollPopup = { viewModel.dismissTollPopup() },
                    onOpenGraphicsSettings = { viewModel.openGraphicsSettings() },
                    onRestart = { viewModel.restartRun() }
                )
            }

            // WebGL Context-Lost status banner (non-blocking until restored)
            if (uiState.webglContextLostMessage != null) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = RedlineAlert.copy(alpha = 0.92f),
                    modifier = Modifier
                        .align(Alignment.Center)
                        .padding(horizontal = 24.dp)
                ) {
                    Text(
                        text = uiState.webglContextLostMessage ?: "",
                        color = CreamText,
                        style = MaterialTheme.typography.labelLarge,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                    )
                }
            }

            // Toggleable Phase A Debug Overlay (FPS, draw calls, triangles, texture count)
            if (uiState.debugOverlayEnabled) {
                GraphicsDebugOverlay(
                    stats = uiState.graphicsStats,
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .windowInsetsPadding(WindowInsets.safeDrawing)
                        .padding(
                            start = 12.dp,
                            top = if (uiState.screenMode == GameScreenMode.DRIVING) 206.dp else 12.dp
                        )
                )
            }

            // Graphics Settings Dialog (Auto Quality, Balanced/High/Ultra override, Dynamic Res, Debug Overlay)
            if (uiState.graphicsSettingsOpen) {
                GraphicsSettingsDialog(
                    uiState = uiState,
                    onDismiss = { viewModel.closeGraphicsSettings() },
                    onSetAutoMode = { auto -> viewModel.setGraphicsAutoMode(auto) },
                    onSelectTier = { tier -> viewModel.selectGraphicsTier(tier) },
                    onToggleDynamicRes = { enabled -> viewModel.setDynamicResEnabled(enabled) },
                    onToggleSsao = { enabled -> viewModel.setSsaoEnabled(enabled) },
                    onToggleMotionBlur = { enabled -> viewModel.setMotionBlurEnabled(enabled) },
                    onToggleDebugOverlay = { enabled -> viewModel.setDebugOverlayEnabled(enabled) }
                )
            }
        }
    }
}
