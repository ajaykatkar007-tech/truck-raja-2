package com.example.game

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.hardware.display.DisplayManager
import android.view.Display
import android.view.Surface
import kotlin.math.abs

/**
 * Optional accelerometer tilt-steering controller.
 * Uses DisplayManager for unified rotation-aware axis remapping (API 24-37+).
 */
class TiltSteeringController(
    context: Context,
    private val onSteerChanged: (Float) -> Unit
) : SensorEventListener {

    private val appContext = context.applicationContext
    private val sensorManager = appContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    private val accelerometer = sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    private val displayManager = appContext.getSystemService(DisplayManager::class.java)

    private var smoothedSteer = 0f
    private var isListening = false

    fun hasAccelerometer(): Boolean = accelerometer != null

    fun start() {
        if (isListening || accelerometer == null || sensorManager == null) return
        sensorManager.registerListener(this, accelerometer, SensorManager.SENSOR_DELAY_GAME)
        isListening = true
    }

    fun stop() {
        if (!isListening || sensorManager == null) return
        sensorManager.unregisterListener(this)
        isListening = false
        smoothedSteer = 0f
        onSteerChanged(0f)
    }

    override fun onSensorChanged(event: SensorEvent?) {
        if (event == null || event.sensor.type != Sensor.TYPE_ACCELEROMETER) return
        val ax = event.values[0]
        val ay = event.values[1]
        val rotation = displayManager?.getDisplay(Display.DEFAULT_DISPLAY)?.rotation ?: Surface.ROTATION_0

        val rawTilt = when (rotation) {
            Surface.ROTATION_90 -> ay
            Surface.ROTATION_270 -> -ay
            Surface.ROTATION_180 -> ax
            else -> -ax
        }

        // Gentle deadzone and clamping at ~4.8 m/s² (~30° tilt)
        val normalized = if (abs(rawTilt) < 0.45f) {
            0f
        } else {
            ((rawTilt - if (rawTilt > 0) 0.45f else -0.45f) / 4.6f).coerceIn(-1f, 1f)
        }

        smoothedSteer += (normalized - smoothedSteer) * 0.25f
        onSteerChanged(smoothedSteer)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}
