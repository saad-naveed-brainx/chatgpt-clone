d# WebRTC Voice Chat with RAG Integration

## Overview

This document explains the integration of WebRTC-based voice chat functionality with RAG (Retrieval-Augmented Generation) capabilities in the QA RAG Backend NestJS application.

## Architecture

The integration enables users to have voice conversations with an AI agent that can intelligently retrieve and reference information from their uploaded documents.

### Flow Diagram

```
User (Voice) 
    ↓
Frontend (WebRTC)
    ↓
Backend (NestJS) → OpenAI Realtime API
    ↓
RAG Processing (when needed)
    ↓
Pinecone Vector DB
    ↓
Response Generation
    ↓
Voice Response to User
```

## Key Components

### 1. WebRTC Module (`src/webrtc/`)

#### WebrtcService
- **Purpose**: Manages WebRTC connections and integrates RAG functionality
- **Key Methods**:
  - `initiateConnection(sdpOffer, conversationId?)`: Establishes WebRTC connection with OpenAI
  - `getDocumentContext(conversationId)`: Retrieves document summaries for a conversation
  - `performRagSearch(query, conversationId, userId)`: Executes RAG search on user's documents

#### WebrtcController
- **Endpoints**:
  - `POST /webrtc/initiate-connection`: Basic WebRTC connection without RAG
  - `POST /webrtc/start-voice-session`: Start voice session with document context
  - `POST /webrtc/perform-rag`: Perform RAG search from frontend

### 2. DTOs

#### SdpDto (`src/webrtc/dto/sdp.dto.ts`)
```typescript
{
  sdp: string;
  type: RTCSdpType;
}
```

#### VoiceSessionDto (`src/webrtc/dto/voice-session.dto.ts`)
```typescript
{
  conversationId: string;
  userId: string;
  sdp: string;
  type: RTCSdpType;
}
```

#### RagQueryDto (`src/webrtc/dto/rag-query.dto.ts`)
```typescript
{
  conversationId: string;
  query: string;
  userId: string;
}
```

## How It Works

### Session Initialization

1. **Frontend** initiates WebRTC connection with conversation ID
2. **Backend** retrieves document context from the conversation
3. **OpenAI Realtime API** receives:
   - SDP offer for WebRTC connection
   - System instructions with document summaries
   - Function definition for RAG search

### Document Context

When a conversation has uploaded documents, the AI agent receives:
- List of all documents in the conversation
- Summary of each document
- Function capability to search through documents

### RAG Function Calling

The OpenAI Realtime API is configured with a function:

```javascript
{
  name: 'perform_rag_search',
  description: 'Search through user\'s uploaded documents',
  parameters: {
    query: string,
    conversationId: string
  }
}
```

When the user asks a question about their documents:
1. OpenAI determines if RAG search is needed
2. OpenAI calls `perform_rag_search` function via the data channel
3. Frontend receives function call parameters
4. Frontend calls `POST /webrtc/perform-rag` endpoint
5. Backend performs vector similarity search in Pinecone
6. Relevant document chunks are returned
7. Frontend provides context back to OpenAI
8. OpenAI generates response based on retrieved chunks
9. Response is spoken back to user

## API Usage

### Starting a Voice Session with RAG

```bash
POST /webrtc/start-voice-session
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "conversationId": "uuid-of-conversation",
  "userId": "user-id",  // Will be overridden by authenticated user
  "sdp": "SDP offer string",
  "type": "offer"
}

Response:
{
  "sdp": "SDP answer string",
  "type": "answer",
  "conversationId": "uuid-of-conversation"
}
```

### Performing RAG Search

```bash
POST /webrtc/perform-rag
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "conversationId": "uuid-of-conversation",
  "query": "What are the main findings in the research paper?",
  "userId": "user-id"  // Will be overridden by authenticated user
}

Response:
{
  "success": true,
  "context": "Relevant chunks from documents...",
  "query": "What are the main findings in the research paper?"
}
```

## Frontend Integration Guide

### 1. Initialize WebRTC Connection

```javascript
// Create peer connection
const peerConnection = new RTCPeerConnection();

// Create offer
const offer = await peerConnection.createOffer();
await peerConnection.setLocalDescription(offer);

// Send to backend
const response = await fetch('/webrtc/start-voice-session', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    conversationId: conversationId,
    sdp: offer.sdp,
    type: offer.type
  })
});

const { sdp, type } = await response.json();
await peerConnection.setRemoteDescription({ sdp, type });
```

### 2. Handle Function Calls from OpenAI

```javascript
// Listen for data channel messages from OpenAI
dataChannel.onmessage = async (event) => {
  const message = JSON.parse(event.data);
  
  if (message.type === 'function_call' && message.name === 'perform_rag_search') {
    // Extract parameters
    const { query, conversationId } = message.parameters;
    
    // Call backend RAG endpoint
    const ragResponse = await fetch('/webrtc/perform-rag', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        conversationId,
        query,
        userId: currentUserId
      })
    });
    
    const { context } = await ragResponse.json();
    
    // Send context back to OpenAI via data channel
    dataChannel.send(JSON.stringify({
      type: 'function_response',
      call_id: message.call_id,
      result: context
    }));
  }
};
```

## Security Considerations

1. **Authentication**: All endpoints use `AuthGuard` for JWT authentication
2. **User Isolation**: User ID is extracted from JWT token, not from request body
3. **Conversation Access**: Backend should validate user has access to the conversation

## Environment Variables

Ensure these are set in your `.env` file:

```env
OPENAI_API_KEY=your_openai_api_key_here
PINECONE_API_KEY=your_pinecone_api_key_here
URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

## Testing

### Test Basic WebRTC Connection
```bash
curl -X POST http://localhost:3000/webrtc/initiate-connection \
  -H "Content-Type: application/json" \
  -d '{
    "sdp": "test_sdp_offer",
    "type": "offer"
  }'
```

### Test Voice Session with RAG
```bash
curl -X POST http://localhost:3000/webrtc/start-voice-session \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "conversationId": "your-conversation-id",
    "userId": "user-id",
    "sdp": "test_sdp_offer",
    "type": "offer"
  }'
```

### Test RAG Search
```bash
curl -X POST http://localhost:3000/webrtc/perform-rag \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "conversationId": "your-conversation-id",
    "query": "What is mentioned about machine learning?",
    "userId": "user-id"
  }'
```

## Troubleshooting

### Common Issues

1. **OpenAI API Error**
   - Verify `OPENAI_API_KEY` is set correctly
   - Check OpenAI account has access to Realtime API
   - Ensure model name is correct: `gpt-4o-realtime-preview-2024-12-17`

2. **RAG Search Returns No Results**
   - Verify documents are uploaded to the conversation
   - Check Pinecone index configuration
   - Ensure embeddings are created for the documents

3. **WebRTC Connection Fails**
   - Check CORS settings
   - Verify SDP offer format
   - Check browser WebRTC support

## Future Enhancements

1. **Streaming Responses**: Implement streaming for long document contexts
2. **Multi-language Support**: Add support for voice chat in multiple languages
3. **Voice Activity Detection**: Optimize connection based on voice activity
4. **Session Management**: Add session timeout and reconnection logic
5. **Analytics**: Track RAG search effectiveness and user interactions

## References

- [OpenAI Realtime API Documentation](https://platform.openai.com/docs/guides/realtime)
- [WebRTC API](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [NestJS Documentation](https://docs.nestjs.com/)
- [Pinecone Vector Database](https://www.pinecone.io/docs/)

