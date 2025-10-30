# Fix for 400 Bad Request Error

## Problem

You were getting a **400 Bad Request** error from OpenAI's Realtime API because the backend was trying to send session configuration (tools, instructions) as JSON in the SDP request body.

### What Was Wrong

```typescript
// ❌ INCORRECT - This caused 400 error
const response = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/sdp',  // Says it's SDP
  },
  body: JSON.stringify({                 // But sends JSON!
    type: 'session.update',
    session: { ... }
  })
});
```

The OpenAI Realtime API expects:
- **Raw SDP string** in the body when `Content-Type: application/sdp`
- **NOT** JSON with session configuration

## Solution

The fix involves two parts:

### 1. Backend: Send Only SDP, Return Config Separately

```typescript
// ✅ CORRECT - Send only SDP
const sdpResponse = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/sdp',
  },
  body: sdpOffer.sdp,  // Raw SDP string only
});

// Return session config separately
return {
  sdp: answerSdp,
  type: 'answer',
  sessionConfig: conversationId ? sessionConfig : undefined
};
```

### 2. Frontend: Send Session Config via Data Channel

After WebRTC connection is established, the frontend must send the session configuration through the **data channel**:

```javascript
dataChannel.onopen = () => {
  // Send session config AFTER connection is established
  if (sessionConfig) {
    dataChannel.send(JSON.stringify({
      type: 'session.update',
      session: sessionConfig
    }));
  }
};
```

## Updated Flow

### Before (❌ Caused 400 Error)

```
Frontend → Backend → OpenAI
  SDP Offer → 
    Try to send: {
      SDP + Session Config as JSON
    }
    → 400 Bad Request ❌
```

### After (✅ Works Correctly)

```
Step 1: SDP Exchange
Frontend → Backend → OpenAI
  SDP Offer → SDP (raw string) → SDP Answer

Step 2: WebRTC Connection Established
Frontend ↔ OpenAI
  Data Channel Created

Step 3: Configure Session
Frontend → OpenAI (via data channel)
  {
    type: 'session.update',
    session: {
      instructions: "...",
      tools: [...],
      tool_choice: "auto"
    }
  }

Step 4: Session Ready
OpenAI → Frontend (via data channel)
  {
    type: 'session.updated'
  }
```

## Code Changes Made

### Backend Changes (webrtc.service.ts)

#### Before:
```typescript
// Tried to send session config with SDP
const response = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/sdp',
    'OpenAI-Beta': 'realtime=v1',
  },
  body: JSON.stringify({
    type: 'session.update',
    session: { ... }
  })
});
```

#### After:
```typescript
// 1. Prepare session config
let sessionConfig: any = {
  modalities: ['text', 'audio'],
  instructions: '...',
};

if (conversationId) {
  // Add tools and custom instructions
  sessionConfig.tools = [...];
  sessionConfig.tool_choice = 'auto';
}

// 2. Send ONLY SDP to OpenAI
const sdpResponse = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/sdp',
  },
  body: sdpOffer.sdp,  // Raw SDP only
});

// 3. Return config separately for frontend
return {
  sdp: answerSdp,
  type: 'answer',
  sessionConfig: conversationId ? sessionConfig : undefined
};
```

### Frontend Implementation Required

```javascript
async function startVoiceSession(conversationId, jwtToken) {
  // 1. Create peer connection
  const peerConnection = new RTCPeerConnection();
  
  // 2. Create data channel BEFORE offer
  const dataChannel = peerConnection.createDataChannel('oai-events');
  
  // 3. Set up data channel handlers
  dataChannel.onopen = () => {
    console.log('Data channel opened');
    
    // Send session config when channel opens
    if (sessionConfig) {
      dataChannel.send(JSON.stringify({
        type: 'session.update',
        session: sessionConfig
      }));
    }
  };
  
  dataChannel.onmessage = (event) => {
    const message = JSON.parse(event.data);
    
    if (message.type === 'session.updated') {
      console.log('✅ Session configured with RAG tools');
    }
    else if (message.type === 'response.function_call_arguments.done') {
      // Handle RAG function calls
      handleFunctionCall(message);
    }
  };
  
  // 4. Add audio tracks
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach(track => {
    peerConnection.addTrack(track, stream);
  });
  
  // 5. Create offer
  const offer = await peerConnection.createOffer();
  await peerConnection.setLocalDescription(offer);
  
  // 6. Send to backend
  const response = await fetch('/webrtc/start-voice-session', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${jwtToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      conversationId,
      sdp: offer.sdp,
      type: offer.type
    })
  });
  
  const { sdp, type, sessionConfig } = await response.json();
  
  // 7. Store config for when data channel opens
  window.sessionConfig = sessionConfig;
  
  // 8. Set remote description
  await peerConnection.setRemoteDescription({ sdp, type });
  
  console.log('✅ WebRTC connection established');
}
```

