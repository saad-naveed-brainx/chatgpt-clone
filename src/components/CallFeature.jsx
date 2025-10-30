import { useState, useRef } from 'react'
import { useSelector } from 'react-redux'
import { api } from '../api/client'

function CallFeature({ conversationId }) {
    const [isListening, setIsListening] = useState(false)
    const [isConnecting, setIsConnecting] = useState(false)
    const [isAISpeaking, setIsAISpeaking] = useState(false)
    const [connectionState, setConnectionState] = useState('disconnected')
    const [error, setError] = useState(null)
    const [ragStatus, setRagStatus] = useState(null) // Track RAG search status
    const peerConnectionRef = useRef(null)
    const streamRef = useRef(null)
    const audioElementRef = useRef(null)
    const lastAudioTimeRef = useRef(Date.now())
    const audioCheckIntervalRef = useRef(null)
    const dataChannelRef = useRef(null)
    const sessionConfigRef = useRef(null) // Store session config from backend

    // Get user ID from Redux store
    const userId = useSelector((state) => state.auth.user.id)

    const handleTalkToggle = async () => {
        if (isListening) {
            // Stop recording
            stopRecording()
        } else {
            // Start recording
            await startRecording()
        }
    }

    // Handle RAG function calls from OpenAI
    const handleRagFunctionCall = async (message) => {
        try {
            setRagStatus('Searching documents...')
            console.log('🔍 Received RAG function call message:', JSON.stringify(message, null, 2))

            // Parse arguments - OpenAI sends them as a JSON string in the 'arguments' field
            let query;

            if (message.arguments) {
                // OpenAI Realtime API format: arguments is a JSON string
                try {
                    const parsedArgs = typeof message.arguments === 'string'
                        ? JSON.parse(message.arguments)
                        : message.arguments;
                    query = parsedArgs.query;
                    console.log('📝 Extracted query from arguments:', query)
                } catch (parseError) {
                    console.error('❌ Error parsing arguments:', parseError)
                    throw new Error('Invalid function call arguments format')
                }
            } else if (message.parameters) {
                // Alternative format: parameters object
                query = message.parameters.query;
                console.log('📝 Extracted query from parameters:', query)
            } else {
                console.error('❌ No arguments or parameters found in message')
                throw new Error('Function call message missing arguments')
            }

            if (!query) {
                throw new Error('Query parameter is missing or empty')
            }

            console.log('🔎 Performing RAG search with query:', query)

            // Call backend RAG endpoint
            const response = await api.post('/webrtc/perform-rag', {
                conversationId: conversationId,
                query: query,
                userId: userId || 'user', // Include userId (will be overridden by JWT on backend)
            })

            console.log('✅ RAG search completed:', response)
            setRagStatus('Found relevant information')

            // Send function response back to OpenAI via data channel
            if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
                const functionResponse = {
                    type: 'conversation.item.create',
                    item: {
                        type: 'function_call_output',
                        call_id: message.call_id || message.id,
                        output: JSON.stringify({
                            success: true,
                            context: response.context || 'No relevant information found'
                        })
                    }
                }

                dataChannelRef.current.send(JSON.stringify(functionResponse))
                console.log('✅ Sent RAG context back to OpenAI')

                // Clear status after a delay
                setTimeout(() => setRagStatus(null), 3000)
            } else {
                console.error('❌ Data channel not open, cannot send function response')
                setRagStatus('Error: Cannot send response')
            }

        } catch (error) {
            console.error('❌ Error performing RAG search:', error)
            setError(`RAG search failed: ${error.message}`)
            setRagStatus('Search failed')

            // Send error response back to OpenAI
            if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
                const errorResponse = {
                    type: 'conversation.item.create',
                    item: {
                        type: 'function_call_output',
                        call_id: message.call_id || message.id,
                        output: JSON.stringify({
                            success: false,
                            error: error.message || 'Could not retrieve document information'
                        })
                    }
                }
                dataChannelRef.current.send(JSON.stringify(errorResponse))
                console.log('❌ Sent error response to OpenAI')
            }
        }
    }

    const startRecording = async () => {
        try {
            setError(null)
            setIsConnecting(true)
            // 1. Get user microphone permission
            console.log('Requesting microphone access...')
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 44100,
                }
            })
            streamRef.current = stream
            console.log('Microphone access granted')

            // 2. Create WebRTC peer connection
            const configuration = {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' },
                ]
            }
            const peerConnection = new RTCPeerConnection(configuration)
            peerConnectionRef.current = peerConnection

            // 3. Add audio tracks to the connection
            stream.getTracks().forEach(track => {
                peerConnection.addTrack(track, stream)
                console.log('Added audio track to peer connection')
            })

            // Create data channel for events and RAG function calls
            const dataChannel = peerConnection.createDataChannel('oai-events')
            dataChannelRef.current = dataChannel

            // Handle data channel opening - send session config here
            dataChannel.onopen = () => {
                console.log('✅ Data channel opened - Ready for RAG function calls')

                // Send session config to OpenAI when channel opens
                if (sessionConfigRef.current) {
                    console.log('📤 Sending session config to OpenAI...', sessionConfigRef.current)
                    try {
                        dataChannel.send(JSON.stringify({
                            type: 'session.update',
                            session: sessionConfigRef.current
                        }))
                        console.log('✅ Session config sent successfully')
                    } catch (err) {
                        console.error('❌ Error sending session config:', err)
                        setError('Failed to configure session')
                    }
                } else {
                    console.log('ℹ️ No session config to send (basic voice chat mode)')
                }
            }

            // Handle incoming messages from OpenAI (RAG function calls and session updates)
            dataChannel.onmessage = async (event) => {
                try {
                    const message = JSON.parse(event.data)
                    console.log('📨 Received message from OpenAI:', message.type, message)

                    // Handle session update confirmation
                    if (message.type === 'session.updated') {
                        console.log('✅ Session configured with RAG tools successfully!')
                        setRagStatus('RAG tools enabled')
                        setTimeout(() => setRagStatus(null), 2000)
                    }
                    // Handle session creation
                    else if (message.type === 'session.created') {
                        console.log('✅ Session created')
                    }
                    // Handle RAG function call from OpenAI
                    else if (message.type === 'response.function_call_arguments.done') {
                        console.log('🔍 OpenAI function call completed:', message)
                        if (message.name === 'perform_rag_search') {
                            await handleRagFunctionCall(message)
                        }
                    }
                    // Alternative function call format
                    else if (message.type === 'function_call' && message.name === 'perform_rag_search') {
                        console.log('🔍 OpenAI requesting RAG search (alternative format):', message)
                        await handleRagFunctionCall(message)
                    }
                } catch (err) {
                    console.error('❌ Error handling data channel message:', err)
                }
            }

            dataChannel.onclose = () => {
                console.log('Data channel closed')
            }

            dataChannel.onerror = (error) => {
                console.error('Data channel error:', error)
                setError('Data channel error occurred')
            }

            // Handle connection state changes
            peerConnection.onconnectionstatechange = () => {
                console.log('Connection state:', peerConnection.connectionState)

                switch (peerConnection.connectionState) {
                    case 'connected':
                        setConnectionState('connected')
                        setError(null)
                        console.log('WebRTC connection established')
                        break
                    case 'disconnected':
                        setConnectionState('disconnected')
                        setError('Connection lost. Please check your internet and try again.')
                        console.warn('WebRTC connection disconnected')
                        stopRecording()
                        break
                    case 'failed':
                        setConnectionState('failed')
                        setError('Connection failed. Please check your internet and try again.')
                        console.error('WebRTC connection failed')
                        stopRecording()
                        break
                    case 'closed':
                        setConnectionState('disconnected')
                        console.log('WebRTC connection closed')
                        break
                }
            }

            // Monitor ICE connection state for network issues
            peerConnection.oniceconnectionstatechange = () => {
                console.log('ICE connection state:', peerConnection.iceConnectionState)

                if (peerConnection.iceConnectionState === 'disconnected') {
                    setConnectionState('poor')
                    setError('Poor connection. Audio may be delayed.')
                } else if (peerConnection.iceConnectionState === 'failed') {
                    setConnectionState('failed')
                    setError('Network error. Connection lost.')
                    stopRecording()
                }
            }

            // Handle incoming audio track from OpenAI
            peerConnection.ontrack = (event) => {
                console.log('Received remote track:', event.track.kind)

                if (event.track.kind === 'audio') {
                    const remoteStream = event.streams[0]

                    // Create or get audio element
                    if (!audioElementRef.current) {
                        audioElementRef.current = new Audio()
                        audioElementRef.current.autoplay = true
                    }

                    // Set the remote stream as the source
                    audioElementRef.current.srcObject = remoteStream

                    // Monitor audio playback to detect if AI stops responding
                    audioElementRef.current.onplaying = () => {
                        console.log('Audio is playing - AI is speaking')
                        lastAudioTimeRef.current = Date.now()
                        setConnectionState('connected')
                        setIsAISpeaking(true)
                    }

                    audioElementRef.current.onpause = () => {
                        console.log('Audio paused - AI stopped speaking')
                        setIsAISpeaking(false)
                    }

                    audioElementRef.current.onended = () => {
                        console.log('Audio ended - AI finished speaking')
                        setIsAISpeaking(false)
                    }

                    // Detect when audio stream becomes inactive (AI finished responding)
                    remoteStream.getAudioTracks().forEach(track => {
                        track.onended = () => {
                            console.log('Remote audio track ended')
                            setIsAISpeaking(false)
                        }
                    })

                    // Play the audio
                    audioElementRef.current.play()
                        .then(() => {
                            console.log('Playing audio from OpenAI')
                            startAudioMonitoring()
                        })
                        .catch((err) => {
                            console.error('Error playing audio:', err)
                            setError('Unable to play audio. Please check your device.')
                        })
                }
            }

            // 4. Create SDP offer
            console.log('Creating SDP offer...')
            const offer = await peerConnection.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: false,
            })

            // Set local description
            await peerConnection.setLocalDescription(offer)
            console.log('Local description set:', offer)

            // 5. Send SDP offer to backend with RAG support
            console.log('📤 Sending SDP offer to backend with conversationId:', conversationId)

            try {
                const response = await api.post('/webrtc/start-voice-session', {
                    sdp: peerConnection.localDescription.sdp,
                    type: peerConnection.localDescription.type,
                    conversationId: conversationId,
                    userId: userId || 'user', // Include userId (will be overridden by JWT on backend)
                })

                console.log('✅ Received answer from backend:', {
                    hasSdp: !!response.sdp,
                    hasType: !!response.type,
                    hasSessionConfig: !!response.sessionConfig
                })

                // Store session config for when data channel opens
                if (response.sessionConfig) {
                    sessionConfigRef.current = response.sessionConfig
                    console.log('📝 Session config stored, will be sent when data channel opens')
                } else {
                    console.log('ℹ️ No session config returned (basic voice chat mode)')
                }

                // Set remote description with the answer from backend
                if (response.sdp && response.type) {
                    await peerConnection.setRemoteDescription(
                        new RTCSessionDescription({
                            sdp: response.sdp,
                            type: response.type,
                        })
                    )
                    console.log('✅ Remote description set successfully - WebRTC connection established')
                } else {
                    throw new Error('Invalid response from backend: missing SDP or type')
                }
            } catch (apiError) {
                console.error('❌ API call failed:', apiError)
                throw new Error(`Failed to start voice session: ${apiError.message}`)
            }

            setIsConnecting(false)
            setIsListening(true)
            setConnectionState('connected')
            console.log('Recording started successfully')

        } catch (err) {
            console.error('Error starting recording:', err)
            setError(err.message)
            setIsConnecting(false)
            setConnectionState('failed')
            stopRecording()
        }
    }

    const startAudioMonitoring = () => {
        // Check periodically if we're still receiving audio
        if (audioCheckIntervalRef.current) {
            clearInterval(audioCheckIntervalRef.current)
        }

        audioCheckIntervalRef.current = setInterval(() => {
            const timeSinceLastAudio = Date.now() - lastAudioTimeRef.current

            // If user starts talking while AI is speaking, send interruption signal
            if (isAISpeaking && streamRef.current) {
                sendInterruptionSignal()
            }

            // If no audio activity for 30 seconds during active connection, show warning
            if (timeSinceLastAudio > 30000 && isListening) {
                console.warn('No audio received for 30 seconds')
                setConnectionState('poor')
                setError('AI response delayed. Connection may be unstable.')
            }

            // If no audio for 60 seconds, assume connection is dead
            if (timeSinceLastAudio > 60000 && isListening) {
                console.error('No audio received for 60 seconds, stopping')
                setError('AI stopped responding. Please try reconnecting.')
                stopRecording()
            }
        }, 5000) // Check every 5 seconds
    }

    const stopAudioMonitoring = () => {
        if (audioCheckIntervalRef.current) {
            clearInterval(audioCheckIntervalRef.current)
            audioCheckIntervalRef.current = null
        }
    }

    const stopRecording = () => {
        // Stop audio monitoring
        stopAudioMonitoring()

        // Stop all media tracks
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => {
                track.stop()
                console.log('Stopped media track')
            })
            streamRef.current = null
        }

        // Stop and cleanup audio element
        if (audioElementRef.current) {
            audioElementRef.current.pause()
            audioElementRef.current.srcObject = null
            audioElementRef.current = null
            console.log('Stopped audio playback')
        }

        // Close data channel
        if (dataChannelRef.current) {
            dataChannelRef.current.close()
            dataChannelRef.current = null
            console.log('Closed data channel')
        }

        // Close peer connection
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close()
            console.log('Closed peer connection')
            peerConnectionRef.current = null
        }

        // Clear session config
        sessionConfigRef.current = null

        setIsConnecting(false)
        setIsListening(false)
        setIsAISpeaking(false)
        setConnectionState('disconnected')
        setRagStatus(null)
        console.log('Recording stopped')
    }

    return (
        <div className="h-full w-full bg-gray-50 flex flex-col items-center justify-center px-4">
            <div className="max-w-2xl w-full mx-auto text-center">
                {/* Header */}
                <div className="mb-16">
                    <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                        Voice Chat with AI
                    </h1>
                    <p className="text-lg text-gray-600">
                        {isConnecting ? "Connecting..." : !isListening ? "Click the microphone to start talking" : "Listening..."}
                    </p>

                    {/* Connection quality indicator */}
                    {isListening && connectionState === 'poor' && (
                        <div className="mt-3 flex items-center justify-center gap-2 text-orange-600">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <span className="text-sm font-medium">Poor Connection</span>
                        </div>
                    )}

                    {error && (
                        <div className="mt-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg shadow-sm">
                            <p className="text-red-700 text-sm font-medium flex items-center gap-2">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {error}
                            </p>
                        </div>
                    )}

                    {/* RAG Status Indicator */}
                    {ragStatus && (
                        <div className="mt-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg shadow-sm">
                            <p className="text-blue-700 text-sm font-medium flex items-center gap-2">
                                <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                {ragStatus}
                            </p>
                        </div>
                    )}
                </div>

                <div className="flex flex-col items-center gap-8">
                    {/* Amplifier Bars - Always visible, animate only when listening */}
                    <div className="h-24 flex items-center justify-center">
                        <div className="flex items-center justify-center gap-1">
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0s]' : ''}`} style={{ height: '20px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.1s]' : ''}`} style={{ height: '30px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.2s]' : ''}`} style={{ height: '40px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.15s]' : ''}`} style={{ height: '50px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.3s]' : ''}`} style={{ height: '60px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.25s]' : ''}`} style={{ height: '70px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.35s]' : ''}`} style={{ height: '80px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.4s]' : ''}`} style={{ height: '70px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.3s]' : ''}`} style={{ height: '60px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.45s]' : ''}`} style={{ height: '50px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.2s]' : ''}`} style={{ height: '40px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.5s]' : ''}`} style={{ height: '30px' }}></div>
                            <div className={`w-1 bg-blue-600 rounded-full ${isListening ? 'animate-[wave-bar_0.6s_ease-in-out_infinite] [animation-delay:0.1s]' : ''}`} style={{ height: '20px' }}></div>
                        </div>
                    </div>

                    {/* Talk Button */}
                    <button
                        onClick={handleTalkToggle}
                        disabled={isConnecting}
                        className={`
              w-24 h-24 md:w-28 md:h-28 rounded-full
              flex items-center justify-center transition-all duration-300
              ${isConnecting
                                ? 'bg-gray-400 shadow-md cursor-not-allowed'
                                : isListening
                                    ? 'bg-blue-600 shadow-xl scale-110'
                                    : 'bg-blue-600 hover:bg-blue-700 hover:scale-105 shadow-lg'
                            }
              ${!isConnecting && 'cursor-pointer active:scale-95'}
            `}
                    >
                        {isConnecting ? (
                            <svg
                                className="w-10 h-10 md:w-12 md:h-12 text-white animate-spin"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                            >
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                ></circle>
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                ></path>
                            </svg>
                        ) : (
                            <svg
                                className="w-10 h-10 md:w-12 md:h-12 text-white"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                {!isListening ? (
                                    <>
                                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                        <line x1="12" y1="19" x2="12" y2="23" />
                                        <line x1="8" y1="23" x2="16" y2="23" />
                                    </>
                                ) : (
                                    <rect x="6" y="6" width="12" height="12" rx="2" />
                                )}
                            </svg>
                        )}
                    </button>

                    {/* Instructions */}
                    <div className="text-gray-500 text-sm">
                        <p>
                            {isConnecting
                                ? 'Establishing connection...'
                                : isListening
                                    ? 'Click to stop recording'
                                    : 'Click to start recording'}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default CallFeature
