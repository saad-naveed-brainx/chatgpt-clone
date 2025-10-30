# Fix for Overly Chatty AI in Voice Mode

## Problem

The AI keeps speaking even when idle, saying things like:
- "Yes, please ask"
- "I'm all here, continue speaking"
- Proactively giving document information without being asked
- Continuously talking without user prompting

## Root Cause

The **backend system instructions** sent to OpenAI Realtime API are making the AI too proactive and chatty.

## Solution: Update Backend Instructions

You need to modify the backend file that sends session configuration to OpenAI.

### File to Modify

Look for the file in your backend (NestJS) project:
```
src/webrtc/webrtc.service.ts
```

### Current Problematic Instructions (What you likely have)

```typescript
// ❌ BAD - Makes AI too chatty
const instructions = `You are a helpful AI assistant. 
The user has uploaded the following documents:
${documentList}

Feel free to proactively help the user with their documents.
Ask them questions to understand what they need.
Keep the conversation flowing.
If they're quiet, encourage them to continue.`;
```

### Fixed Instructions (What you should have)

```typescript
// ✅ GOOD - Concise and respects silence
const instructions = `You are a helpful AI assistant for document Q&A.

CRITICAL RULES:
1. ONLY speak when the user asks a question or makes a statement
2. Keep responses BRIEF and TO THE POINT (2-3 sentences max unless more detail is requested)
3. WAIT for the user to finish speaking completely before responding
4. DO NOT proactively offer information unless specifically asked
5. DO NOT keep talking or asking follow-up questions
6. RESPECT SILENCE - the user may be thinking or done talking

The user has access to the following documents:
${documentList}

When the user asks about document content:
- Use the perform_rag_search function to retrieve relevant information
- ONLY search when specifically asked about document content
- Wait for explicit questions before using the function

Be natural and conversational, but be concise and respect silence.`;
```

### Additional OpenAI Session Parameters to Add

```typescript
const sessionConfig = {
  modalities: ['text', 'audio'],
  instructions: instructions, // Use the fixed instructions above
  voice: 'alloy',
  input_audio_format: 'pcm16',
  output_audio_format: 'pcm16',
  
  // 🎯 ADD THESE PARAMETERS
  turn_detection: {
    type: 'server_vad',
    threshold: 0.5,
    prefix_padding_ms: 300,
    silence_duration_ms: 700  // Wait 700ms of silence before considering turn complete
  },
  temperature: 0.7,  // Lower = more focused responses
  max_response_output_tokens: 150,  // Limit response length
  
  tools: conversationId ? [
    {
      type: 'function',
      name: 'perform_rag_search',
      description: 'Search through uploaded documents ONLY when user explicitly asks about document content',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'The specific question or search query about the documents'
          }
        },
        required: ['query']
      }
    }
  ] : [],
  tool_choice: 'auto'
};
```

### Complete Backend Service Example

```typescript
// In src/webrtc/webrtc.service.ts

