package com.example.game

import android.annotation.SuppressLint
import android.util.Log
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView

private const val TAG = "TruckWebView"

private class TruckJsBridge(
    private val onReadyCallback: () -> Unit,
    private val onTelemetryCallback: (String) -> Unit,
    private val onErrorCallback: (String) -> Unit,
    private val onBumpCallback: () -> Unit,
    private val onRedLightCallback: () -> Unit,
    private val onTollViolationCallback: (Int) -> Unit,
    private val onGraphicsInfoCallback: (String) -> Unit,
    private val onContextStatusCallback: (Boolean, String) -> Unit
) {
    @JavascriptInterface
    fun onReady() = onReadyCallback()

    @JavascriptInterface
    fun onTelemetry(json: String) = onTelemetryCallback(json)

    @JavascriptInterface
    fun onError(message: String) = onErrorCallback(message)

    @JavascriptInterface
    fun onBump() = onBumpCallback()

    @JavascriptInterface
    fun onRedLightViolation() = onRedLightCallback()

    @JavascriptInterface
    fun onTollViolation(tollS: Int) = onTollViolationCallback(tollS)

    @JavascriptInterface
    fun onGraphicsInfo(json: String) = onGraphicsInfoCallback(json)

    @JavascriptInterface
    fun onContextStatus(lost: Boolean, message: String) = onContextStatusCallback(lost, message)
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun TruckGameWebView(
    viewModel: GameViewModel,
    onBumpHaptic: () -> Unit,
    modifier: Modifier = Modifier
) {
    val bridge = remember(viewModel) {
        val mainHandler = android.os.Handler(android.os.Looper.getMainLooper())
        TruckJsBridge(
            onReadyCallback = { viewModel.onWebReady() },
            onTelemetryCallback = { viewModel.onTelemetryJson(it) },
            onErrorCallback = { viewModel.onWebError(it) },
            onBumpCallback = {
                mainHandler.post {
                    onBumpHaptic()
                    viewModel.onCollisionBump()
                }
            },
            onRedLightCallback = {
                mainHandler.post {
                    onBumpHaptic()
                    viewModel.onRedLightViolation()
                }
            },
            onTollViolationCallback = { tollS ->
                mainHandler.post {
                    onBumpHaptic()
                    viewModel.onTollViolation(tollS)
                }
            },
            onGraphicsInfoCallback = { json ->
                viewModel.onGraphicsInfoJson(json)
            },
            onContextStatusCallback = { lost, message ->
                viewModel.onContextStatus(lost, message)
            }
        )
    }

    val webViewRef = remember { arrayOfNulls<WebView>(1) }

    DisposableEffect(viewModel) {
        onDispose {
            viewModel.detachJsExecutor()
            webViewRef[0]?.apply {
                runCatching { evaluateJavascript("window.TruckGame && window.TruckGame.dispose();", null) }
                removeJavascriptInterface("AndroidBridge")
                stopLoading()
                destroy()
            }
            webViewRef[0] = null
        }
    }

    AndroidView(
        modifier = modifier,
        factory = { context ->
            WebView(context).apply {
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
                setBackgroundColor(android.graphics.Color.parseColor("#0F1217"))
                isFocusable = true
                isFocusableInTouchMode = true
                isVerticalScrollBarEnabled = false
                isHorizontalScrollBarEnabled = false
                overScrollMode = android.view.View.OVER_SCROLL_NEVER

                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    allowFileAccess = true
                    allowContentAccess = true
                    cacheMode = WebSettings.LOAD_DEFAULT
                    mediaPlaybackRequiresUserGesture = false
                    useWideViewPort = true
                    loadWithOverviewMode = true
                }

                webChromeClient = object : WebChromeClient() {
                    override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                        if (consoleMessage.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                            Log.e(
                                TAG,
                                "JS error: ${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})"
                            )
                        }
                        return true
                    }
                }

                webViewClient = object : WebViewClient() {
                    override fun onReceivedError(
                        view: WebView,
                        request: WebResourceRequest,
                        error: WebResourceError
                    ) {
                        if (request.isForMainFrame) {
                            viewModel.onWebError("Failed to load 3D view: ${error.description}")
                        }
                    }

                    override fun onRenderProcessGone(
                        view: WebView,
                        detail: RenderProcessGoneDetail
                    ): Boolean {
                        Log.w(TAG, "WebView render process gone (didCrash=${detail.didCrash()})")
                        viewModel.onWebError("3D graphics process restarted. Please reopen the app.")
                        return true
                    }
                }

                addJavascriptInterface(bridge, "AndroidBridge")

                viewModel.attachJsExecutor { js ->
                    post { evaluateJavascript(js, null) }
                }

                webViewRef[0] = this
                loadUrl("file:///android_asset/index.html")
            }
        }
    )
}
