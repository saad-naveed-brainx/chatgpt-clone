# WebRTC Voice Chat - Quick Reference

## Available Endpoints

### 1. Start Voice Session with RAG Support
**Endpoint**: `POST /webrtc/start-voice-session`  
**Authentication**: Required (JWT Bearer Token)  
**Purpose**: Initialize a voice chat session with document context from a conversation

**Request**:
```json
{
  "conversationId": "uuid-of-conversation",
  "sdp": "SDP offer string from browser",
  "type": "offer"
}
```

**Response**:
```json
{
  "sdp": "SDP answer string from OpenAI",
  "type": "answer",
  "conversationId": "uuid-of-conversation"
}
```

**Example**:
```javascript
const response = await fetch('http://localhost:3000/webrtc/start-voice-session', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${jwtToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    conversationId: 'abc-123-def-456',
    sdp: peerConnection.localDescription.sdp,
    type: peerConnection.localDescription.type
  })
});
```

---

### 2. Perform RAG Search
**Endpoint**: `POST /webrtc/perform-rag`  
**Authentication**: Required (JWT Bearer Token)  
**Purpose**: Execute RAG search when OpenAI requests document information

**Request**:
```json
{
  "conversationId": "uuid-of-conversation",
  "query": "search query from OpenAI"
}
```

**Response**:
```json
{
  "success": true,
  "context": "Relevant document chunks...",
  "query": "search query from OpenAI"
}
```

**Example**:
```javascript
// When OpenAI sends function call via data channel
dataChannel.onmessage = async (event) => {
  const message = JSON.parse(event.data);
  
  if (message.type === 'function_call' && message.name === 'perform_rag_search') {
    const ragResponse = await fetch('http://localhost:3000/webrtc/perform-rag', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        conversationId: message.parameters.conversationId,
        query: message.parameters.query
      })
    });
    
    const { context } = await ragResponse.json();
    
    // Send result back to OpenAI
    dataChannel.send(JSON.stringify({
      type: 'function_response',
      call_id: message.call_id,
      result: context
    }));
  }
};
```

---

### 3. Basic WebRTC Connection
**Endpoint**: `POST /webrtc/initiate-connection`  
**Authentication**: Not Required  
**Purpose**: Basic WebRTC connection without RAG support

**Request**:
```json
{
  "sdp": "SDP offer string",
  "type": "offer"
}
```

**Response**:
```json
{
  "sdp": "SDP answer string",
  "type": "answer"
}
```

---

## Complete Frontend Integration Example

```javascript
class VoiceChat {
  constructor(conversationId, jwtToken) {
    this.conversationId = conversationId;
    this.jwtToken = jwtToken;
    this.peerConnection = null;
    this.dataChannel = null;
  }

  async startVoiceSession() {
    // 1. Create peer connection
    this.peerConnection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    // 2. Add microphone stream
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => {
      this.peerConnection.addTrack(track, stream);
    });

    // 3. Create data channel for function calls
    this.dataChannel = this.peerConnection.createDataChannel('oai-events');
    this.dataChannel.onmessage = this.handleDataChannelMessage.bind(this);

    // 4. Handle incoming audio
    this.peerConnection.ontrack = (event) => {
      const audio = new Audio();
      audio.srcObject = event.streams[0];
      audio.play();
    };

    // 5. Create and send offer
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);

    const response = await fetch('http://localhost:3000/webrtc/start-voice-session', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        conversationId: this.conversationId,
        sdp: offer.sdp,
        type: offer.type
      })
    });

    const { sdp, type } = await response.json();
    await this.peerConnection.setRemoteDescription({ sdp, type });

    console.log('Voice session started with RAG support!');
  }

  async handleDataChannelMessage(event) {
    const message = JSON.parse(event.data);
    
    if (message.type === 'function_call' && message.name === 'perform_rag_search') {
      console.log('OpenAI requesting RAG search:', message.parameters.query);
      
      const ragResponse = await fetch('http://localhost:3000/webrtc/perform-rag', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          conversationId: this.conversationId,
          query: message.parameters.query
        })
      });
      
      const { context } = await ragResponse.json();
      
      // Send context back to OpenAI
      this.dataChannel.send(JSON.stringify({
        type: 'function_response',
        call_id: message.call_id,
        result: context
      }));
      
      console.log('RAG context sent to OpenAI');
    }
  }

  stopVoiceSession() {
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    if (this.dataChannel) {
      this.dataChannel.close();
      this.dataChannel = null;
    }
  }
}

// Usage
const voiceChat = new VoiceChat('conversation-uuid', 'jwt-token');
await voiceChat.startVoiceSession();

// To stop
voiceChat.stopVoiceSession();
```