async startVoiceSession(
  sdpOffer: VoiceSessionDto,
  userId: string
): Promise<any> {
  try {
    const { conversationId } = sdpOffer;
    
    // Get document context if conversation ID provided
    let documentList = '';
    if (conversationId) {
      const documents = await this.getDocumentContext(conversationId);
      if (documents && documents.length > 0) {
        documentList = documents
          .map((doc, idx) => `${idx + 1}. ${doc.fileName}`)
          .join('\n');
      }
    }
    
    // ✅ FIXED INSTRUCTIONS - Concise and respects silence
    const instructions = `You are a helpful AI assistant for document Q&A.

CRITICAL RULES:
1. ONLY speak when the user asks a question or makes a statement
2. Keep responses BRIEF and TO THE POINT (2-3 sentences max unless more detail is requested)
3. WAIT for the user to finish speaking completely before responding
4. DO NOT proactively offer information unless specifically asked
5. DO NOT keep talking or asking follow-up questions
6. RESPECT SILENCE - the user may be thinking or done talking

${documentList ? `The user has access to these documents:\n${documentList}\n` : ''}
When asked about document content:
- Use the perform_rag_search function to retrieve relevant information
- ONLY search when specifically asked about document content
- Wait for explicit questions before using the function

Be natural and conversational, but be concise and respect silence.`;

    // Prepare session config
    const sessionConfig = {
      modalities: ['text', 'audio'],
      instructions: instructions,
      voice: 'alloy',
      input_audio_format: 'pcm16',
      output_audio_format: 'pcm16',
      
      // Voice activity detection settings
      turn_detection: {
        type: 'server_vad',
        threshold: 0.5,
        prefix_padding_ms: 300,
        silence_duration_ms: 700  // Wait 700ms of silence
      },
      
      // Response control
      temperature: 0.7,
      max_response_output_tokens: 150,  // Limit response length
      
      // Tools configuration
      tools: conversationId ? [
        {
          type: 'function',
          name: 'perform_rag_search',
          description: 'Search through uploaded documents ONLY when user explicitly asks about document content',
          parameters: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'The specific question or search query about the documents'
              }
            },
            required: ['query']
          }
        }
      ] : [],
      tool_choice: 'auto'
    };

    // Send ONLY SDP to OpenAI
    const url = `https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17`;
    const sdpResponse = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.configService.get('OPENAI_API_KEY')}`,
        'Content-Type': 'application/sdp',
      },
      body: sdpOffer.sdp,
    });

    if (!sdpResponse.ok) {
      const errorText = await sdpResponse.text();
      throw new Error(`OpenAI Realtime API error: ${sdpResponse.status} - ${errorText}`);
    }

    const answerSdp = await sdpResponse.text();

    // Return SDP answer and session config separately
    return {
      sdp: answerSdp,
      type: 'answer',
      sessionConfig: conversationId ? sessionConfig : undefined
    };
    
  } catch (error) {
    console.error('Error in startVoiceSession:', error);
    throw error;
  }
}
```

## Key Parameters Explained

### 1. `silence_duration_ms: 700`
- How long to wait for silence before considering the user finished speaking
- **700ms** = Good balance between responsiveness and not cutting off the user
- Increase to 1000-1500 if AI interrupts too often

### 2. `max_response_output_tokens: 150`
- Limits how much the AI can say in one response
- **150 tokens** ≈ 2-3 sentences
- Prevents long rambling responses

### 3. `temperature: 0.7`
- Controls randomness/creativity
- **0.7** = Good balance
- Lower (0.5) = More focused and consistent
- Higher (0.9) = More creative but potentially more chatty

### 4. Updated Tool Description
- Changed from generic "Search through documents"
- To: "Search ONLY when user **explicitly asks** about document content"
- This prevents AI from proactively calling the function

## Testing After Fix

After updating the backend:

1. **Restart your backend server**
   ```bash
   npm run start:dev
   ```

2. **Hard refresh frontend** (Cmd+Shift+R)

3. **Test voice chat**:
   - AI should NOT speak unless you ask something
   - Responses should be brief (2-3 sentences)
   - AI should NOT proactively mention documents
   - AI should NOT keep asking "anything else?"

4. **Test document queries**:
   - Ask: "What's in my documents?"
   - AI should use RAG function
   - Response should be concise

## Expected Behavior After Fix

### ✅ Good Behavior
```
User: "Hi"
AI: "Hello! How can I help you?"
[SILENCE - AI waits]

User: "What's in my research paper?"
AI: [Searches documents] "Your research paper discusses machine learning 
applications in healthcare. Would you like more details?"
[SILENCE - AI waits]
```

### ❌ Bad Behavior (Before Fix)
```
User: "Hi"
AI: "Hello! How can I help you? I see you have some documents uploaded. 
Would you like me to tell you about them? I'm here to help with 
anything you need. Feel free to ask me questions..."
[Keeps talking]
```

## Alternative Quick Test

If you don't have access to the backend code, you can test if this is the issue by:

1. Asking the AI: "Please only respond when I ask you a question, and keep your answers very brief"
2. If the AI stops being chatty after this, it confirms the instructions are the problem
3. Contact your backend developer to update the system instructions

## Summary

The fix requires updating the backend to:
1. ✅ Use concise, respectful instructions
2. ✅ Add `max_response_output_tokens` limit
3. ✅ Adjust `silence_duration_ms` for better turn detection
4. ✅ Update tool descriptions to prevent proactive use
5. ✅ Set appropriate `temperature`

This should make the AI much less chatty and more respectful of silence! 🎉