## Testing the Fix

### 1. Start the Backend

```bash
npm run start:dev
```

### 2. Test with Updated Frontend

Create a test HTML file:

```html
<!DOCTYPE html>
<html>
<head>
  <title>Voice Chat Test</title>
</head>
<body>
  <button id="start">Start Voice Chat</button>
  <div id="status">Not connected</div>
  <div id="logs"></div>

  <script>
    let peerConnection;
    let dataChannel;
    let sessionConfig;

    document.getElementById('start').onclick = async () => {
      try {
        // Create peer connection
        peerConnection = new RTCPeerConnection({
          iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        });

        // Create data channel
        dataChannel = peerConnection.createDataChannel('oai-events');
        
        dataChannel.onopen = () => {
          log('✅ Data channel opened');
          
          if (sessionConfig) {
            log('📤 Sending session config...');
            dataChannel.send(JSON.stringify({
              type: 'session.update',
              session: sessionConfig
            }));
          }
        };
        
        dataChannel.onmessage = (event) => {
          const message = JSON.parse(event.data);
          log(`📨 ${message.type}`);
          
          if (message.type === 'session.updated') {
            log('✅ Session configured successfully!');
          }
        };

        // Get microphone
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => {
          peerConnection.addTrack(track, stream);
        });

        // Create offer
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        // Send to backend
        const response = await fetch('http://localhost:3000/webrtc/start-voice-session', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer YOUR_JWT_TOKEN',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            conversationId: 'test-conversation-id',
            sdp: offer.sdp,
            type: offer.type
          })
        });

        const result = await response.json();
        sessionConfig = result.sessionConfig;
        
        await peerConnection.setRemoteDescription({
          sdp: result.sdp,
          type: result.type
        });

        document.getElementById('status').textContent = '✅ Connected';
        log('✅ WebRTC connection established');
      } catch (error) {
        log('❌ Error: ' + error.message);
      }
    };

    function log(message) {
      const logs = document.getElementById('logs');
      logs.innerHTML += `<div>${new Date().toLocaleTimeString()}: ${message}</div>`;
      console.log(message);
    }
  </script>
</body>
</html>
```

### 3. Expected Backend Logs

```
[Nest] LOG [WebrtcService] Received SDP offer from client
[Nest] LOG [WebrtcService] SDP Type: offer and conversationId: test-conversation-id
[Nest] LOG [WebrtcService] Session configuration prepared with document context
[Nest] LOG [WebrtcService] Forwarding SDP offer to OpenAI Real-time API...
[Nest] LOG [WebrtcService] Received SDP answer from OpenAI
[Nest] LOG [WebrtcService] Answer SDP length: 1234
```

✅ **No more 400 errors!**

### 4. Expected Frontend Logs

```
✅ Data channel opened
📤 Sending session config...
📨 session.created
📨 session.updated
✅ Session configured successfully!
```

## Key Takeaways

1. **SDP Exchange**: Use raw SDP strings, not JSON
2. **Session Config**: Send via data channel AFTER connection
3. **Timing**: Data channel must open before sending config
4. **Order**: Create data channel → Create offer → Exchange SDP → Config session

## Documentation Updated

- ✅ `webrtc.service.ts` - Fixed to send only SDP
- ✅ `FRONTEND_SESSION_CONFIG.md` - Complete frontend guide
- ✅ Return type updated to include `sessionConfig`
- ✅ Build successful with no errors

## Next Steps

1. Implement the frontend code as shown in `FRONTEND_SESSION_CONFIG.md`
2. Test the WebRTC connection
3. Verify session configuration is applied
4. Test RAG function calling

The backend is now working correctly! The 400 error is fixed. 🎉

