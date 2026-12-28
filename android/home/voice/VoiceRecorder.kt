package com.indoone.home.voice

import android.content.Context
import android.media.MediaRecorder
import android.os.Build
import java.io.File

/**
 * Records a clip with MediaRecorder, the way the web's voice.js does with MediaRecorder: the whole
 * clip is kept and sent to /api/voice/transcribe, so the speaker's own script comes back.
 *
 * The old SpeechRecognizer path asked the phone's own service, which answered in whatever language
 * and script it preferred and could not be told otherwise.
 */
class VoiceRecorder(private val context: Context) {

    private var recorder: MediaRecorder? = null
    private var file: File? = null

    /** The loudest reading since the last call, 0..1, for the waveform. */
    var level: Float = 0f
        private set

    val isRecording: Boolean
        get() = recorder != null

    fun start(): Boolean {
        stop()

        val target = File(context.cacheDir, "voice-${System.currentTimeMillis()}.m4a")
        val created = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            MediaRecorder(context)
        } else {
            @Suppress("DEPRECATION")
            MediaRecorder()
        }

        return try {
            created.setAudioSource(MediaRecorder.AudioSource.MIC)
            created.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            created.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            created.setAudioEncodingBitRate(64_000)
            created.setAudioSamplingRate(16_000)
            created.setOutputFile(target.absolutePath)
            created.prepare()
            created.start()
            recorder = created
            file = target
            level = 0f
            true
        } catch (error: Exception) {
            runCatching { created.release() }
            runCatching { target.delete() }
            recorder = null
            file = null
            false
        }
    }

    /** Reads the current loudness. Call it on a timer while recording. */
    fun readLevel() {
        val current = recorder ?: return
        val amplitude = runCatching { current.maxAmplitude }.getOrDefault(0)
        level = (amplitude / 32767f).coerceIn(0f, 1f)
    }

    /** Stops and returns the clip's bytes, or null when nothing was recorded. */
    fun stop(): ByteArray? {
        val current = recorder ?: return null
        val target = file

        runCatching { current.stop() }
        runCatching { current.release() }
        recorder = null
        file = null

        val bytes = target?.takeIf { it.exists() && it.length() > 0 }?.readBytes()
        runCatching { target?.delete() }
        return bytes
    }

    /** Stops and throws the clip away. */
    fun cancel() {
        val current = recorder ?: return
        val target = file
        runCatching { current.stop() }
        runCatching { current.release() }
        recorder = null
        file = null
        runCatching { target?.delete() }
    }
}