---

## Testing with cURL

### Test Voice Session Endpoint
```bash
TOKEN="your-jwt-token"
CONVERSATION_ID="your-conversation-id"

curl -X POST http://localhost:3000/webrtc/start-voice-session \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "'$CONVERSATION_ID'",
    "sdp": "test-sdp-offer",
    "type": "offer"
  }'
```

### Test RAG Search Endpoint
```bash
curl -X POST http://localhost:3000/webrtc/perform-rag \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "'$CONVERSATION_ID'",
    "query": "What is the main topic of the document?"
  }'
```

---

## Expected Flow

1. **User clicks "Start Voice Chat" button**
   → Frontend calls `/webrtc/start-voice-session`
   → Backend establishes WebRTC connection with OpenAI
   → Voice connection is active

2. **User speaks: "What does the research paper say about AI?"**
   → Voice transmitted via WebRTC to OpenAI
   → OpenAI transcribes and analyzes the question
   → OpenAI determines RAG search is needed

3. **OpenAI sends function call**
   → Message sent via data channel to frontend:
   ```json
   {
     "type": "function_call",
     "name": "perform_rag_search",
     "call_id": "call_abc123",
     "parameters": {
       "query": "AI research paper findings",
       "conversationId": "conv-uuid"
     }
   }
   ```

4. **Frontend calls backend**
   → `POST /webrtc/perform-rag` with query parameters
   → Backend searches Pinecone for relevant chunks
   → Returns document context

5. **Frontend sends context to OpenAI**
   → Sends function response via data channel:
   ```json
   {
     "type": "function_response",
     "call_id": "call_abc123",
     "result": "AI research findings: [document content]..."
   }
   ```

6. **OpenAI generates response**
   → Processes the document context
   → Generates natural language response
   → Converts to speech
   → User hears: "Based on the research paper, the key findings about AI are..."

---

## Error Handling

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```
**Fix**: Ensure valid JWT token is included in Authorization header

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": ["conversationId should not be empty"],
  "error": "Bad Request"
}
```
**Fix**: Ensure all required fields are included in request body

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Internal server error"
}
```
**Fix**: Check backend logs for detailed error message

---

## Environment Requirements

```env
OPENAI_API_KEY=sk-...          # Required for Realtime API
PINECONE_API_KEY=...           # Required for vector search
URI=mongodb://...              # Required for database
JWT_SECRET=...                 # Required for authentication
```

---

## Debugging Tips

### Enable Detailed Logging
The backend logs all WebRTC operations. Check console output for:
- `Received SDP offer from client`
- `Forwarding SDP offer to OpenAI Real-time API...`
- `Received SDP answer from OpenAI`
- `Performing RAG search for query: ...`

### Browser Console
Monitor browser console for:
- WebRTC connection state
- Data channel messages
- Function call events
- Audio stream status

### Network Tab
Verify requests in browser DevTools:
- POST to `/webrtc/start-voice-session` should return 200
- POST to `/webrtc/perform-rag` should return 200
- Authorization header should be present

---

## Next Steps

1. ✅ Backend integration complete
2. ⏳ Implement frontend WebRTC client
3. ⏳ Add UI for voice chat controls
4. ⏳ Test end-to-end voice conversation
5. ⏳ Optimize audio quality and latency
6. ⏳ Add error recovery and reconnection

For complete documentation, see:
- `WEBRTC_VOICE_RAG_INTEGRATION.md` - Detailed integration guide
- `INTEGRATION_SUMMARY.md` - Architecture overview

