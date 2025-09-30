import React, { useState, useRef, useEffect } from 'react'
import { IoSend, IoAttach, IoClose, IoDocument, IoImage } from 'react-icons/io5'
import { api } from '../../api/client'
import { useLocation, useParams } from 'react-router-dom'

export default function ConversationPage() {
    const [Prompt, setPrompt] = useState('')
    const [attachedFiles, setAttachedFiles] = useState([])
    const fileInputRef = useRef(null)
    const [messages, setMessages] = useState([]);
    const location = useLocation();
    const { conversationId } = useParams()



    useEffect(() => {
        if (location.state) {
            console.log("effect runs", location.state.initialMessage)
            setMessages(location.state.initialMessage)
        }
    }, [])


    useEffect(() => {
        const fetchMessages = async () => {
            const response = await api.get(`/c/${conversationId}/messages`)
            if (response.success) {
                setMessages(prev => [...response.messages])
                console.log('Messages in second one:', response.messages)
            }
        }
        fetchMessages()
    }, [])

    const handleSend = async () => {
        if (Prompt.trim() || attachedFiles.length > 0) {
            try {

            } catch (error) {
                console.error('Error sending Prompt:', error)
            } finally {
            }
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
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
        if (file.type.startsWith('image/')) {
            return <IoImage className="text-blue-500" />
        }
        return <IoDocument className="text-red-500" />
    }

    return (
        <div className='flex flex-col h-full bg-white dark:bg-gray-900'>
            {/* Messages Area */}
            <div className='flex-1 overflow-y-auto px-4 py-6'>
                <div className='max-w-4xl mx-auto space-y-4'>
                    {messages.map((message, index) => {
                        const isUser = message.role === 'user';
                        return (
                            <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[70%] px-4 py-3 rounded-2xl ${isUser
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                                    }`}>
                                    <p>{message.content}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Input Area */}
            <div className=' dark:border-gray-700 px-4 py-4'>
                <div className='max-w-4xl mx-auto'>
                    {attachedFiles.length > 0 && (
                        <div className='mb-4 flex flex-wrap gap-2'>
                            {attachedFiles.map((file, index) => (
                                <div key={index} className='flex items-center gap-2 bg-gray-100 dark:bg-gray-700 px-3 py-2 rounded-lg'>
                                    {getFileIcon(file)}
                                    <span className='text-sm text-gray-700 dark:text-gray-300 truncate max-w-32'>
                                        {file.name}
                                    </span>
                                    <button
                                        onClick={() => removeFile(index)}
                                        className='text-gray-500 hover:text-red-500 transition-colors'
                                    >
                                        <IoClose size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className='relative flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-2xl shadow-lg'>

                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className='flex-shrink-0 p-3 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors'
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
                            className='flex-1 resize-none border-none outline-none bg-transparent px-2 py-3 text-gray-700 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 text-lg max-h-32 overflow-y-auto'
                            style={{
                                minHeight: '24px',
                                height: 'auto'
                            }}
                            onInput={(e) => {
                                e.target.style.height = 'auto'
                                e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px'
                            }}
                        />

                        <button
                            onClick={handleSend}
                            disabled={!Prompt.trim() && attachedFiles.length === 0}
                            className={`flex-shrink-0 p-3 rounded-xl transition-all duration-200 flex items-center justify-center mr-1 ${Prompt.trim() || attachedFiles.length > 0
                                ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-md hover:shadow-lg'
                                : 'bg-gray-200 dark:bg-gray-600 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                }`}
                            title="Send Prompt"
                        >
                            <IoSend size={20} />
                        </button>
                    </div>

                    <p className='text-xs text-gray-500 dark:text-gray-400 mt-2 text-center'>
                        Supports images (PNG, JPG, GIF, etc.) and PDF files
                    </p>
                </div>
            </div>
        </div>
    )
}