import React, { useState, useRef, useEffect } from 'react'
import { IoSend, IoAttach, IoClose, IoDocument, IoImage, IoMic, IoChevronBack } from 'react-icons/io5'
import { api } from '../../api/client'
import { useLocation, useParams } from 'react-router-dom'
import FormattedMessage from '../../components/FormattedMessage'
import CallFeature from '../../components/CallFeature'

export default function ConversationPage() {
    const [Prompt, setPrompt] = useState('')
    const [attachedFiles, setAttachedFiles] = useState([])
    const fileInputRef = useRef(null)
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const location = useLocation();
    const { conversationId } = useParams()
    const [isVoiceMode, setIsVoiceMode] = useState(false)
    console.log("conversation id is", conversationId)

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages, isLoading])

    useEffect(() => {
        if (location.state) {
            setMessages(location.state.initialMessage)
        }
    }, [])

    useEffect(() => {
        const fetchMessages = async () => {
            const response = await api.get(`/c/${conversationId}/messages`)

            if (response.success) {
                setMessages(prev => [...response.messages])
            }
        }
        fetchMessages()
    }, [conversationId])

    const handleSend = async () => {
        if (Prompt.trim() || attachedFiles.length > 0) {
            setIsLoading(true);

            // --- 1. Capture and Clear ---
            const currentPrompt = Prompt;
            const currentFiles = attachedFiles;
            setPrompt('');
            setAttachedFiles([]);

            // --- 2. Construct FormData object ---
            const formData = new FormData();
            formData.append('conversationId', conversationId);
            formData.append('content', currentPrompt);
            formData.append('role', 'user');

            currentFiles.forEach((file) => {
                formData.append('files', file);
            });

            try {
                setMessages(prev => [...prev, { role: 'user', content: currentPrompt, files: currentFiles.map(file => ({ fileName: file.name })) }]);

                const response = await api.post(
                    'c/append-message',
                    formData,
                    true
                );

                if (response.success) {
                    setMessages(response.messages);
                    console.log("Updated messages with types:", response.messages);
                }
            } catch (error) {
                console.error('Error sending Prompt:', error);
                // Restore form data on error
                setPrompt(currentPrompt);
                setAttachedFiles(currentFiles);
            } finally {
                setIsLoading(false);
            }
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
            e.preventDefault()
            handleSend()
        }
    }

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files)
        const validFiles = files.filter(file => {
            const isImage = file.type.startsWith('image/')
            const isPDF = file.type === 'application/pdf'
            return isImage || isPDF
        })

        setAttachedFiles(prev => [...prev, ...validFiles])
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    const removeFile = (index) => {
        setAttachedFiles(prev => prev.filter((_, i) => i !== index))
    }

    const getFileIcon = (file) => {
        if (file.type == 'image') {
            return <IoImage className="text-blue-500" />
        }
        return <IoDocument className="text-red-500" />
    }

    // If in voice mode, show the CallFeature component
    if (isVoiceMode) {
        return (
            <div className='flex flex-col h-full bg-gray-50'>
                {/* Voice Mode Header */}
                <div className='border-b border-gray-200 px-4 py-3 bg-white shadow-sm'>
                    <div className='max-w-4xl mx-auto flex items-center gap-3'>
                        <button
                            onClick={() => setIsVoiceMode(false)}
                            className='flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
                        >
                            <IoChevronBack size={20} />
                            <span className='text-sm font-medium'>Back to Text Chat</span>
                        </button>
                    </div>
                </div>

                {/* CallFeature Component */}
                <div className='flex-1 overflow-hidden'>
                    <CallFeature conversationId={conversationId} />
                </div>
            </div>
        )
    }

    return (
        <div className='flex flex-col h-full bg-gray-50'>
            {/* Messages Area */}
            <div className='flex-1 overflow-y-auto px-4 py-6'>
                <div className='max-w-4xl mx-auto space-y-6'>
                    {messages.map((message, index) => {
                        const isUser = message.role === 'user';
                        const includesFile = message.files && message.files.length > 0;
                        return (
                            <div key={index} className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'} animate-in fade-in duration-300`}>
                                <div className={`${isUser ? 'max-w-[70%]' : 'max-w-[85%]'} ${isUser
                                    ? 'px-5 py-3 rounded-2xl bg-blue-600 text-white shadow-lg'
                                    : 'px-6 py-4 rounded-2xl bg-white shadow-md border border-gray-200'
                                    }`}>
                                    {isUser ? (
                                        <p className="text-white leading-relaxed">{message.content}</p>
                                    ) : (
                                        <FormattedMessage content={message.content} />
                                    )}
                                </div>
                                {
                                    includesFile &&
                                    <div className='mb-4 flex flex-wrap gap-2'>
                                        {message.files.map((file, index) => (
                                            <div key={index} className='flex items-center gap-2 bg-white border border-gray-300 px-3 py-2 rounded-lg shadow-sm'>
                                                {getFileIcon(message)}
                                                <span className='text-sm text-gray-700 truncate max-w-32'>
                                                    {file.fileName}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                }
                            </div>

                        );
                    })}

                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="max-w-[85%] px-6 py-4 rounded-2xl bg-white shadow-md border border-gray-200">
                                <div className="flex items-center space-x-2">
                                    <div className="flex space-x-1">
                                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    </div>
                                    <span className="text-gray-600 text-sm">AI is thinking...</span>
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>
            </div>

            <div className='px-4 pb-4 bg-gray-50'>
                <div className='max-w-4xl mx-auto'>
                    {attachedFiles.length > 0 && (
                        <div className='mb-4 flex flex-wrap gap-2'>
                            {attachedFiles.map((file, index) => (
                                <div key={index} className='flex items-center gap-2 bg-white border border-gray-300 px-3 py-2 rounded-lg shadow-sm hover:shadow-md transition-shadow'>
                                    {getFileIcon(file)}
                                    <span className='text-sm text-gray-700 truncate max-w-32 font-medium'>
                                        {file.name}
                                    </span>
                                    <button
                                        onClick={() => removeFile(index)}
                                        className='text-gray-400 hover:text-red-500 transition-colors'
                                    >
                                        <IoClose size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className='relative flex items-center gap-2 bg-white border border-gray-300 rounded-2xl shadow-lg hover:shadow-xl transition-shadow'>

                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className='flex-shrink-0 p-3 text-gray-500 hover:text-blue-600 transition-colors'
                            title="Attach image or PDF"
                        >
                            <IoAttach size={20} />
                        </button>

                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept="image/*,.pdf"
                            onChange={handleFileSelect}
                            className='hidden'
                        />

                        <textarea
                            value={Prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder='Ask anything...'
                            rows={1}
                            className='flex-1 resize-none border-none outline-none bg-transparent px-2 py-3 text-gray-800 placeholder-gray-400 text-base max-h-32 overflow-y-auto'
                            style={{
                                minHeight: '24px',
                                height: 'auto'
                            }}
                            onInput={(e) => {
                                e.target.style.height = 'auto'
                                e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px'
                            }}
                        />

                        {/* Voice Chat Button */}
                        <button
                            onClick={() => setIsVoiceMode(true)}
                            className='flex-shrink-0 p-3 text-gray-500 hover:text-purple-600 transition-colors'
                            title="Switch to Voice Chat"
                        >
                            <IoMic size={22} />
                        </button>

                        <button
                            onClick={handleSend}
                            disabled={(!Prompt.trim() && attachedFiles.length === 0) || isLoading}
                            className={`flex-shrink-0 p-3 rounded-xl transition-all duration-200 flex items-center justify-center mr-1 ${(Prompt.trim() || attachedFiles.length > 0) && !isLoading
                                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg scale-100 hover:scale-105'
                                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                }`}
                            title={isLoading ? "Sending..." : "Send Prompt"}
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-gray-300 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <IoSend size={20} />
                            )}
                        </button>
                    </div>

                    <p className='text-xs text-gray-500 mt-2 text-center'>
                        Supports images (PNG, JPG, GIF, etc.) and PDF files
                    </p>
                </div>
            </div>
        </div>
    )
}